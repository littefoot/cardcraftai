/**
 * AI Access Gate Modal for CardCraft AI.
 *
 * Triggered right when the user clicks "Generate Concepts" (Step 3) or
 * "Illustrate" (Step 4) without a saved API key or Managed Credits balance.
 * Only offers single-key all-in-one providers (native Text + Image generation
 * from one API key: Google Gemini or OpenAI) alongside the primary $5.00 CAD
 * Managed Credits option so users never need to juggle two separate keys.
 */
import { CreditCard, ExternalLink, KeyRound, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import type { ByokKeyVault, ModelRouteId } from '../types/card';

type SingleKeyProvider = 'gemini-neon' | 'gpt-6-3';

const SINGLE_KEY_PROVIDERS: {
  id: SingleKeyProvider;
  label: string;
  sublabel: string;
  placeholder: string;
  keyUrl: string;
  vaultField: keyof ByokKeyVault;
}[] = [
  {
    id: 'gemini-neon',
    label: 'Google Gemini',
    sublabel: 'Gemini + Nano Banana',
    placeholder: 'AIza... or AQ....',
    keyUrl: 'https://aistudio.google.com/apikey',
    vaultField: 'geminiNeonKey',
  },
  {
    id: 'gpt-6-3',
    label: 'OpenAI (ChatGPT)',
    sublabel: 'GPT + GPT Image',
    placeholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    vaultField: 'gpt63Key',
  },
];

interface AiAccessGateModalProps {
  /** Currently selected model route so the matching provider tab is pre-selected. */
  activeRoute: ModelRouteId;
  /** Current client-side BYOK vault. */
  vault: ByokKeyVault;
  /** Temporary owner-only test flag (strictly true only for jaredabt@gmail.com). */
  isAdminTester?: boolean;
  /** Saves the chosen provider's single key to BYOK vault, updates route, and runs generation. */
  onSaveKeyAndContinue: (provider: SingleKeyProvider, key: string) => void;
  /** Closes this gate and immediately launches HelcimPay.js for $5.00 CAD. */
  onChooseManagedCredits: () => void;
  /** Temporary owner-only simulated purchase callback (grants credits in Turso & resumes). */
  onSimulatePurchase?: (deltaCents: number) => Promise<void>;
  onClose: () => void;
}

export function AiAccessGateModal({
  activeRoute,
  vault,
  isAdminTester,
  onSaveKeyAndContinue,
  onChooseManagedCredits,
  onSimulatePurchase,
  onClose,
}: AiAccessGateModalProps) {
  const initialProvider: SingleKeyProvider =
    activeRoute === 'gpt-6-3' ? 'gpt-6-3' : 'gemini-neon';
  const [provider, setProvider] = useState<SingleKeyProvider>(initialProvider);

  const activeProviderMeta =
    SINGLE_KEY_PROVIDERS.find((p) => p.id === provider) || SINGLE_KEY_PROVIDERS[0];

  const [draftKey, setDraftKey] = useState<string>(vault[activeProviderMeta.vaultField] || '');
  const [validationError, setValidationError] = useState('');
  const [simulating, setSimulating] = useState(false);

  const handleSelectProvider = (next: SingleKeyProvider) => {
    setProvider(next);
    const meta = SINGLE_KEY_PROVIDERS.find((p) => p.id === next) || SINGLE_KEY_PROVIDERS[0];
    setDraftKey(vault[meta.vaultField] || '');
    setValidationError('');
  };

  const handleSubmitKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftKey.trim();
    if (!trimmed) {
      setValidationError(
        `Paste your ${activeProviderMeta.label} API key above, or use the $5 CAD credit pack below.`
      );
      return;
    }
    setValidationError('');
    onSaveKeyAndContinue(provider, trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-access-gate-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-[#fbfbfd] text-neutral-900">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="ai-access-gate-title"
                className="text-base font-semibold tracking-tight text-neutral-950"
              >
                Connect AI to Generate
              </h2>
              <p className="text-xs text-neutral-500">
                Use your own single API key or a one-time $5 CAD credit pack.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Option 1: Single-Key All-in-One Provider (Text + Image) */}
        <form
          onSubmit={handleSubmitKey}
          className="mt-5 rounded-xl border border-neutral-200 bg-[#fbfbfd] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-950">
              <KeyRound className="h-3.5 w-3.5 text-neutral-700" />
              <span>Option 1 — Your Own API Key (BYOK)</span>
            </div>
            <a
              href={activeProviderMeta.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
            >
              Get key
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {/* All-in-One Provider Switcher (1 key powers both jokes & artwork) */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {SINGLE_KEY_PROVIDERS.map((item) => {
              const isSelected = provider === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectProvider(item.id)}
                  className={`rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                      : 'border border-neutral-200 bg-white/70 text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  <div className="text-[11px] leading-tight">{item.label}</div>
                  <div className="mt-0.5 text-[10px] font-normal text-neutral-500">
                    {item.sublabel}
                  </div>
                </button>
              );
            })}
          </div>

          <input
            type="password"
            value={draftKey}
            onChange={(e) => {
              setDraftKey(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder={activeProviderMeta.placeholder}
            aria-label={`${activeProviderMeta.label} API Key`}
            autoFocus
            className="mt-2.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />

          {validationError && (
            <p className="mt-1.5 text-[11px] font-medium text-red-600">{validationError}</p>
          )}

          <button
            type="submit"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-neutral-950 bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Save Key &amp; Generate</span>
          </button>

          <p className="mt-2 text-[11px] text-neutral-500">
            One key powers both joke writing and cover art. Stored only in your browser.
          </p>
        </form>

        {/* Divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-neutral-200" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            or
          </span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        {/* Option 2: $5.00 CAD Managed Credits Pack (Primary Dark CTA) */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-950">
              Option 2 — Managed Credits Pack
            </span>
            <span className="text-xs font-bold text-neutral-950">$5.00 CAD</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
            No API key setup required. One-time payment includes ready-to-use AI credits for{' '}
            <strong className="font-semibold text-neutral-900">~8–10 complete cards</strong> plus
            unbranded back-cover printing.
          </p>
          <button
            type="button"
            onClick={onChooseManagedCredits}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-950 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Pay $5.00 CAD with Helcim</span>
          </button>
        </div>

        {/* Option 3: Temporary Owner-Only Simulate Purchase (strictly visible & server-locked to jaredabt@gmail.com) */}
        {isAdminTester && onSimulatePurchase && (
          <div className="mt-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-950">
              <span>Option 3 — Simulate Purchase (Admin Test)</span>
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                Owner Only
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={simulating}
                onClick={async () => {
                  setSimulating(true);
                  try {
                    await onSimulatePurchase(200);
                  } finally {
                    setSimulating(false);
                  }
                }}
                className="flex-1 rounded-lg border border-amber-900 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
              >
                {simulating ? 'Granting...' : 'Simulate $5 Pack (Full 200¢)'}
              </button>
              <button
                type="button"
                disabled={simulating}
                onClick={async () => {
                  setSimulating(true);
                  try {
                    await onSimulatePurchase(22);
                  } finally {
                    setSimulating(false);
                  }
                }}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-amber-900 hover:border-amber-900 disabled:opacity-50"
                title="Grants 22¢ (1 full card) so you can quickly test hitting the 0¢ cap"
              >
                1-Card Test (22¢)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
