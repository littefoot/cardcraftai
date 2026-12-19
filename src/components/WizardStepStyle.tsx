/**
 * Wizard Step 3: Starting Mode (Scratch / Templates / Bare-Bones Wireframes)
 * and Art Style Preset Selection.
 *
 * Shows clean geometric wireframe diagrams so users understand where negative
 * space is reserved for live browser print typography before generating art.
 */
import { Loader2, Paintbrush } from 'lucide-react';
import { ART_STYLES, LAYOUT_PRESETS } from '../data/presets';
import type { ArtStyleId, JokeConcept, StartingMode } from '../types/card';

interface WizardStepStyleProps {
  startingMode: StartingMode;
  layoutPresetId: string;
  artStyle: ArtStyleId;
  selectedConcept: JokeConcept | null;
  illustrating: boolean;
  errorNotice?: string;
  onChangeMode: (mode: StartingMode, defaultPresetId: string) => void;
  onChangePreset: (presetId: string) => void;
  onChangeArtStyle: (style: ArtStyleId) => void;
  onBack: () => void;
  onIllustrate: () => void;
}

const MODE_TABS: { id: StartingMode; label: string; subtitle: string }[] = [
  { id: 'scratch', label: 'Start from Scratch', subtitle: 'Open print sheet with 0.25" safe margins' },
  { id: 'template', label: 'Curated Templates (4)', subtitle: 'Complete editorial greeting card compositions' },
  { id: 'wireframe', label: 'Bare-Bones Wireframes (4)', subtitle: 'Pure graphic-design structural grids' },
];

export function WizardStepStyle({
  startingMode,
  layoutPresetId,
  artStyle,
  selectedConcept,
  illustrating,
  errorNotice,
  onChangeMode,
  onChangePreset,
  onChangeArtStyle,
  onBack,
  onIllustrate,
}: WizardStepStyleProps) {
  const visiblePresets = LAYOUT_PRESETS.filter((p) => p.mode === startingMode);

  return (
    <section className="space-y-6">
      {/* Selected Joke Recap Banner */}
      {selectedConcept && (
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Selected Joke ({selectedConcept.title})
          </div>
          <p className="mt-1 text-xs font-semibold text-neutral-950">{selectedConcept.frontHeadline}</p>
          <p className="mt-0.5 text-xs text-neutral-600">{selectedConcept.insideRightPayoff}</p>
        </div>
      )}

      {errorNotice && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          {errorNotice}
        </div>
      )}
      {/* Starting Mode + Layout Grid */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-950">Starting Layout</h3>

        {/* Mode Switcher */}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {MODE_TABS.map((tab) => {
            const isSelected = startingMode === tab.id;
            const firstMatch = LAYOUT_PRESETS.find((p) => p.mode === tab.id)?.id || 'scratch-blank';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeMode(tab.id, firstMatch)}
                className={`rounded-xl p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="text-xs font-semibold text-neutral-950">{tab.label}</div>
                <div className="mt-0.5 text-[11px] text-neutral-500">{tab.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Preset Cards with Miniature Wireframe Geometry Preview */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePresets.map((preset) => {
            const isSelected = layoutPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangePreset(preset.id)}
                className={`flex flex-col rounded-xl p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                {/* Miniature 4.25x5.5 proportion schematic */}
                <div
                  className="mb-3 flex aspect-[4.25/5.5] w-full flex-col justify-between rounded-md border border-neutral-200 p-2.5"
                  style={{ backgroundColor: preset.bgTint }}
                >
                  {preset.safeTextZone === 'top' && (
                    <>
                      <div className="space-y-1">
                        <div className="h-2 w-3/4 rounded-xs bg-neutral-900" />
                        <div className="h-1.5 w-1/2 rounded-xs bg-neutral-400" />
                      </div>
                      <div className="h-2/3 rounded border border-dashed border-neutral-300 bg-neutral-100/70" />
                    </>
                  )}
                  {preset.safeTextZone === 'center' && (
                    <div className="flex h-full items-center justify-center rounded border border-dashed border-neutral-300 bg-neutral-100/40 p-2">
                      <div className="w-full space-y-1 rounded border border-neutral-300 bg-white p-2">
                        <div className="mx-auto h-2 w-3/4 rounded-xs bg-neutral-900" />
                        <div className="mx-auto h-1.5 w-1/2 rounded-xs bg-neutral-400" />
                      </div>
                    </div>
                  )}
                  {preset.safeTextZone === 'bottom' && (
                    <>
                      <div className="h-2/3 rounded border border-dashed border-neutral-300 bg-neutral-100/70" />
                      <div className="space-y-1 pt-1">
                        <div className="mx-auto h-2 w-4/5 rounded-xs bg-neutral-900" />
                        <div className="mx-auto h-1.5 w-1/2 rounded-xs bg-neutral-400" />
                      </div>
                    </>
                  )}
                </div>

                <div className="text-xs font-semibold text-neutral-950">{preset.name}</div>
                <p className="mt-1 text-[11px] leading-snug text-neutral-600">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Art Style Selector: apples-to-apples visual thumbnails for all 14 illustration styles */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-950">Art Direction & Illustration Style</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ART_STYLES.map((style) => {
            const isSelected = artStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onChangeArtStyle(style.id)}
                className={`group flex flex-col rounded-xl p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                {/* Crisp 3:2 style preview thumbnail with subtle hover zoom */}
                <div className="mb-2.5 aspect-[3/2] w-full overflow-hidden rounded-lg border border-neutral-200/80 bg-[#faf9f6]">
                  <img
                    src={style.thumbnailUrl}
                    alt={`${style.label} style preview`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>

                {/* Style label paired with compact 3-color palette dots */}
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="text-xs font-semibold text-neutral-950">{style.label}</span>
                  <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                    {style.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 w-2.5 rounded-full border border-neutral-300/80"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </div>
                <p className="mt-1 px-0.5 text-[11px] leading-snug text-neutral-600">{style.description}</p>
              </button>
            );
          })}
        </div>

        {/* Navigation Footer -> Illustrate Card with Selected Style */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Back to Jokes
          </button>
          <button
            type="button"
            disabled={!selectedConcept || illustrating}
            onClick={onIllustrate}
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-300"
          >
            {illustrating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Paintbrush className="h-3.5 w-3.5" />
            )}
            {illustrating ? 'Illustrating with Nano Banana...' : 'Illustrate Card & Open Studio'}
          </button>
        </div>
      </div>
    </section>
  );
}
