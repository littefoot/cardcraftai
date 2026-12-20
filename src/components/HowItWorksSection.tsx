/**
 * "How It Works" & 8.5" x 11" Quarter-Fold Printout Preview Section for CardCraft AI.
 *
 * Visually demystifies home card printing by showing:
 *   1. The 3-step studio workflow (Profile & Jokes -> Illustrate -> Print 1 Sheet & Fold Twice).
 *   2. Six scaled 8.5" x 11" 4-panel Quarter-Fold print sheet previews rendered directly
 *      from `SHOWCASE_CARDS`, demonstrating how all 4 panels (Front 180°, Back 180°,
 *      Inside Left, Inside Right) fit on a single standard sheet of US Letter paper.
 *   3. Clicking any printout thumbnail triggers a real 1-page `window.print()` (or Save as PDF)
 *      of that exact 8.5" x 11" Quarter-Fold sheet via a print-only `.print-sheet-page` portal.
 */
import { Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PROTOSS_QR_DOTS_PATH_D, PROTOSS_QR_MODULES } from '../data/protossQr';
import { SHOWCASE_CARDS, type ShowcaseCard } from './HeroShowcase';

const STEPS = [
  {
    num: '01',
    title: 'Profile & Writers’ Room',
    desc: 'Share a few quirks or inside jokes. Our multi-agent comedy room pitches 6 original setups and punchlines.',
  },
  {
    num: '02',
    title: 'Pick Art Style & Illustrate',
    desc: 'Choose from 16+ art styles (or upload Character, Style, and Scene photos) and let Nano Banana illustrate the cover.',
  },
  {
    num: '03',
    title: 'Print 1 Sheet & Fold Twice',
    desc: 'Export an exact 8.5" × 11" sheet with top panels auto-rotated 180°. Fold horizontally, then vertically — done.',
  },
];

/** Renders an authentic miniature 8.5" x 11" 4-panel Quarter-Fold print sheet thumbnail. */
function MiniPrintSheet({
  card,
  isPrinting,
  onPrint,
}: {
  card: ShowcaseCard;
  isPrinting: boolean;
  onPrint: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPrint}
      aria-label={`Print 8.5 by 11 Quarter-Fold sheet for ${card.pill}`}
      className="group flex flex-col items-center text-left transition-transform hover:-translate-y-0.5"
    >
      {/* Sharp 0px US Letter 8.5 x 11 sheet */}
      <div
        className={`relative aspect-[8.5/11] w-full overflow-hidden border bg-white transition-shadow ${
          isPrinting
            ? 'border-2 border-neutral-950 shadow-md'
            : 'border-neutral-300 shadow-xs group-hover:border-neutral-950'
        }`}
      >
        {/* 2x2 Quarter-Fold Imposition Grid */}
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {/* Top-Left: Front Cover (Rotated 180° for Quarter-Fold) */}
          <div className="relative h-full w-full overflow-hidden bg-[#faf8f4] [transform:rotate(180deg)]">
            <img
              src={card.image}
              alt={`${card.pill} front panel`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div
              className={`absolute inset-x-0 px-1.5 text-center text-[5px] leading-tight font-semibold text-neutral-950 sm:px-2.5 sm:text-[7px] ${
                card.textPosition === 'bottom'
                  ? 'bottom-1 sm:bottom-1.5'
                  : card.textPosition === 'middle'
                  ? 'top-[12%]'
                  : 'top-1 sm:top-1.5'
              } ${card.fontClass}`}
            >
              {card.frontHeadline}
            </div>
          </div>

          {/* Top-Right: Back Cover (Rotated 180° with prominent Protoss QR brand mark) */}
          <div className="relative flex h-full w-full flex-col items-center justify-center bg-white px-1 text-center [transform:rotate(180deg)]">
            <svg
              viewBox={`0 0 ${PROTOSS_QR_MODULES} ${PROTOSS_QR_MODULES}`}
              className="h-auto w-[38%] text-neutral-950"
              aria-hidden="true"
            >
              <path d={PROTOSS_QR_DOTS_PATH_D} fill="currentColor" fillRule="evenodd" />
            </svg>
            <span className="mt-0.5 text-[3.8px] font-semibold leading-tight text-neutral-900 sm:text-[5px]">
              CardCraft AI
            </span>
            <span className="text-[3.2px] leading-tight text-neutral-500 sm:text-[4.2px]">
              is a protoss.ca brand
            </span>
          </div>

          {/* Bottom-Left: Inside Left (Clean minimal accent) */}
          <div className="flex h-full w-full items-center justify-center bg-white">
            <span className="h-2.5 w-2.5 rounded-full border border-neutral-200 bg-neutral-50 sm:h-3 sm:w-3" />
          </div>

          {/* Bottom-Right: Inside Right (Punchline + Signature) */}
          <div className="flex h-full w-full flex-col items-center justify-center bg-white px-2 text-center sm:px-3.5">
            <p className={`${card.fontClass} line-clamp-5 text-[4.8px] leading-snug text-neutral-900 sm:text-[6.5px]`}>
              {card.insidePunchline}
            </p>
            <span className="mt-1 text-[4px] font-medium text-neutral-500 sm:mt-1.5 sm:text-[5.5px]">
              {card.insideSignature}
            </span>
          </div>
        </div>

        {/* Faint dashed Quarter-Fold center crease lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-300"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-neutral-300"
        />
      </div>

      {/* Caption underneath the sheet */}
      <div className="mt-2 flex w-full items-center justify-between text-[11px] sm:text-xs">
        <span className="font-semibold text-neutral-900">{card.pill}</span>
        <span className="inline-flex items-center gap-1 text-neutral-400 transition-colors group-hover:text-neutral-950">
          <Printer className="h-3 w-3" />
          <span>Print PDF</span>
        </span>
      </div>
    </button>
  );
}

