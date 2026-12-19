/**
 * Wizard Step 2: Occasion, Vibe, and AI Model Routing.
 *
 * Defaults to 'Funny' vibe and 'Gemini Neon + Nano Banana 3'. Displays a smart
 * DeepSeek routing advisory banner whenever 'Vulgar' or 'Roast' is chosen so
 * users can switch with one click.
 */
import { AlertCircle, ArrowRight } from 'lucide-react';
import { MODEL_ROUTES, OCCASIONS, VIBES } from '../data/presets';
import type { ModelRouteId, Occasion, Vibe } from '../types/card';

interface WizardStepOccasionProps {
  occasion: Occasion;
  vibe: Vibe;
  modelRoute: ModelRouteId;
  onChangeOccasion: (occasion: Occasion) => void;
  onChangeVibe: (vibe: Vibe) => void;
  onChangeModelRoute: (route: ModelRouteId) => void;
  onBack: () => void;
  onNext: () => void;
}

export function WizardStepOccasion({
  occasion,
  vibe,
  modelRoute,
  onChangeOccasion,
  onChangeVibe,
  onChangeModelRoute,
  onBack,
  onNext,
}: WizardStepOccasionProps) {
  // Show smart DeepSeek routing notice for Roast or Vulgar vibes
  const isEdgyVibe = vibe === 'Vulgar' || vibe === 'Roast';

  return (
    <section className="space-y-6">
      {/* Occasion Picker (Unmistakable mobile-first touch cards) */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-950">1. Choose Card Occasion</h3>
          <span className="rounded-full border border-neutral-950 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-neutral-950">
            Selected: {occasion}
          </span>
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

      {/* Vibe Picker */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-950">Vibe & Humor Tone</h3>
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

        {/* Smart DeepSeek Routing Notice when Vulgar or Roast is selected */}
        {isEdgyVibe && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <span className="font-semibold">Smart Model Routing Advisory:</span>{' '}
                <span>
                  <strong>{vibe}</strong> cards often work better on <strong>DeepSeek</strong> to
                  avoid overly cautious humor filters while still illustrating with Nano Banana 3.
                </span>
              </div>
            </div>
            {modelRoute !== 'deepseek-unfiltered' && (
              <button
                type="button"
                onClick={() => onChangeModelRoute('deepseek-unfiltered')}
                className="inline-flex items-center gap-1 rounded-md border border-amber-900 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Switch to DeepSeek <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Model Route Selector */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-950">AI Model Pipeline</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {MODEL_ROUTES.map((route) => {
            const isSelected = modelRoute === route.id;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => onChangeModelRoute(route.id)}
                className={`rounded-xl p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-950">{route.label}</span>
                  {route.id === 'gemini-neon' ? (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Recommended
                    </span>
                  ) : (
                    <span className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">
                      {route.badge}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-600">
                  {route.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Navigation Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onNext}
            className="rounded-lg bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            Continue to Brainstorm Jokes
          </button>
        </div>
      </div>
    </section>
  );
}
