/**
 * Live Editable Card Studio Canvas for CardCraft AI.
 *
 * Features a 4-panel switcher (Front Cover, Inside Left, Inside Right, Back
 * Cover), live-editable typography over generated artwork, self-hosted print
 * font & alignment controls, and the Back Cover colophon with Helcim upgrade
 * trigger when in BYOK Free mode.
 */
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Loader2,
  Printer,
  Save,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CARD_FONTS } from '../data/presets';
import { PROTOSS_QR_DOTS_PATH_D, PROTOSS_QR_MODULES } from '../data/protossQr';
import type {
  CardDocument,
  CardFontId,
  CardPanelData,
  PanelId,
  TextAlignOption,
} from '../types/card';

interface StudioCanvasProps {
  card: CardDocument;
  isPersistedInLibrary: boolean;
  onUpdateCard: (updated: CardDocument) => void;
  onSaveCard: (card: CardDocument) => Promise<void>;
  onOpenBilling: () => void;
  onGoToPrint: () => void;
}

const PANEL_TABS: { id: PanelId; label: string }[] = [
  { id: 'front', label: 'Front Cover' },
  { id: 'insideLeft', label: 'Inside Left' },
  { id: 'insideRight', label: 'Inside Right' },
  { id: 'back', label: 'Back Cover' },
];

const INK_SWATCHES = ['#0a0a0a', '#262626', '#1e3a5f', '#7c2d12', '#14532d', '#881337'];

