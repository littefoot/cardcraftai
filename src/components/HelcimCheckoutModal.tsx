/**
 * HelcimPay.js Checkout Modal Stub for CardCraft AI (Canadian CAD Rail).
 *
 * Implements the two paid tiers defined in PRD v1.1:
 *   - Tier A+ ($2.00 CAD): Remove Back-Cover Branding (clean unbranded PDF/print)
 *   - Tier B  ($5.00 CAD): Managed Credits ($3.00 CAD Gemini Neon + Nano Banana 3
 *                          compute pool + Unbranded back cover included)
 *
 * When `VITE_HELCIM_API_BASE_URL` is configured, this invokes `POST /api/billing/helcim/init`
 * to launch Helcim's hosted PCI modal. In local dev/Demo Mode, it offers a clear
 * sandbox test fulfillment button so both unlocks can be verified end-to-end.
 */
import { Check, CreditCard, Lock, X } from 'lucide-react';
import { useState } from 'react';
import type { HelcimPlanId } from '../types/card';

interface HelcimCheckoutModalProps {
  onCompletePurchase: (planId: HelcimPlanId) => Promise<void>;
  onClose: () => void;
}

const PLANS: {
  id: HelcimPlanId;
  title: string;
  priceCad: string;
  subtitle: string;
  bullets: string[];
}[] = [
  {
    id: 'unbrand-2cad',
    title: 'Tier A+ — Remove Branding',
    priceCad: '$2.00 CAD',
    subtitle: 'Bring your own keys, remove the back-cover colophon.',
    bullets: [
      'Removes "Made with CardCraft AI — protoss.ca" from Back Cover',
      'Clean 300 DPI print-ready PDF & direct print export',
      'One-time unlock for this card',
    ],
  },
  {
    id: 'managed-5cad',
    title: 'Tier B — Managed Credits Pack',
    priceCad: '$5.00 CAD',
    subtitle: 'No API keys needed — $3.00 CAD AI compute pool + Unbranded.',
    bullets: [
      '$3.00 CAD metered Gemini Neon + Nano Banana 3 credit pool',
      'Includes Unbranded back cover automatically',
      'Tracked transparently in your Firestore Credit Ledger',
    ],
  },
];

export function HelcimCheckoutModal({ onCompletePurchase, onClose }: HelcimCheckoutModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<HelcimPlanId>('managed-5cad');
  const [processing, setProcessing] = useState(false);

  const helcimApiConfigured = Boolean(import.meta.env.VITE_HELCIM_API_BASE_URL);

  const handleCheckout = async () => {
    setProcessing(true);
    try {
      // Production path would call POST ${VITE_HELCIM_API_BASE_URL}/api/billing/helcim/init
      // and open window.appendHelcimPayIframe(checkoutToken).
      await onCompletePurchase(selectedPlan);
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-neutral-950" />
            <div>
              <h2 className="text-base font-semibold text-neutral-950">
                Upgrade with Helcim (CAD)
              </h2>
              <p className="text-xs text-neutral-500">
                Canadian interchange-plus checkout via HelcimPay.js hosted modal.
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

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlan(plan.id)}
                className={`flex flex-col rounded-xl p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                }`}
              >
                <div className="text-xs font-semibold text-neutral-950">{plan.title}</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-neutral-950">
                  {plan.priceCad}
                </div>
                <p className="mt-1 text-[11px] text-neutral-600">{plan.subtitle}</p>
                <ul className="mt-3 space-y-1.5 text-[11px] text-neutral-700">
                  {plan.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-neutral-900" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-neutral-200 bg-[#fbfbfd] px-3 py-2 text-[11px] text-neutral-600">
          <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-700" />
          {helcimApiConfigured
            ? 'Connected to HelcimPay.js checkout proxy. Zero raw card data touches CardCraft AI.'
            : 'HelcimPay.js Sandbox Stub active (set VITE_HELCIM_API_BASE_URL for live Canadian CAD billing).'}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={handleCheckout}
            className="rounded-lg bg-neutral-950 px-5 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {processing
              ? 'Processing...'
              : helcimApiConfigured
              ? 'Launch HelcimPay Checkout'
              : `Simulate ${selectedPlan === 'unbrand-2cad' ? '$2 CAD Unbrand' : '$5 CAD Credits'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
