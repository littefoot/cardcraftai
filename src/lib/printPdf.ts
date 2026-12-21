/**
 * Precision 300 DPI 8.5" x 11" Print PDF Generator for CardCraft AI.
 *
 * Uses an offscreen HTML5 Canvas at exact 300 DPI resolution:
 * - Quarter-Fold (Default, 1-Sided Single Sheet): 2550 x 3300 px (8.5" x 11" Portrait)
 *     Top-Left     = Front Cover (rotated 180 deg)
 *     Top-Right    = Back Cover (rotated 180 deg)
 *     Bottom-Left  = Inside Left (upright 0 deg)
 *     Bottom-Right = Inside Right (upright 0 deg)
 * - Half-Fold (2-Sided Duplex): 3300 x 2550 px (11" x 8.5" Landscape, 2 pages)
 *     Page 1 (Exterior): Back Cover (left) + Front Cover (right)
 *     Page 2 (Interior): Inside Left (left) + Inside Right (right)
 *     If DuplexFlipEdge === 'long-edge', Page 2 is auto-rotated 180 deg.
 */
import { jsPDF } from 'jspdf';
import { CARD_FONTS } from '../data/presets';
import { buildProtossQrSvgDataUrl } from '../data/protossQr';
import type { CardDocument, CardPanelData } from '../types/card';

export interface PrintExportOptions {
  showSafeMargins: boolean;
  showFoldGuides: boolean;
}

const DPI = 300;
const SAFE_MARGIN_PX = Math.round(0.25 * DPI); // 0.25" = 75px at 300 DPI

/**
 * Loads a Data URL or remote HTTPS image (e.g. Firebase Storage) into an
 * HTMLImageElement safe for untainted 300 DPI HTML5 Canvas export.
 *
 * Uses `fetch(src, { mode: 'cors', cache: 'no-store' })` -> Blob ObjectURL for
 * remote URLs so Chrome never reuses a cached non-CORS `<img>` response that
 * would fail canvas drawing.
 */
async function loadImage(src: string): Promise<HTMLImageElement | null> {
  // Fast path for inline data URLs (SVG QR code, fresh base64 artwork)
  if (src.startsWith('data:') || src.startsWith('blob:')) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // Remote HTTPS image (Firebase Storage): fetch cleanly via CORS -> Blob ObjectURL
  try {
    const res = await fetch(src, { mode: 'cors', cache: 'no-store' });
    if (res.ok) {
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);
      if (loaded) return loaded;
    }
  } catch {
    // Fall through to direct crossOrigin Image load below
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Word-wraps and draws multi-line text inside a bounded panel rectangle. */
function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign
): number {
  if (!text.trim()) return startY;
  ctx.textAlign = align;
  const paragraphs = text.split('\n');
  let cursorY = startY;

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = '';

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, x, cursorY);
        line = word;
        cursorY += lineHeight;
      } else {
        line = candidate;
      }
    }
    if (line) {
      ctx.fillText(line, x, cursorY);
      cursorY += lineHeight;
    }
  }
  return cursorY;
}

