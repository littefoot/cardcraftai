/**
 * BYOK (Bring Your Own Key) Settings Modal for CardCraft AI.
 *
 * Only surfaces all-in-one single-key providers that natively handle BOTH
 * joke writing (text) and cover illustration (image): Google Gemini and OpenAI.
 * Security guarantee: API keys entered here are saved strictly in browser
 * `localStorage` and are NEVER written to Cloud Firestore or logged externally.
 */
import { ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { ByokKeyVault, ModelRouteId } from '../types/card';

interface KeyVaultModalProps {
  vault: ByokKeyVault;
  activeRoute: ModelRouteId;
  onSave: (updated: ByokKeyVault, nextRoute: ModelRouteId) => void;
  onClose: () => void;
}

const PROVIDERS: {
  routeId: 'gemini-neon' | 'gpt-6-3';
  keyField: 'geminiNeonKey' | 'gpt63Key';
  label: string;
  subtitle: string;
  placeholder: string;
  keyUrl: string;
}[] = [
  {
    routeId: 'gemini-neon',
    keyField: 'geminiNeonKey',
    label: 'Google Gemini (Recommended)',
    subtitle: 'One key powers both Gemini joke writing and Nano Banana cover art.',
    placeholder: 'AIza... (AI Studio) or AQ.... (Vertex Express)',
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    routeId: 'gpt-6-3',
    keyField: 'gpt63Key',
    label: 'OpenAI (ChatGPT)',
    subtitle: 'One key powers both GPT joke writing and GPT Image cover art.',
    placeholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
];

export function KeyVaultModal({ vault, activeRoute, onSave, onClose }: KeyVaultModalProps) {
  const [draft, setDraft] = useState<ByokKeyVault>(vault);
  const [selectedRoute, setSelectedRoute] = useState<'gemini-neon' | 'gpt-6-3'>(
    activeRoute === 'gpt-6-3' ? 'gpt-6-3' : 'gemini-neon'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft, selectedRoute);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-neutral-950" />
            <div>
              <h2 className="text-base font-semibold text-neutral-950">BYOK Key Vault</h2>
              <p className="text-xs text-neutral-500">
                Single-key providers that power both joke writing and cover artwork.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Key Vault"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-neutral-200 bg-[#fbfbfd] p-3 text-xs text-neutral-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
          <span>
            Keys stay 100% client-side in browser <code>localStorage</code> and are never uploaded
            to Firestore.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {PROVIDERS.map((provider) => {
            const isActive = selectedRoute === provider.routeId;
            return (
              <div
                key={provider.routeId}
                onClick={() => setSelectedRoute(provider.routeId)}
                className={`cursor-pointer rounded-xl p-3.5 transition-colors ${
                  isActive
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        isActive
                          ? 'border-4 border-neutral-950 bg-white'
                          : 'border-neutral-400 bg-white'
                      }`}
                    />
                    <span className="text-xs font-semibold text-neutral-950">{provider.label}</span>
                  </div>
                  <a
                    href={provider.keyUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
                  >
                    Get key
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="mt-1 pl-5 text-[11px] text-neutral-500">{provider.subtitle}</p>
                <input
                  type="password"
                  value={draft[provider.keyField]}
                  onFocus={() => setSelectedRoute(provider.routeId)}
                  onChange={(e) => setDraft({ ...draft, [provider.keyField]: e.target.value })}
                  placeholder={provider.placeholder}
                  aria-label={`${provider.label} API Key`}
                  className="mt-2.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                />
              </div>
            );
          })}

          <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              Save &amp; Use Selected Provider
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
