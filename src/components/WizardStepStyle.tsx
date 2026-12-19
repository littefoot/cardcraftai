/**
 * Wizard Step 4: Starting Mode (Scratch / Templates / Bare-Bones Wireframes),
 * Art Style Preset Selection (including "Other — Name a Style"), and optional
 * Role 2 (Style) & Role 3 (Scene / Setting) multimodal reference uploads.
 *
 * Shows clean geometric wireframe diagrams so users understand where negative
 * space is reserved for live browser print typography before generating art.
 */
import { ImagePlus, Loader2, MapPin, Paintbrush, Palette, Sparkles, X } from 'lucide-react';
import { useRef } from 'react';
import { ART_STYLES, LAYOUT_PRESETS } from '../data/presets';
import { compressImageFile } from '../lib/imageUtils';
import type { ArtStyleId, JokeConcept, StartingMode } from '../types/card';

interface WizardStepStyleProps {
  startingMode: StartingMode;
  layoutPresetId: string;
  artStyle: ArtStyleId;
  /** User-entered custom art style description when `artStyle === 'custom-other'`. */
  customArtStyle: string;
  /** Role 2: Optional style reference images (up to 2). */
  styleReferenceImages: string[];
  /** Role 3: Optional scene/setting reference photos (up to 3). */
  sceneReferenceImages: string[];
  selectedConcept: JokeConcept | null;
  illustrating: boolean;
  errorNotice?: string;
  onChangeMode: (mode: StartingMode, defaultPresetId: string) => void;
  onChangePreset: (presetId: string) => void;
  onChangeArtStyle: (style: ArtStyleId) => void;
  onChangeCustomArtStyle: (value: string) => void;
  onChangeStyleRefImages: (images: string[]) => void;
  onChangeSceneRefImages: (images: string[]) => void;
  onBack: () => void;
  onIllustrate: () => void;
}

const MAX_STYLE_REF_IMAGES = 2;
const MAX_SCENE_REF_IMAGES = 3;

const MODE_TABS: { id: StartingMode; label: string; subtitle: string; recommended?: boolean }[] = [
  { id: 'scratch', label: 'Start from Scratch', subtitle: 'Open print sheet with 0.25" safe margins' },
  {
    id: 'template',
    label: 'Curated Templates (4)',
    subtitle: 'Complete editorial greeting card compositions',
    recommended: true,
  },
  { id: 'wireframe', label: 'Bare-Bones Wireframes (4)', subtitle: 'Pure graphic-design structural grids' },
];

