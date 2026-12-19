/**
 * "How It Works" & 8.5" x 11" Quarter-Fold Printout Preview Section for CardCraft AI.
 *
 * Visually demystifies home card printing by showing:
 *   1. The 3-step studio workflow (Profile & Jokes -> Illustrate -> Print 1 Sheet & Fold Twice).
 *   2. Five scaled 8.5" x 11" 4-panel Quarter-Fold print sheet previews rendered directly
 *      from `SHOWCASE_CARDS`, demonstrating how all 4 panels (Front 180°, Back 180°,
 *      Inside Left, Inside Right) fit on a single standard sheet of US Letter paper.
 */
import { useState } from 'react';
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
  expanded,
  onToggle,
}: {
  card: ShowcaseCard;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Inspect 8.5 by 11 printout for ${card.pill}`}
      className={`group flex flex-col items-center text-left transition-transform ${
        expanded ? 'scale-[1.03]' : 'hover:-translate-y-0.5'
      }`}
    >
      {/* Sharp 0px US Letter 8.5 x 11 sheet */}
      <div
        className={`relative aspect-[8.5/11] w-full overflow-hidden border bg-white transition-shadow ${
          expanded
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
              className={`absolute inset-x-0 px-1.5 text-center text-[5px] leading-tight font-semibold text-neutral-950 ${
                card.textPosition === 'bottom'
                  ? 'bottom-1'
                  : card.textPosition === 'middle'
                  ? 'top-[12%]'
                  : 'top-1'
              } ${card.fontClass}`}
            >
              {card.frontHeadline}
            </div>
          </div>

          {/* Top-Right: Back Cover (Rotated 180° with subtle colophon) */}
          <div className="relative flex h-full w-full items-end justify-center bg-white pb-1.5 [transform:rotate(180deg)]">
            <span className="text-[4px] tracking-tight text-neutral-400">
              CardCraft AI — protoss.ca
            </span>
          </div>

          {/* Bottom-Left: Inside Left (Clean minimal accent) */}
          <div className="flex h-full w-full items-center justify-center bg-white">
            <span className="h-2.5 w-2.5 rounded-full border border-neutral-200 bg-neutral-50" />
          </div>

          {/* Bottom-Right: Inside Right (Punchline + Signature) */}
          <div className="flex h-full w-full flex-col items-center justify-center bg-white px-2 text-center">
            <p className={`${card.fontClass} line-clamp-5 text-[4.8px] leading-snug text-neutral-900`}>
              {card.insidePunchline}
            </p>
            <span className="mt-1 text-[4px] font-medium text-neutral-500">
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
      <div className="mt-2 flex w-full items-center justify-between text-[11px]">
        <span className="font-semibold text-neutral-900">{card.pill}</span>
        <span className="text-neutral-400">8.5&quot; &times; 11&quot;</span>
      </div>
    </button>
  );
}

export function HowItWorksSection() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedCard = SHOWCASE_CARDS.find((c) => c.id === selectedId) || null;

  return (
    <section className="no-print border-b border-neutral-200 bg-[#fbfbfd]">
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
            Click any sheet to inspect fold layout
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

        {/* 5 Actual 8.5" x 11" 4-Panel Printout Sheet Previews */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {SHOWCASE_CARDS.map((card) => (
            <MiniPrintSheet
              key={card.id}
              card={card}
              expanded={selectedId === card.id}
              onToggle={() => setSelectedId((prev) => (prev === card.id ? null : card.id))}
            />
          ))}
        </div>

        {/* Optional Enlarged 4-Panel Sheet Inspector when a thumbnail is clicked */}
        {selectedCard && (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-neutral-950">
                8.5&quot; &times; 11&quot; Quarter-Fold Sheet — {selectedCard.pill}
                <span className="ml-2 font-normal text-neutral-500">
                  (Top half prints upside down so it aligns right-side up when folded)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-950"
              >
                Close preview
              </button>
            </div>

            <div className="mx-auto max-w-[440px]">
              <div className="relative aspect-[8.5/11] w-full overflow-hidden border border-neutral-300 bg-white shadow-sm">
                <div className="grid h-full w-full grid-cols-2 grid-rows-2">
                  {/* Top-Left: Front Cover (180°) */}
                  <div className="relative h-full w-full overflow-hidden bg-[#faf8f4] [transform:rotate(180deg)]">
                    <img
                      src={selectedCard.image}
                      alt={selectedCard.imageAlt}
                      className="h-full w-full object-cover"
                    />
                    <div
                      className={`absolute inset-x-0 px-3 text-center text-[11px] leading-tight font-semibold text-neutral-950 ${
                        selectedCard.textPosition === 'bottom'
                          ? 'bottom-2.5'
                          : selectedCard.textPosition === 'middle'
                          ? 'top-[12%]'
                          : 'top-2.5'
                      } ${selectedCard.fontClass}`}
                    >
                      {selectedCard.frontHeadline}
                    </div>
                  </div>
                  {/* Top-Right: Back Cover (180°) */}
                  <div className="flex h-full w-full items-end justify-center bg-white pb-3 [transform:rotate(180deg)]">
                    <span className="text-[8px] text-neutral-400">
                      Made with CardCraft AI — protoss.ca
                    </span>
                  </div>
                  {/* Bottom-Left: Inside Left */}
                  <div className="flex h-full w-full flex-col items-center justify-center bg-white px-4 text-center">
                    <span className="text-[9px] uppercase tracking-wider text-neutral-300">
                      Inside Left
                    </span>
                  </div>
                  {/* Bottom-Right: Inside Right */}
                  <div className="flex h-full w-full flex-col items-center justify-center bg-white px-4 text-center">
                    <p className={`${selectedCard.fontClass} text-[10px] leading-relaxed text-neutral-900`}>
                      {selectedCard.insidePunchline}
                    </p>
                    <span className="mt-2 text-[9px] font-medium text-neutral-500">
                      {selectedCard.insideSignature}
                    </span>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-400" />
                <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-neutral-400" />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
