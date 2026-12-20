/**
 * Precision 8.5" x 11" Print & Fold Engine UI for CardCraft AI.
 *
 * Supports:
 * 1. Quarter-Fold (Default — 1-Sided Single Sheet, 4.25" x 5.5" finished):
 *    Top two panels auto-rotated 180° for zero-duplex-error home printing.
 * 2. Half-Fold (2-Sided Duplex, 5.5" x 8.5" finished):
 *    Side 1 (Back + Front) & Side 2 (Inside Left + Inside Right) with
 *    Short-Edge vs Long-Edge flip toggle and visual printer feed guide.
 * 3. Direct browser printing (`window.print()`) via exact `@media print`
 *    and 300 DPI PDF download via `downloadPrintReadyPdf`.
 */
import { Download, Loader2, Printer, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { CARD_FONTS } from '../data/presets';
import { PROTOSS_QR_DOTS_PATH_D, PROTOSS_QR_MODULES } from '../data/protossQr';
import { downloadPrintReadyPdf } from '../lib/printPdf';
import type { CardDocument, CardPanelData, DuplexFlipEdge, FoldFormat } from '../types/card';

interface PrintSheetStudioProps {
  card: CardDocument;
  onUpdateCard: (updated: CardDocument) => void;
}

/** Reusable panel renderer for the live imposition preview & @media print output. */
function ImpositionPanel({
  panel,
  card,
  rotate180,
  showSafeMargins,
}: {
  panel: CardPanelData;
  card: CardDocument;
  rotate180?: boolean;
  showSafeMargins: boolean;
}) {
  const fontMeta = CARD_FONTS.find((f) => f.id === panel.style.fontFamily) || CARD_FONTS[0];
  const justifyClass =
    panel.style.verticalPosition === 'top'
      ? 'justify-start pt-[10%]'
      : panel.style.verticalPosition === 'center'
      ? 'justify-center'
      : 'justify-end pb-[10%]';
  const alignClass =
    panel.style.align === 'left'
      ? 'text-left'
      : panel.style.align === 'right'
      ? 'text-right'
      : 'text-center';

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        backgroundColor: panel.backgroundColor || '#ffffff',
        transform: rotate180 ? 'rotate(180deg)' : undefined,
        containerType: 'inline-size',
      }}
    >
      {panel.artworkDataUrl && (
        <img
          src={panel.artworkDataUrl}
          alt={panel.label}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      )}

      {showSafeMargins && (
        <div className="no-print pointer-events-none absolute inset-[5.8%] border border-dashed border-neutral-400/50" />
      )}

      <div
        className={`relative z-10 flex h-full flex-col px-[16%] ${justifyClass} ${alignClass} ${fontMeta.cssClass}`}
        style={{ color: panel.style.textColor }}
      >
        {panel.headline && (
          <div
            className="font-semibold leading-snug"
            style={{ fontSize: `${(panel.style.headlineSize / 4.2).toFixed(2)}cqw` }}
          >
            {panel.headline}
          </div>
        )}
        {panel.body && (
          <div
            className="mt-[2.5%] whitespace-pre-line leading-relaxed"
            style={{ fontSize: `${(panel.style.bodySize / 4.2).toFixed(2)}cqw` }}
          >
            {panel.body}
          </div>
        )}
        {panel.footer && (
          <div
            className="mt-[5%] font-medium"
            style={{ fontSize: `${(Math.max(11, panel.style.bodySize - 1) / 4.2).toFixed(2)}cqw` }}
          >
            {panel.footer}
          </div>
        )}
      </div>

      {panel.id === 'back' && !card.unbranded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-[14%] text-center">
          <div className="w-[38%] rounded-sm border border-neutral-200 bg-white p-[4%]">
            <svg
              viewBox={`0 0 ${PROTOSS_QR_MODULES} ${PROTOSS_QR_MODULES}`}
              className="h-auto w-full text-neutral-950"
              aria-label="Scan to visit protoss.ca"
              role="img"
            >
              <path d={PROTOSS_QR_DOTS_PATH_D} fill="currentColor" fillRule="evenodd" />
            </svg>
          </div>
          <div
            className="mt-[5%] font-semibold tracking-tight text-neutral-950"
            style={{ fontSize: '4.0cqw' }}
          >
            CardCraft AI
          </div>
          <div
            className="mt-[1%] font-medium text-neutral-600"
            style={{ fontSize: '2.9cqw' }}
          >
            is a <span className="font-semibold text-neutral-950">protoss.ca</span> brand
          </div>
        </div>
      )}
    </div>
  );
}