export function WizardStepStyle({
  startingMode,
  layoutPresetId,
  artStyle,
  customArtStyle,
  styleReferenceImages,
  sceneReferenceImages,
  selectedConcept,
  illustrating,
  errorNotice,
  onChangeMode,
  onChangePreset,
  onChangeArtStyle,
  onChangeCustomArtStyle,
  onChangeStyleRefImages,
  onChangeSceneRefImages,
  onBack,
  onIllustrate,
}: WizardStepStyleProps) {
  const visiblePresets = LAYOUT_PRESETS.filter((p) => p.mode === startingMode);
  const styleInputRef = useRef<HTMLInputElement>(null);
  const sceneInputRef = useRef<HTMLInputElement>(null);

  /** Compresses and appends up to 2 Role 2 style reference images. */
  const handleStyleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = MAX_STYLE_REF_IMAGES - styleReferenceImages.length;
    if (remaining <= 0) return;
    const compressed = await Promise.all(files.slice(0, remaining).map((f) => compressImageFile(f)));
    onChangeStyleRefImages([...styleReferenceImages, ...compressed].slice(0, MAX_STYLE_REF_IMAGES));
    if (styleInputRef.current) styleInputRef.current.value = '';
  };

  /** Compresses and appends up to 3 Role 3 scene/setting reference photos. */
  const handleSceneUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = MAX_SCENE_REF_IMAGES - sceneReferenceImages.length;
    if (remaining <= 0) return;
    const compressed = await Promise.all(files.slice(0, remaining).map((f) => compressImageFile(f)));
    onChangeSceneRefImages([...sceneReferenceImages, ...compressed].slice(0, MAX_SCENE_REF_IMAGES));
    if (sceneInputRef.current) sceneInputRef.current.value = '';
  };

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
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-neutral-950">{tab.label}</span>
                  {tab.recommended && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Recommended
                    </span>
                  )}
                </div>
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

      {/* Art Style Selector: apples-to-apples visual thumbnails + Other (Name a Style) */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-950">Art Direction &amp; Illustration Style</h3>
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
                {/* Crisp 3:2 style preview thumbnail, or dashed custom-style icon tile */}
                {style.thumbnailUrl ? (
                  <div className="mb-2.5 aspect-[3/2] w-full overflow-hidden rounded-lg border border-neutral-200/80 bg-[#faf9f6]">
                    <img
                      src={style.thumbnailUrl}
                      alt={`${style.label} style preview`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                ) : (
                  <div className="mb-2.5 flex aspect-[3/2] w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-neutral-300 bg-[#fbfbfd] text-neutral-500 transition-colors group-hover:border-neutral-500 group-hover:text-neutral-800">
                    <Sparkles className="h-5 w-5" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider">
                      Custom Medium
                    </span>
                  </div>
                )}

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

        {/* Custom Art Style input field when "Other (Name a Style)" is selected */}
        {artStyle === 'custom-other' && (
          <div className="mt-4 rounded-xl border border-neutral-200 bg-[#fbfbfd] p-4">
            <label htmlFor="custom-art-style" className="block text-xs font-semibold text-neutral-900">
              Name or Describe Your Custom Art Style
            </label>
            <input
              id="custom-art-style"
              type="text"
              value={customArtStyle}
              onChange={(e) => onChangeCustomArtStyle(e.target.value)}
              placeholder="e.g., 1980s Studio Trigger neon anime, medieval stained glass, LEGO diorama, Calvin & Hobbes ink..."
              className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>
        )}

        {/* Role 2 (Style) & Role 3 (Scene / Setting) Optional Reference Uploads */}
        <div className="mt-5 grid gap-4 border-t border-neutral-100 pt-5 md:grid-cols-2">
          {/* Role 2: Style Reference Image (Optional, up to 2) */}
          <div className="rounded-xl border border-neutral-200 bg-[#fbfbfd] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                  <Palette className="h-3.5 w-3.5 text-neutral-700" />
                  Style Reference Image (Optional)
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-500">
                  Upload up to {MAX_STYLE_REF_IMAGES} artworks to copy only their brushwork &amp; palette.
                </p>
              </div>
              <button
                type="button"
                disabled={styleReferenceImages.length >= MAX_STYLE_REF_IMAGES}
                onClick={() => styleInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-800 hover:border-neutral-950 disabled:opacity-40"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Add ({styleReferenceImages.length}/{MAX_STYLE_REF_IMAGES})
              </button>
              <input
                ref={styleInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleStyleUpload}
                className="hidden"
              />
            </div>

            {styleReferenceImages.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {styleReferenceImages.map((src, idx) => (
                  <div
                    key={`style-ref-${idx}`}
                    className="relative h-16 w-16 overflow-hidden rounded-lg border border-neutral-200 bg-white"
                  >
                    <img
                      src={src}
                      alt={`Style reference ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeStyleRefImages(styleReferenceImages.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove style reference"
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950/85 text-white hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Role 3: Scene / Setting Reference Photo (Optional, up to 3) */}
          <div className="rounded-xl border border-neutral-200 bg-[#fbfbfd] p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                  <MapPin className="h-3.5 w-3.5 text-neutral-700" />
                  Scene / Setting Reference Photo (Optional)
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-500">
                  e.g. backyard, cottage, or living room (up to {MAX_SCENE_REF_IMAGES} photos).
                </p>
              </div>
              <button
                type="button"
                disabled={sceneReferenceImages.length >= MAX_SCENE_REF_IMAGES}
                onClick={() => sceneInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-800 hover:border-neutral-950 disabled:opacity-40"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Add ({sceneReferenceImages.length}/{MAX_SCENE_REF_IMAGES})
              </button>
              <input
                ref={sceneInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleSceneUpload}
                className="hidden"
              />
            </div>

            {sceneReferenceImages.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {sceneReferenceImages.map((src, idx) => (
                  <div
                    key={`scene-ref-${idx}`}
                    className="relative h-16 w-16 overflow-hidden rounded-lg border border-neutral-200 bg-white"
                  >
                    <img
                      src={src}
                      alt={`Scene reference ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSceneRefImages(sceneReferenceImages.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove scene reference"
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950/85 text-white hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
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
