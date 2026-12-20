/**
 * Live HelcimPay.js Checkout Modal for CardCraft AI (Canadian CAD Rail).
 *
 * High-Level Intent:
 * Provides a light-themed plan selector and launches Helcim's official
 * PCI-compliant inline payment modal (`HelcimPay.js`) for CardCraft AI's two
 * paid Canadian Dollar tiers:
 *   - Tier A+ ($2.00 CAD): Remove Back-Cover Branding
 *   - Tier B  ($5.00 CAD): $2.00 CAD Managed AI Compute Cap + Unbranded Back Cover
 *
 * Mechanics & Logic Flow:
 * 1. Zero Third-Party Load on Startup: `https://secure.helcim.app/helcim-pay/services/start.js`
 *    is NOT loaded in `index.html`; instead it is injected dynamically on demand
 *    only when the user clicks Pay.
 * 2. Server-Side Init: Calls `POST ${VITE_HELCIM_API_BASE_URL}` with
 *    `{ action: 'init', planId, uid, email, cardId }`. The backend maps `planId`
 *    to the fixed CAD price and returns `{ checkoutToken, verifyToken }`.
 * 3. Hosted Payment Iframe: Calls `window.appendHelcimPayIframe(checkoutToken)`
 *    and subscribes to `window` `message` events matching
 *    `helcim-pay-js-${checkoutToken}`.
 * 4. Server-Side Verification: On `SUCCESS`, forwards `{ hash, data, verifyToken }`
 *    to `POST ${VITE_HELCIM_API_BASE_URL}` with `action: 'verify'`. Only after
 *    the backend verifies `APPROVED` status and the SHA-256 signature does this
 *    modal invoke `onCompletePurchase(planId, transactionId)` and close.
 */
import { AlertCircle, Check, CreditCard, Lock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HelcimPlanId, UserSession } from '../types/card';

/** Official HelcimPay.js hosted script URL (loaded dynamically on checkout). */
const HELCIM_PAY_SCRIPT_URL = 'https://secure.helcim.app/helcim-pay/services/start.js';

/** Default CORS-locked checkout proxy hosted on protoss-web. */
const DEFAULT_HELCIM_API_URL = 'https://protoss.ca/api/checkout/cardcraft';

/** Global window declarations injected by HelcimPay.js `start.js`. */
declare global {
  interface Window {
    appendHelcimPayIframe?: (checkoutToken: string, allowExit?: boolean) => void;
    removeHelcimPayIframe?: () => void;
  }
}

interface HelcimCheckoutModalProps {
  session: UserSession;
  activeCardId?: string;
  /** When provided, skips the 2-plan picker/downsell screen and immediately launches HelcimPay.js for this plan. */
  autoLaunchPlan?: HelcimPlanId;
  onCompletePurchase: (planId: HelcimPlanId, transactionId?: string) => Promise<void>;
  onClose: () => void;
}

interface HelcimInitResponse {
  checkoutToken?: string;
  verifyToken?: string;
  error?: string;
}

interface HelcimVerifyResponse {
  verified?: boolean;
  transactionId?: string;
  error?: string;
}

interface HelcimPostMessageEvent {
  eventName?: string;
  eventStatus?: string;
  eventMessage?: unknown;
}

const PLANS: {
  id: HelcimPlanId;
  title: string;
  priceCad: string;
  ctaLabel: string;
  subtitle: string;
  bullets: string[];
}[] = [
  {
    id: 'unbrand-2cad',
    title: 'Tier A+ — Remove Branding',
    priceCad: '$2.00 CAD',
    ctaLabel: 'Pay $2.00 CAD with Helcim',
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
    ctaLabel: 'Pay $5.00 CAD with Helcim',
    subtitle: 'No API keys needed — $2.00 CAD API compute cap + Unbranded.',
    bullets: [
      '$2.00 CAD metered Gemini + Nano Banana API compute limit cap',
      'Includes Unbranded back cover automatically',
      'Tracked transparently in your Firestore Credit Ledger',
    ],
  },
];

/**
 * Dynamically injects HelcimPay.js into `<head>` on first checkout click so
 * CardCraft AI maintains zero third-party script requests during initial load.
 */
