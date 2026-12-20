/**
 * Wizard Step 2: Occasion & Vibe Selection.
 *
 * Intentionally starts with no Occasion selected so the user chooses explicitly
 * before advancing to Step 3 (Brainstorm Jokes). AI provider selection is kept
 * out of this step and handled just-in-time in the AI Access Gate / Key Vault
 * using single-key all-in-one providers (Gemini or OpenAI).
 */
import { OCCASIONS, VIBES } from '../data/presets';
import type { Occasion, Vibe } from '../types/card';

interface WizardStepOccasionProps {
  occasion: Occasion | '';
  vibe: Vibe;
  onChangeOccasion: (occasion: Occasion) => void;
  onChangeVibe: (vibe: Vibe) => void;
  onBack: () => void;
  onNext: () => void;
}

export function WizardStepOccasion({
  occasion,
  vibe,
  onChangeOccasion,
  onChangeVibe,
  onBack,
  onNext,
}: WizardStepOccasionProps) {
  return (
    <section className="space-y-6">
      {/* 1. Occasion Picker (Required — no pre-selected default so user chooses intentionally) */}
      <div
        className={`rounded-xl border bg-white p-5 sm:p-6 ${
          !occasion ? 'border-amber-300' : 'border-neutral-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-neutral-950">1. Choose Card Occasion</h3>
          {occasion ? (
            <span className="rounded-full border border-neutral-950 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-neutral-950">
              Selected: {occasion}
            </span>
          ) : (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              Required
            </span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {OCCASIONS.map((item) => {
            const isSelected = occasion === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeOccasion(item.id)}
                className={`rounded-xl p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-950">{item.id}</span>
                  <span className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
                    {item.shortLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">{item.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Vibe Picker + Navigation Footer */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-neutral-950">2. Vibe &amp; Humor Tone</h3>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {VIBES.map((item) => {
            const isSelected = vibe === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeVibe(item.id)}
                className={`rounded-xl p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-neutral-950">{item.id}</span>
                  {item.id === 'Funny' && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Recommended
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-neutral-600">{item.description}</p>
              </button>
            );
          })}
        </div>

        {/* Navigation Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Back
          </button>
          <div className="flex items-center gap-3">
            {!occasion && (
              <span className="text-[11px] font-medium text-amber-800">
                Select an occasion above to continue
              </span>
            )}
            <button
              type="button"
              disabled={!occasion}
              onClick={onNext}
              className="rounded-lg bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
            >
              Continue to Brainstorm Jokes
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
