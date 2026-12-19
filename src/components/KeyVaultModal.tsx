/**
 * BYOK (Bring Your Own Key) Settings Modal for CardCraft AI.
 *
 * Security guarantee: API keys entered here are saved strictly in browser
 * `localStorage` and are NEVER written to Cloud Firestore or logged externally.
 */
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { ByokKeyVault } from '../types/card';

interface KeyVaultModalProps {
  vault: ByokKeyVault;
  onSave: (updated: ByokKeyVault) => void;
  onClose: () => void;
}

const KEY_FIELDS: { key: keyof ByokKeyVault; label: string; placeholder: string }[] = [
  { key: 'geminiNeonKey', label: 'Gemini Neon API Key (Default Orchestrator)', placeholder: 'AIza... (AI Studio) or AQ.... (Vertex Express)' },
  { key: 'nanoBanana3Key', label: 'Nano Banana 3 Illustrator Key', placeholder: 'Optional separate key or reuse Gemini key' },
  { key: 'deepseekKey', label: 'DeepSeek API Key (Recommended for Vulgar / Roast)', placeholder: 'sk-...' },
  { key: 'gpt63Key', label: 'GPT-6.3 API Key', placeholder: 'sk-...' },
  { key: 'claudeKey', label: 'Claude API Key', placeholder: 'sk-ant-...' },
];

export function KeyVaultModal({ vault, onSave, onClose }: KeyVaultModalProps) {
  const [draft, setDraft] = useState<ByokKeyVault>(vault);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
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
                Use your own AI keys for $0 CAD free card creation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-neutral-200 bg-[#fbfbfd] p-3 text-xs text-neutral-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
          <span>
            Keys stay 100% client-side in browser <code>localStorage</code> and are never uploaded
            to Firestore. Leave blank to test with the built-in Studio Demo Engine.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {KEY_FIELDS.map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-semibold text-neutral-800">{field.label}</label>
              <input
                type="password"
                value={draft[field.key]}
                onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          ))}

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
              Save Keys Locally
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