/** Draws a single card panel onto the target Canvas region with optional 180° rotation. */
async function drawPanelOntoCanvas(
  ctx: CanvasRenderingContext2D,
  panel: CardPanelData,
  card: CardDocument,
  rect: { x: number; y: number; w: number; h: number },
  rotate180: boolean,
  showSafeMargins: boolean
): Promise<void> {
  ctx.save();

  // Translate to panel origin (or opposite corner if rotated 180 deg)
  if (rotate180) {
    ctx.translate(rect.x + rect.w, rect.y + rect.h);
    ctx.rotate(Math.PI);
  } else {
    ctx.translate(rect.x, rect.y);
  }

  // Clip strictly to the panel quadrant so bleed never crosses fold lines
  ctx.beginPath();
  ctx.rect(0, 0, rect.w, rect.h);
  ctx.clip();

  // 1. Panel paper background
  ctx.fillStyle = panel.backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, rect.w, rect.h);

  // 2. Panel artwork (if present)
  if (panel.artworkDataUrl) {
    const img = await loadImage(panel.artworkDataUrl);
    if (img) {
      ctx.drawImage(img, 0, 0, rect.w, rect.h);
    }
  }

  // 3. Optional 0.25" safe-margin dashed guide
  if (showSafeMargins) {
    ctx.save();
    ctx.strokeStyle = 'rgba(115, 115, 115, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.strokeRect(
      SAFE_MARGIN_PX,
      SAFE_MARGIN_PX,
      rect.w - SAFE_MARGIN_PX * 2,
      rect.h - SAFE_MARGIN_PX * 2
    );
    ctx.restore();
  }

  // 4. Typography layer inside safe margins
  const fontMeta = CARD_FONTS.find((f) => f.id === panel.style.fontFamily) || CARD_FONTS[0];
  const scaleFactor = rect.w / 425; // Normalize against 425px design reference width
  const padX = SAFE_MARGIN_PX + Math.round(28 * scaleFactor);
  const maxWidth = rect.w - padX * 2;
  const anchorX =
    panel.style.align === 'left'
      ? padX
      : panel.style.align === 'right'
      ? rect.w - padX
      : rect.w / 2;

  const headlinePx = Math.round(panel.style.headlineSize * scaleFactor * 1.15);
  const bodyPx = Math.round(panel.style.bodySize * scaleFactor * 1.15);

  let startY =
    panel.style.verticalPosition === 'top'
      ? SAFE_MARGIN_PX + Math.round(70 * scaleFactor)
      : panel.style.verticalPosition === 'center'
      ? Math.round(rect.h * 0.44)
      : Math.round(rect.h * 0.72);

  ctx.fillStyle = panel.style.textColor || '#0a0a0a';

  if (panel.headline.trim()) {
    ctx.font = `600 ${headlinePx}px ${fontMeta.canvasFont}`;
    startY = drawWrappedText(
      ctx,
      panel.headline,
      anchorX,
      startY,
      maxWidth,
      Math.round(headlinePx * 1.25),
      panel.style.align
    );
    startY += Math.round(16 * scaleFactor);
  }

  if (panel.body.trim()) {
    ctx.font = `400 ${bodyPx}px ${fontMeta.canvasFont}`;
    startY = drawWrappedText(
      ctx,
      panel.body,
      anchorX,
      startY,
      maxWidth,
      Math.round(bodyPx * 1.45),
      panel.style.align
    );
  }

  if (panel.footer.trim()) {
    ctx.font = `500 ${Math.round(bodyPx * 0.92)}px ${fontMeta.canvasFont}`;
    drawWrappedText(
      ctx,
      panel.footer,
      anchorX,
      rect.h - SAFE_MARGIN_PX - Math.round(48 * scaleFactor),
      maxWidth,
      Math.round(bodyPx * 1.3),
      panel.style.align
    );
  }

  // 5. Back Cover prominent Protoss QR code + brand line (BYOK Free only — removed on $5 Managed or $2 Unbrand)
  if (panel.id === 'back' && !card.unbranded) {
    const qrSize = Math.round(rect.w * 0.36);
    const qrX = Math.round((rect.w - qrSize) / 2);
    const qrY = Math.round(rect.h * 0.28);
    const qrImg = await loadImage(buildProtossQrSvgDataUrl('#0a0a0a'));
    if (qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    }
    ctx.fillStyle = '#0a0a0a';
    ctx.font = `600 ${Math.round(17 * scaleFactor)}px ${CARD_FONTS[1].canvasFont}`;
    ctx.textAlign = 'center';
    ctx.fillText('CardCraft AI', rect.w / 2, qrY + qrSize + Math.round(34 * scaleFactor));

    ctx.fillStyle = '#525252';
    ctx.font = `500 ${Math.round(12.5 * scaleFactor)}px ${CARD_FONTS[1].canvasFont}`;
    ctx.fillText(
      'is a protoss.ca brand',
      rect.w / 2,
      qrY + qrSize + Math.round(54 * scaleFactor)
    );
  }

  ctx.restore();
}