export function HowItWorksSection() {
  // Stores the showcase card currently queued for native 8.5" x 11" browser print / Save as PDF
  const [printingCard, setPrintingCard] = useState<ShowcaseCard | null>(null);

  // Clean up the print-only sheet once the browser print dialog closes
  useEffect(() => {
    const handleAfterPrint = () => setPrintingCard(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  /** Mounts the exact 1-page 8.5" x 11" Quarter-Fold sheet for printing and opens window.print(). */
  const handlePrintShowcaseCard = (card: ShowcaseCard) => {
    setPrintingCard(card);
    // Wait two animation frames so React mounts the print-only sheet & image before opening print dialog
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  return (
    <>
      <section
        id="how-it-works"
        className="no-print scroll-mt-16 border-b border-neutral-200 bg-[#fbfbfd]"
      >
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-[450] tracking-tight text-neutral-950 sm:text-3xl">
                How it works — 1 sheet, 2 folds.
              </h2>
              <p className="mt-1 text-xs text-neutral-600 sm:text-sm">
                Every card lays out all 4 sides automatically on a single standard 8.5&quot; &times; 11&quot; sheet (no duplex printer required).
              </p>
            </div>
            <span className="text-[11px] font-medium text-neutral-500">
              Click any sheet to print or save as 8.5&quot; &times; 11&quot; PDF
            </span>
          </div>

          {/* 3 Compact Workflow Steps */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-neutral-200 bg-white p-4"
              >
                <div className="text-[11px] font-semibold tracking-wider text-neutral-400">
                  STEP {step.num}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-neutral-950">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">{step.desc}</p>
              </div>
            ))}
          </div>

          {/* 6 Actual 8.5" x 11" 4-Panel Printout Sheet Previews (3x2 balanced grid on desktop) */}
          <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
            {SHOWCASE_CARDS.map((card) => (
              <MiniPrintSheet
                key={card.id}
                card={card}
                isPrinting={printingCard?.id === card.id}
                onPrint={() => handlePrintShowcaseCard(card)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Print-only 1-page 8.5" x 11" Quarter-Fold sheet (hidden on screen, printed at exact physical inches) */}
      {printingCard && (
        <div className="hidden print:block">
          <div className="print-sheet-page relative bg-white">
            <div className="grid h-full w-full grid-cols-2 grid-rows-2">
              {/* Top-Left: Front Cover (Rotated 180° so it lands upright after folding) */}
              <div
                className="relative h-full w-full overflow-hidden bg-[#faf8f4] [transform:rotate(180deg)]"
                style={{ containerType: 'inline-size' }}
              >
                <img
                  src={printingCard.image}
                  alt={printingCard.imageAlt}
                  className="h-full w-full object-cover"
                />
                <div
                  className={`absolute inset-x-0 px-[12%] text-center font-semibold leading-[1.2] text-neutral-950 ${
                    printingCard.textPosition === 'bottom'
                      ? 'bottom-[6%]'
                      : printingCard.textPosition === 'middle'
                      ? 'top-[14%]'
                      : 'top-[6%]'
                  } ${printingCard.fontClass}`}
                  style={{ fontSize: '5.6cqw' }}
                >
                  {printingCard.frontHeadline}
                </div>
              </div>

              {/* Top-Right: Back Cover (Rotated 180° with prominent Protoss QR brand mark) */}
              <div
                className="flex h-full w-full flex-col items-center justify-center bg-white px-[14%] text-center [transform:rotate(180deg)]"
                style={{ containerType: 'inline-size' }}
              >
                <div className="w-[38%] rounded-sm border border-neutral-200 bg-white p-[4%]">
                  <svg
                    viewBox={`0 0 ${PROTOSS_QR_MODULES} ${PROTOSS_QR_MODULES}`}
                    className="h-auto w-full text-neutral-950"
                    aria-hidden="true"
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

              {/* Bottom-Left: Inside Left (Clean minimal blank panel for personal note) */}
              <div className="flex h-full w-full items-center justify-center bg-white" />

              {/* Bottom-Right: Inside Right (Full-size punchline + signature) */}
              <div
                className="flex h-full w-full flex-col items-center justify-center bg-white px-[16%] text-center"
                style={{ containerType: 'inline-size' }}
              >
                <p
                  className={`${printingCard.fontClass} leading-[1.5] text-neutral-900`}
                  style={{ fontSize: '4.6cqw' }}
                >
                  {printingCard.insidePunchline}
                </p>
                <span
                  className="mt-[6%] font-medium text-neutral-500"
                  style={{ fontSize: '3.4cqw' }}
                >
                  {printingCard.insideSignature}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