function ensureHelcimPayScriptLoaded(): Promise<void> {
  if (typeof window.appendHelcimPayIframe === 'function') {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${HELCIM_PAY_SCRIPT_URL}"]`
    );

    if (existing) {
      // Script tag exists from an earlier attempt; wait briefly for its global or attach listeners.
      const onLoad = () => {
        if (typeof window.appendHelcimPayIframe === 'function') {
          resolve();
        } else {
          reject(new Error('HelcimPay.js loaded but did not register appendHelcimPayIframe.'));
        }
      };
      existing.addEventListener('load', onLoad, { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load HelcimPay.js payment script.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = HELCIM_PAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (typeof window.appendHelcimPayIframe === 'function') {
        resolve();
      } else {
        reject(new Error('HelcimPay.js loaded but did not initialize checkout launcher.'));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Unable to load HelcimPay.js from secure.helcim.app. Check your connection.'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Cleanly tears down Helcim's hosted payment iframe using Helcim's helper when
 * present, falling back to direct DOM removal by Helcim's standard iframe ID.
 */
function cleanupHelcimIframe(): void {
  try {
    if (typeof window.removeHelcimPayIframe === 'function') {
      window.removeHelcimPayIframe();
    }
  } catch {
    // Ignore errors from Helcim's cleanup helper and fall through to DOM check.
  }

  const iframe = document.getElementById('helcimPayIframe');
  if (iframe && iframe.parentNode) {
    iframe.parentNode.removeChild(iframe);
  }
}

/**
 * Normalizes HelcimPay.js `eventMessage` payloads across SDK response shapes.
 *
 * HelcimPay.js may send `eventMessage` as a JSON string or an object shaped as:
 *   - `{ data: { data: { transactionId, status, ... }, hash }, status: 200 }`
 *   - `{ data: { transactionId, status, ... }, hash }`
 * Returns `{ data, hash }` ready for server-side SHA-256 verification.
 */
function extractHelcimReceipt(eventMessage: unknown): {
  data: Record<string, unknown> | null;
  hash: string;
} {
  let parsed: unknown = eventMessage;
  if (typeof eventMessage === 'string') {
    try {
      parsed = JSON.parse(eventMessage);
    } catch {
      return { data: null, hash: '' };
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { data: null, hash: '' };
  }

  const root = parsed as Record<string, unknown>;
  const outerData =
    root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : root;

  // Nested `{ data: { data: { ...tx }, hash } }` envelope used by HelcimPay.js v2
  if (outerData.data && typeof outerData.data === 'object') {
    return {
      data: outerData.data as Record<string, unknown>,
      hash: typeof outerData.hash === 'string' ? outerData.hash : '',
    };
  }

  // Flat `{ data: { ...tx }, hash }` envelope
  return {
    data: outerData,
    hash: typeof root.hash === 'string' ? root.hash : '',
  };
}

export function HelcimCheckoutModal({
  session,
  activeCardId,
  autoLaunchPlan,
  onCompletePurchase,
  onClose,
}: HelcimCheckoutModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<HelcimPlanId>(autoLaunchPlan || 'managed-5cad');
  const [statusPhase, setStatusPhase] = useState<'idle' | 'initializing' | 'awaiting-payment' | 'verifying'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [noticeMessage, setNoticeMessage] = useState<string>('');

  // Keep a ref to the active window message listener so we always clean it up on unmount or cancel.
  const messageListenerRef = useRef<((event: MessageEvent) => void) | null>(null);
  // Prevent React StrictMode from double-launching HelcimPay.js when autoLaunchPlan is set.
  const hasAutoLaunchedRef = useRef(false);

  const helcimEndpoint =
    (import.meta.env.VITE_HELCIM_API_BASE_URL as string | undefined)?.trim() ||
    DEFAULT_HELCIM_API_URL;

  const activePlan = PLANS.find((p) => p.id === selectedPlan) || PLANS[1];
  const isBusy = statusPhase !== 'idle';

  /** Removes any active Helcim postMessage listener and iframe cleanly. */
  const detachHelcimSession = () => {
    if (messageListenerRef.current) {
      window.removeEventListener('message', messageListenerRef.current);
      messageListenerRef.current = null;
    }
    cleanupHelcimIframe();
  };

  // Ensure listeners and iframes are always cleaned up if the modal unmounts unexpectedly.
  useEffect(() => {
    return () => {
      detachHelcimSession();
    };
  }, []);

  // Immediately launch HelcimPay.js on mount when triggered from a direct Pay CTA (no downsell popup).
  useEffect(() => {
    if (autoLaunchPlan && !hasAutoLaunchedRef.current) {
      hasAutoLaunchedRef.current = true;
      void handleCheckout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLaunchPlan]);

  /**
   * Starts the live HelcimPay.js checkout flow:
   *   1. POST `action: 'init'` to the CORS-locked protoss-web backend.
   *   2. Dynamically load Helcim's `start.js` script.
   *   3. Open `window.appendHelcimPayIframe(checkoutToken)` and listen for `SUCCESS` / `ABORTED` / `HIDE`.
   */
  const handleCheckout = async () => {
    setErrorMessage('');
    setNoticeMessage('');
    setStatusPhase('initializing');
    detachHelcimSession();

    try {
      const initResponse = await fetch(helcimEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'init',
          planId: selectedPlan,
          uid: session.uid,
          email: session.email || undefined,
          cardId: activeCardId,
        }),
      });

      const initPayload = (await initResponse.json().catch(() => ({}))) as HelcimInitResponse;

      if (!initResponse.ok || !initPayload.checkoutToken || !initPayload.verifyToken) {
        const fallbackMsg =
          initResponse.status === 404
            ? `Checkout endpoint (${helcimEndpoint}) is not deployed yet. Please try again after deployment.`
            : initPayload.error ||
              `Checkout initialization failed (HTTP ${initResponse.status}). Please try again.`;
        setErrorMessage(fallbackMsg);
        setStatusPhase('idle');
        return;
      }

      const { checkoutToken, verifyToken } = initPayload;
      const planForSession = selectedPlan;
      const expectedEventName = `helcim-pay-js-${checkoutToken}`;

      // Load HelcimPay.js script on demand before opening the iframe.
      await ensureHelcimPayScriptLoaded();

      // Attach postMessage handler for this specific checkoutToken.
      const handleHelcimMessage = async (event: MessageEvent) => {
        const msg = event.data as HelcimPostMessageEvent | null;
        if (!msg || typeof msg !== 'object' || msg.eventName !== expectedEventName) {
          return;
        }

        const status = String(msg.eventStatus || '').toUpperCase();

        if (status === 'ABORTED' || status === 'HIDE') {
          detachHelcimSession();
          setStatusPhase('idle');
          setNoticeMessage('Checkout closed before payment completed. No charge was made.');
          return;
        }

        if (status === 'SUCCESS') {
          setStatusPhase('verifying');
          const { data, hash } = extractHelcimReceipt(msg.eventMessage);

          try {
            const verifyResponse = await fetch(helcimEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'verify',
                planId: planForSession,
                hash,
                data,
                verifyToken,
              }),
            });

            const verifyPayload = (await verifyResponse
              .json()
              .catch(() => ({}))) as HelcimVerifyResponse;

            if (!verifyResponse.ok || !verifyPayload.verified) {
              throw new Error(
                verifyPayload.error ||
                  'Payment succeeded at Helcim, but server verification failed. Please contact support.'
              );
            }

            // Tear down Helcim iframe, fulfill credits/unbrand in Firestore, and close modal.
            detachHelcimSession();
            await onCompletePurchase(planForSession, verifyPayload.transactionId);
            setStatusPhase('idle');
            onClose();
          } catch (verifyErr) {
            detachHelcimSession();
            setStatusPhase('idle');
            setErrorMessage(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Unable to verify Helcim payment. Please contact support.'
            );
          }
        }
      };

      messageListenerRef.current = handleHelcimMessage;
      window.addEventListener('message', handleHelcimMessage);

      // Launch Helcim's PCI-compliant hosted payment modal.
      setStatusPhase('awaiting-payment');
      window.appendHelcimPayIframe?.(checkoutToken);
    } catch (err) {
      detachHelcimSession();
      setStatusPhase('idle');
      const rawMessage = err instanceof Error ? err.message : '';
      const isNetworkFailure =
        rawMessage.toLowerCase().includes('failed to fetch') ||
        rawMessage.toLowerCase().includes('networkerror');
      setErrorMessage(
        isNetworkFailure
          ? `Could not reach ${helcimEndpoint}. Ensure the checkout endpoint is deployed and reachable.`
          : rawMessage || 'Unable to start Helcim checkout. Please try again.'
      );
    }
  };

  const buttonLabel = (() => {
    if (statusPhase === 'initializing') return 'Connecting to Helcim...';
    if (statusPhase === 'awaiting-payment') return 'Complete Payment in Helcim...';
    if (statusPhase === 'verifying') return 'Verifying Transaction...';
    return activePlan.ctaLabel;
  })();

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
            onClick={() => {
              detachHelcimSession();
              onClose();
            }}
            aria-label="Close checkout modal"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hide the 2-plan downsell grid when launched directly from a specific Pay CTA */}
        {!autoLaunchPlan ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setSelectedPlan(plan.id);
                    setErrorMessage('');
                    setNoticeMessage('');
                  }}
                  className={`flex flex-col rounded-xl p-4 text-left transition-colors disabled:opacity-60 ${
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
        ) : (
          <div className="mt-5 rounded-xl border border-neutral-200 bg-[#fbfbfd] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-950">{activePlan.title}</span>
              <span className="text-base font-bold text-neutral-950">{activePlan.priceCad}</span>
            </div>
            <p className="mt-1 text-xs text-neutral-600">{activePlan.subtitle}</p>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-neutral-200 bg-[#fbfbfd] px-3 py-2 text-[11px] text-neutral-600">
          <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-700" />
          <span>
            Secured by HelcimPay.js (PCI-DSS). Zero raw card data ever touches CardCraft AI.
          </span>
        </div>

        {noticeMessage && (
          <div className="mt-3 rounded-lg border border-neutral-200 bg-[#fbfbfd] px-3 py-2 text-xs text-neutral-700">
            {noticeMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              detachHelcimSession();
              onClose();
            }}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleCheckout}
            className="rounded-lg bg-neutral-950 px-5 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