/** Generates and triggers a browser download of a 300 DPI print-ready PDF. */
export async function downloadPrintReadyPdf(
  card: CardDocument,
  options: PrintExportOptions
): Promise<void> {
  const safeName = (card.title || 'cardcraft-card')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (card.foldFormat === 'quarter-fold') {
    // 8.5" x 11" Portrait single sheet at 300 DPI (2550 x 3300 px)
    const width = 8.5 * DPI;
    const height = 11 * DPI;
    const halfW = width / 2;
    const halfH = height / 2;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Verified 1-Sided French-Fold imposition:
    // Top-Left = Front (180°), Top-Right = Back (180°), Bottom-Left = Inside Left, Bottom-Right = Inside Right
    await drawPanelOntoCanvas(ctx, card.panels.front, card, { x: 0, y: 0, w: halfW, h: halfH }, true, options.showSafeMargins);
    await drawPanelOntoCanvas(ctx, card.panels.back, card, { x: halfW, y: 0, w: halfW, h: halfH }, true, options.showSafeMargins);
    await drawPanelOntoCanvas(ctx, card.panels.insideLeft, card, { x: 0, y: halfH, w: halfW, h: halfH }, false, options.showSafeMargins);
    await drawPanelOntoCanvas(ctx, card.panels.insideRight, card, { x: halfW, y: halfH, w: halfW, h: halfH }, false, options.showSafeMargins);

    if (options.showFoldGuides) {
      ctx.save();
      ctx.strokeStyle = 'rgba(115, 115, 115, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(0, halfH);
      ctx.lineTo(width, halfH);
      ctx.moveTo(halfW, 0);
      ctx.lineTo(halfW, height);
      ctx.stroke();
      ctx.restore();
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'in', format: 'letter' });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 8.5, 11);
    pdf.save(`${safeName}-quarter-fold-300dpi.pdf`);
    return;
  }

  // Half-Fold (2-Sided Duplex): 11" x 8.5" Landscape, 2 pages at 300 DPI
  const width = 11 * DPI;
  const height = 8.5 * DPI;
  const halfW = width / 2;

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'in', format: 'letter' });

  // Page 1: Exterior (Back left + Front right)
  const canvas1 = document.createElement('canvas');
  canvas1.width = width;
  canvas1.height = height;
  const ctx1 = canvas1.getContext('2d');
  if (ctx1) {
    ctx1.fillStyle = '#ffffff';
    ctx1.fillRect(0, 0, width, height);
    await drawPanelOntoCanvas(ctx1, card.panels.back, card, { x: 0, y: 0, w: halfW, h: height }, false, options.showSafeMargins);
    await drawPanelOntoCanvas(ctx1, card.panels.front, card, { x: halfW, y: 0, w: halfW, h: height }, false, options.showSafeMargins);
    if (options.showFoldGuides) {
      ctx1.strokeStyle = 'rgba(115, 115, 115, 0.45)';
      ctx1.lineWidth = 2;
      ctx1.setLineDash([16, 14]);
      ctx1.beginPath();
      ctx1.moveTo(halfW, 0);
      ctx1.lineTo(halfW, height);
      ctx1.stroke();
    }
    pdf.addImage(canvas1.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 11, 8.5);
  }

  // Page 2: Interior (Inside Left + Inside Right, auto-rotated if long-edge duplex)
  pdf.addPage('letter', 'landscape');
  const canvas2 = document.createElement('canvas');
  canvas2.width = width;
  canvas2.height = height;
  const ctx2 = canvas2.getContext('2d');
  if (ctx2) {
    ctx2.fillStyle = '#ffffff';
    ctx2.fillRect(0, 0, width, height);
    const rotateSide2 = card.duplexFlipEdge === 'long-edge';
    await drawPanelOntoCanvas(
      ctx2,
      card.panels.insideLeft,
      card,
      { x: rotateSide2 ? halfW : 0, y: 0, w: halfW, h: height },
      rotateSide2,
      options.showSafeMargins
    );
    await drawPanelOntoCanvas(
      ctx2,
      card.panels.insideRight,
      card,
      { x: rotateSide2 ? 0 : halfW, y: 0, w: halfW, h: height },
      rotateSide2,
      options.showSafeMargins
    );
    if (options.showFoldGuides) {
      ctx2.strokeStyle = 'rgba(115, 115, 115, 0.45)';
      ctx2.lineWidth = 2;
      ctx2.setLineDash([16, 14]);
      ctx2.beginPath();
      ctx2.moveTo(halfW, 0);
      ctx2.lineTo(halfW, height);
      ctx2.stroke();
    }
    pdf.addImage(canvas2.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 11, 8.5);
  }

  pdf.save(`${safeName}-half-fold-300dpi.pdf`);
}
