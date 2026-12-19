/**
 * Tight Google Sign-In Auth Gate Modal for CardCraft AI.
 *
 * Visitors can freely browse the Hero Showcase, flip open all 5 folded sample
 * cards, and explore Step 1's Recipient form without friction. The moment they
 * attempt a state-persisting or AI-powered action (saving an API key, saving a
 * recipient profile, advancing past Step 1, or starting a new card), this
 * light-themed modal prompts for Google Sign-In and immediately resumes their
 * exact intended action once authentication succeeds.
 */
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AuthGateModalProps {
  /** Executes Firebase Google Sign-In and resumes the queued user action. */
  onSignInWithGoogle: () => Promise<void>;
  /** Dismisses the modal and clears any queued action without side effects. */
  onClose: () => void;
}

export function AuthGateModal({ onSignInWithGoogle, onClose }: AuthGateModalProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Allow keyboard users to dismiss the modal cleanly via Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !signingIn) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, signingIn]);

  /** Triggers Google popup auth and surfaces friendly inline errors if cancelled/blocked. */
  const handleContinue = async () => {
    setSigningIn(true);
    setErrorMsg('');
    try {
      await onSignInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Google Sign-In could not complete. Please try again.';
      setErrorMsg(message);
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gate-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!signingIn) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal close control */}
        <button
          type="button"
          onClick={onClose}
          disabled={signingIn}
          aria-label="Close sign-in dialog"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition-colors hover:border-neutral-950 hover:text-neutral-950 disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="auth-gate-title"
          className="pr-8 text-xl font-semibold tracking-tight text-neutral-950"
        >
          Sign in to continue
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
          Sign in with Google to save your recipient profiles, store your card
          illustrations securely, and unlock the AI Writers&apos; Room.
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Single high-contrast primary CTA */}
        <button
          type="button"
          onClick={handleContinue}
          disabled={signingIn}
          className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-60"
        >
          {/* Crisp inline monochrome-friendly Google mark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
          >
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
            />
            <path
              fill="#34A853"
              d="M3.3 7.3l3.2 2.3C7.4 7.7 9.5 6 12 6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 8.2 2.2 4.9 4.3 3.3 7.3z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.8c2.6 0 4.9-.9 6.5-2.4l-3-2.5c-.8.6-1.9 1-3.5 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.5 8.8 5.5z"
            />
            <path
              fill="#4285F4"
              d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2 2.9l3 2.5c1.8-1.6 2.9-4.1 2.9-7.7z"
            />
          </svg>
          <span>{signingIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        <p className="mt-3 text-center text-[11px] text-neutral-500">
          Your BYOK API keys remain strictly local in your browser.
        </p>
      </div>
    </div>
  );
}