export function PrintSheetStudio({ card, onUpdateCard }: PrintSheetStudioProps) {
  // Both print guide overlays start OFF by default for a clean final-print preview
  const [showSafeMargins, setShowSafeMargins] = useState(false);
  const [showFoldGuides, setShowFoldGuides] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const setFoldFormat = (foldFormat: FoldFormat) => onUpdateCard({ ...card, foldFormat });
  const setFlipEdge = (duplexFlipEdge: DuplexFlipEdge) => onUpdateCard({ ...card, duplexFlipEdge });

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadPrintReadyPdf(card, { showSafeMargins, showFoldGuides });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="print-root mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="print-layout-grid grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left Print Controls (hidden during window.print()) */}
        <aside className="no-print space-y-5 rounded-2xl border border-neutral-200 bg-white p-5">
          <div>
            <h2 className="text-base font-semibold text-neutral-950">8.5" × 11" Print Engine</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Standard US Letter home-printer imposition with 0.25" safe margins.
            </p>
          </div>

          {/* Fold Format Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-neutral-800">Fold Format</span>
            <button
              type="button"
              onClick={() => setFoldFormat('quarter-fold')}
              className={`w-full rounded-xl p-3.5 text-left transition-colors ${
                card.foldFormat === 'quarter-fold'
                  ? 'border-2 border-neutral-950 bg-white shadow-xs'
                  : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-neutral-950">
                  Quarter-Fold (1-Sided Single Sheet)
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Recommended
                </span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-600">
                4.25" × 5.5" finished. Top panels auto-rotated 180°. Fold horizontally, then
                vertically.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setFoldFormat('half-fold')}
              className={`w-full rounded-xl p-3.5 text-left transition-colors ${
                card.foldFormat === 'half-fold'
                  ? 'border-2 border-neutral-950 bg-white shadow-xs'
                  : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
              }`}
            >
              <div className="text-xs font-semibold text-neutral-950">
                Half-Fold (2-Sided Duplex)
              </div>
              <p className="mt-1 text-[11px] text-neutral-600">
                5.5" × 8.5" finished. Side 1 (Back + Front) and Side 2 (Inside Left + Right).
              </p>
            </button>
          </div>

          {/* Duplex Flip Toggle (Half-Fold only) */}
          {card.foldFormat === 'half-fold' && (
            <div className="rounded-xl border border-neutral-200 bg-[#fbfbfd] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                <RotateCw className="h-3.5 w-3.5" />
                Duplex Printer Flip Edge
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['short-edge', 'long-edge'] as const).map((edge) => (
                  <button
                    key={edge}
                    type="button"
                    onClick={() => setFlipEdge(edge)}
                    className={`rounded-lg py-1.5 text-xs capitalize ${
                      card.duplexFlipEdge === edge
                        ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950'
                        : 'border border-neutral-200 bg-white text-neutral-600'
                    }`}
                  >
                    {edge.replace('-', ' ')}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-snug text-neutral-600">
                {card.duplexFlipEdge === 'short-edge'
                  ? 'Short-Edge Flip (Recommended): Both landscape sides stay upright.'
                  : 'Long-Edge Flip: Side 2 is auto-rotated 180° so interior text prints right-side-up.'}
              </p>
            </div>
          )}

          {/* Print Guide Toggles */}
          <div className="space-y-2 border-t border-neutral-100 pt-3">
            <label className="flex items-center justify-between text-xs text-neutral-800">
              <span>Show 0.25" safe margin guides</span>
              <input
                type="checkbox"
                checked={showSafeMargins}
                onChange={(e) => setShowSafeMargins(e.target.checked)}
                className="h-4 w-4 accent-neutral-950"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-neutral-800">
              <span>Include faint dashed fold lines</span>
              <input
                type="checkbox"
                checked={showFoldGuides}
                onChange={(e) => setShowFoldGuides(e.target.checked)}
                className="h-4 w-4 accent-neutral-950"
              />
            </label>
          </div>

          {/* Primary Print & PDF Actions */}
          <div className="space-y-2.5 border-t border-neutral-100 pt-4">
            {/* Home Printer Margin & Scale Reminder */}
            <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-[11px] leading-relaxed text-amber-950">
              <strong className="font-semibold">Printer Tip:</strong> In the print dialog, open{' '}
              <strong>More settings</strong> and set <strong>Margins → None</strong> (or{' '}
              <strong>Minimum</strong>) and <strong>Scale → 100%</strong> so your card prints on 1
              sheet with even fold margins.
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              <Printer className="h-4 w-4" />
              Print Sheet (8.5" × 11")
            </button>

            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleDownloadPdf}
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-neutral-950 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-50 disabled:opacity-50"
            >
              {exportingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {exportingPdf ? 'Rendering 300 DPI PDF...' : 'Download 300 DPI Print PDF'}
            </button>
          </div>
        </aside>

        {/* Right Live Imposition Sheet Preview (also serves as @media print target) */}
        <div className="print-sheet-wrapper flex flex-col items-center gap-6 rounded-2xl border border-neutral-200 bg-white p-6">
          {card.foldFormat === 'quarter-fold' ? (
            <div className="print-sheet-page relative aspect-[8.5/11] w-full max-w-[640px] border border-neutral-300 bg-white shadow-sm">
              <div className="grid h-full w-full grid-cols-2 grid-rows-2">
                <ImpositionPanel panel={card.panels.front} card={card} rotate180 showSafeMargins={showSafeMargins} />
                <ImpositionPanel panel={card.panels.back} card={card} rotate180 showSafeMargins={showSafeMargins} />
                <ImpositionPanel panel={card.panels.insideLeft} card={card} showSafeMargins={showSafeMargins} />
                <ImpositionPanel panel={card.panels.insideRight} card={card} showSafeMargins={showSafeMargins} />
              </div>

              {showFoldGuides && (
                <>
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-400" />
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-neutral-400" />
                </>
              )}
            </div>
          ) : (
            <div className="print-duplex-stack flex w-full flex-col items-center gap-6">
              {/* Side 1: Exterior */}
              <div className="print-duplex-item w-full max-w-[680px]">
                <div className="no-print mb-1.5 text-xs font-semibold text-neutral-500">
                  Side 1 — Exterior (Back Cover Left · Front Cover Right)
                </div>
                <div className="print-sheet-page print-sheet-landscape relative aspect-[11/8.5] w-full border border-neutral-300 bg-white shadow-sm">
                  <div className="grid h-full w-full grid-cols-2">
                    <ImpositionPanel panel={card.panels.back} card={card} showSafeMargins={showSafeMargins} />
                    <ImpositionPanel panel={card.panels.front} card={card} showSafeMargins={showSafeMargins} />
                  </div>
                  {showFoldGuides && (
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-neutral-400" />
                  )}
                </div>
              </div>

              {/* Side 2: Interior */}
              <div className="print-duplex-item w-full max-w-[680px]">
                <div className="no-print mb-1.5 text-xs font-semibold text-neutral-500">
                  Side 2 — Interior ({card.duplexFlipEdge === 'long-edge' ? 'Auto-Rotated 180° for Long-Edge Flip' : 'Upright for Short-Edge Flip'})
                </div>
                <div className="print-sheet-page print-sheet-landscape relative aspect-[11/8.5] w-full border border-neutral-300 bg-white shadow-sm">
                  <div className="grid h-full w-full grid-cols-2">
                    {card.duplexFlipEdge === 'long-edge' ? (
                      <>
                        <ImpositionPanel panel={card.panels.insideRight} card={card} rotate180 showSafeMargins={showSafeMargins} />
                        <ImpositionPanel panel={card.panels.insideLeft} card={card} rotate180 showSafeMargins={showSafeMargins} />
                      </>
                    ) : (
                      <>
                        <ImpositionPanel panel={card.panels.insideLeft} card={card} showSafeMargins={showSafeMargins} />
                        <ImpositionPanel panel={card.panels.insideRight} card={card} showSafeMargins={showSafeMargins} />
                      </>
                    )}
                  </div>
                  {showFoldGuides && (
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-neutral-400" />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