export function StudioCanvas({
  card,
  isPersistedInLibrary,
  onUpdateCard,
  onSaveCard,
  onOpenBilling,
  onGoToPrint,
}: StudioCanvasProps) {
  const [activePanelId, setActivePanelId] = useState<PanelId>('front');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Fingerprint editable card state so Save button disables cleanly when current version is already saved
  const cardFingerprint = useMemo(
    () => JSON.stringify({ title: card.title, unbranded: card.unbranded, panels: card.panels }),
    [card.title, card.unbranded, card.panels]
  );
  const [savedFingerprint, setSavedFingerprint] = useState<string>(() =>
    isPersistedInLibrary ? cardFingerprint : ''
  );

  // Sync savedFingerprint when switching to a different saved card
  useEffect(() => {
    setSavedFingerprint(isPersistedInLibrary ? cardFingerprint : '');
    setSaveError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, isPersistedInLibrary]);

  const isAlreadySaved = Boolean(savedFingerprint && savedFingerprint === cardFingerprint);

  const panel = card.panels[activePanelId];
  const fontMeta = CARD_FONTS.find((f) => f.id === panel.style.fontFamily) || CARD_FONTS[0];

  /** Updates any field on the currently selected panel. */
  const updatePanel = (patch: Partial<CardPanelData>) => {
    onUpdateCard({
      ...card,
      updatedAt: new Date().toISOString(),
      panels: {
        ...card.panels,
        [activePanelId]: { ...panel, ...patch },
      },
    });
  };

  /** Updates typography style properties for the currently selected panel. */
  const updateStyle = (patch: Partial<CardPanelData['style']>) => {
    updatePanel({ style: { ...panel.style, ...patch } });
  };

  const handleSave = async () => {
    if (saving || isAlreadySaved) return;
    setSaving(true);
    setSaveError('');
    try {
      await onSaveCard(card);
      setSavedFingerprint(cardFingerprint);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed — check connection.');
    } finally {
      setSaving(false);
    }
  };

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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Studio Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {PANEL_TABS.map((tab) => {
            const isSelected = activePanelId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePanelId(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                    : 'border border-neutral-200 bg-white font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || isAlreadySaved}
            onClick={handleSave}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              isAlreadySaved
                ? 'cursor-default border border-neutral-200 bg-neutral-100 text-neutral-400'
                : 'border border-neutral-950 bg-white text-neutral-950 hover:bg-neutral-50 disabled:opacity-50'
            }`}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isAlreadySaved ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving ? 'Saving...' : isAlreadySaved ? 'Saved' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={onGoToPrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Download PDF
          </button>
        </div>
      </div>

      {saveError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
          {saveError}
        </div>
      )}

      {/* Main Split: Hero Card Canvas (Left) + Typography Inspector (Right) */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Hero Card Canvas */}
        <div className="flex items-center justify-center rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10">
          <div
            className="relative aspect-[4.25/5.5] w-full max-w-[420px] overflow-hidden rounded-lg border border-neutral-200 shadow-sm"
            style={{ backgroundColor: panel.backgroundColor || '#ffffff', containerType: 'inline-size' }}
          >
            {/* Generated / Procedural Artwork Layer */}
            {panel.artworkDataUrl && (
              <img
                src={panel.artworkDataUrl}
                alt={`${panel.label} artwork`}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            )}

            {/* Subtle 0.25" safe margin indicator */}
            <div className="pointer-events-none absolute inset-[5.8%] rounded-xs border border-dashed border-neutral-400/30" />

            {/* Live Editable Text Overlay Layer (uses identical 68% measure & cqw scaling as PrintSheetStudio) */}
            <div
              className={`relative z-10 flex h-full flex-col px-[16%] ${justifyClass} ${alignClass} ${fontMeta.cssClass}`}
              style={{ color: panel.style.textColor }}
            >
              {panel.headline !== undefined && (
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => updatePanel({ headline: e.currentTarget.textContent || '' })}
                  className="rounded px-1 py-0.5 font-semibold leading-snug outline-none focus:bg-white/75 focus:ring-1 focus:ring-neutral-400"
                  style={{ fontSize: `${(panel.style.headlineSize / 4.2).toFixed(2)}cqw` }}
                >
                  {panel.headline}
                </div>
              )}

              {panel.body && (
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => updatePanel({ body: e.currentTarget.textContent || '' })}
                  className="mt-[2.5%] whitespace-pre-line rounded px-1 py-0.5 leading-relaxed outline-none focus:bg-white/75 focus:ring-1 focus:ring-neutral-400"
                  style={{ fontSize: `${(panel.style.bodySize / 4.2).toFixed(2)}cqw` }}
                >
                  {panel.body}
                </div>
              )}

              {panel.footer && (
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => updatePanel({ footer: e.currentTarget.textContent || '' })}
                  className="mt-[5%] rounded px-1 py-0.5 font-medium outline-none focus:bg-white/75 focus:ring-1 focus:ring-neutral-400"
                  style={{ fontSize: `${(Math.max(11, panel.style.bodySize - 1) / 4.2).toFixed(2)}cqw` }}
                >
                  {panel.footer}
                </div>
              )}
            </div>

            {/* Back Cover Prominent Protoss QR Code Branding (BYOK Free only — removed on $5 Managed or $2 Unbrand) */}
            {activePanelId === 'back' && !card.unbranded && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-[14%] text-center">
                <div className="rounded-xl border border-neutral-200 bg-white p-[5%] shadow-xs">
                  <svg
                    viewBox={`0 0 ${PROTOSS_QR_MODULES} ${PROTOSS_QR_MODULES}`}
                    className="h-auto w-[132px] max-w-full text-neutral-950 sm:w-[144px]"
                    aria-label="Scan to visit protoss.ca"
                    role="img"
                  >
                    <path d={PROTOSS_QR_DOTS_PATH_D} fill="currentColor" fillRule="evenodd" />
                  </svg>
                </div>
                <div
                  className="mt-[6%] font-semibold tracking-tight text-neutral-950"
                  style={{ fontSize: '4.1cqw' }}
                >
                  CardCraft AI
                </div>
                <div
                  className="mt-[1%] font-medium text-neutral-600"
                  style={{ fontSize: '3.0cqw' }}
                >
                  is a <span className="font-semibold text-neutral-950">protoss.ca</span> brand
                </div>
                <button
                  type="button"
                  onClick={onOpenBilling}
                  className="mt-[6%] inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-neutral-800 hover:border-neutral-950"
                >
                  <Sparkles className="h-3 w-3" />
                  Remove Branding ($2 CAD)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Typography & Copy Inspector */}
        <aside className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              Card Title
            </label>
            <input
              type="text"
              value={card.title}
              onChange={(e) => onUpdateCard({ ...card, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-200 bg-[#fbfbfd] px-3 py-1.5 text-xs font-medium text-neutral-950 focus:border-neutral-950 focus:bg-white focus:outline-none"
            />
          </div>

          <hr className="border-neutral-100" />

          {/* Copy Inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-800">Headline</label>
              <textarea
                rows={2}
                value={panel.headline}
                onChange={(e) => updatePanel({ headline: e.target.value })}
                placeholder="Click canvas or type headline..."
                className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-800">
                Subtext / Inside Message
              </label>
              <textarea
                rows={3}
                value={panel.body}
                onChange={(e) => updatePanel({ body: e.target.value })}
                placeholder="Write a personal note or punchline..."
                className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-800">
                Signature / Footer
              </label>
              <input
                type="text"
                value={panel.footer}
                onChange={(e) => updatePanel({ footer: e.target.value })}
                placeholder="e.g., Love, Alex"
                className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </div>

          <hr className="border-neutral-100" />

          {/* Typography Controls */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-800">Print Font</label>
              <select
                value={panel.style.fontFamily}
                onChange={(e) => updateStyle({ fontFamily: e.target.value as CardFontId })}
                className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
              >
                {CARD_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-neutral-600">
                  Headline ({panel.style.headlineSize}px)
                </label>
                <input
                  type="range"
                  min={14}
                  max={36}
                  value={panel.style.headlineSize}
                  onChange={(e) => updateStyle({ headlineSize: Number(e.target.value) })}
                  className="mt-1 w-full accent-neutral-950"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-neutral-600">
                  Body ({panel.style.bodySize}px)
                </label>
                <input
                  type="range"
                  min={11}
                  max={24}
                  value={panel.style.bodySize}
                  onChange={(e) => updateStyle({ bodySize: Number(e.target.value) })}
                  className="mt-1 w-full accent-neutral-950"
                />
              </div>
            </div>

            {/* Alignment (Safe Zone is locked to the layout preset selected before art generation) */}
            <div>
              <span className="block text-[11px] font-medium text-neutral-600">Alignment</span>
              <div className="mt-1 flex gap-1.5">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                  ] as { id: TextAlignOption; icon: typeof AlignLeft }[]
                ).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateStyle({ align: id })}
                    className={`flex flex-1 items-center justify-center rounded-md py-1.5 ${
                      panel.style.align === id
                        ? 'border-2 border-neutral-950 bg-white text-neutral-950'
                        : 'border border-neutral-200 bg-[#fbfbfd] text-neutral-600'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>

            {/* Ink Swatches */}
            <div>
              <span className="block text-[11px] font-medium text-neutral-600">Ink Color</span>
              <div className="mt-1.5 flex items-center gap-2">
                {INK_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateStyle({ textColor: hex })}
                    className={`h-6 w-6 rounded-full border ${
                      panel.style.textColor === hex
                        ? 'ring-2 ring-neutral-950 ring-offset-2'
                        : 'border-neutral-300'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select ink color ${hex}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
