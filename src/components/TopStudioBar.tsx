/**
 * Top Studio Bar for CardCraft AI.
 *
 * Provides minimalist navigation between the 3 primary workspace views
 * (Wizard, Studio Canvas, Print & Export), Google Sign-In / Demo Mode toggle,
 * monetization Tier Badge, Saved Library drawer trigger, and BYOK Key Vault.
 */
import { ChevronDown, FolderOpen, KeyRound, LogIn, LogOut, Printer, SlidersHorizontal, Sparkles } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import type { RecipientProfile, UserSession, UserTier } from '../types/card';

export type WorkspaceView = 'wizard' | 'studio' | 'print';

interface TopStudioBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  session: UserSession;
  tier: UserTier;
  creditBalanceCents: number;
  savedCardsCount: number;
  hasActiveCard: boolean;
  savedProfiles: RecipientProfile[];
  activeRecipient: RecipientProfile;
  onSelectRecipient: (profile: RecipientProfile) => void;
  onCreateNewRecipient: () => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onOpenVault: () => void;
  onOpenBilling: () => void;
  onOpenLibrary: () => void;
}

export function TopStudioBar({
  activeView,
  onChangeView,
  session,
  tier,
  creditBalanceCents,
  savedCardsCount,
  hasActiveCard,
  savedProfiles,
  activeRecipient,
  onSelectRecipient,
  onCreateNewRecipient,
  onGoogleSignIn,
  onSignOut,
  onOpenVault,
  onOpenBilling,
  onOpenLibrary,
}: TopStudioBarProps) {
  // Format Tier badge copy based on current account state (never expose internal API cost cap)
  const tierLabel =
    tier === 'managed-credits'
      ? `Managed Credits (${Math.max(1, Math.round(creditBalanceCents / 20))} cards left)`
      : tier === 'byok-unbranded'
      ? 'BYOK Unbranded'
      : 'BYOK Free';

  const navItems: { id: WorkspaceView; label: string; icon: typeof Sparkles; disabled?: boolean }[] = [
    { id: 'wizard', label: 'Create', icon: Sparkles },
    { id: 'studio', label: 'Studio Canvas', icon: SlidersHorizontal, disabled: !hasActiveCard },
    { id: 'print', label: 'Print & Export', icon: Printer, disabled: !hasActiveCard },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Wordmark + Quick Recipient Switcher Dropdown */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeView('wizard')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            {/* Slightly opened folded greeting card mark with monochrome line heart */}
            <svg
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="h-9 w-9 shrink-0 text-neutral-950"
            >
              {/* Back panel peeking out on the right */}
              <path
                d="M6.5 5.5H25.5V25.5H21.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Front cover angled slightly ajar from the left spine */}
              <path
                d="M6.5 5.5L21.5 7.5V27.5L6.5 25.5V5.5Z"
                fill="#ffffff"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Minimal monochrome line heart centered on the front cover */}
              <path
                d="M14 20.1C14 20.1 10.2 17.6 10.2 15.1C10.2 13.8 11.2 12.9 12.3 12.9C13.1 12.9 13.7 13.4 14 14C14.3 13.4 14.9 12.9 15.7 12.9C16.8 12.9 17.8 13.8 17.8 15.1C17.8 17.6 14 20.1 14 20.1Z"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-neutral-950">
                <span>CardCraft AI</span>
                {/* Subtle Canadian Maple Leaf badge */}
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-label="Made in Canada"
                  role="img"
                  className="h-3.5 w-3.5 shrink-0 text-red-600"
                >
                  <title>Made in Canada</title>
                  <path d="M12 1.5l-1.95 4.25-2.15-.95.85 4.55-3.4-2.1-.6 1.75L2 9.45l1.95 2.9-.9 1.65 3.85.95-.55 2.15 4.9-.55-.1 5.95h1.7l-.1-5.95 4.9.55-.55-2.15 3.85-.95-.9-1.65L22 9.45l-2.75-.45-.6-1.75-3.4 2.1.85-4.55-2.15.95L12 1.5z" />
                </svg>
              </div>
              <div className="text-[11px] text-neutral-500">8.5" × 11" Print Studio</div>
            </div>
          </button>

          {/* Multi-Recipient Dropdown */}
          <div className="relative border-l border-neutral-200 pl-3">
            <select
              aria-label="Switch recipient"
              value={
                savedProfiles.some((p) => p.id === activeRecipient.id)
                  ? activeRecipient.id
                  : '__current__'
              }
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  onCreateNewRecipient();
                  return;
                }
                const picked = savedProfiles.find((p) => p.id === e.target.value);
                if (picked) onSelectRecipient(picked);
              }}
              className="appearance-none rounded-lg border border-neutral-200 bg-[#fbfbfd] py-1.5 pl-2.5 pr-7 text-xs font-medium text-neutral-800 hover:border-neutral-400 focus:border-neutral-950 focus:bg-white focus:outline-none"
            >
              {!savedProfiles.some((p) => p.id === activeRecipient.id) && (
                <option value="__current__">
                  {activeRecipient.name || 'New Recipient'} · {activeRecipient.relationship}
                </option>
              )}
              {savedProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || p.relationship} · {p.relationship}
                </option>
              ))}
              <option value="__new__">+ New Recipient</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
          </div>
        </div>

        {/* Center View Switcher (Selected uses crisp neutral-950 border, never solid black) */}
        <nav aria-label="Workspace navigation" className="flex items-center gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onChangeView(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                    : item.disabled
                    ? 'cursor-not-allowed border border-transparent text-neutral-300'
                    : 'border border-neutral-200 bg-white font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Saved Cards, Tier Badge, Key Vault, Auth/Demo Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950"
            title="Open saved greeting cards"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Library</span>
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">
              {savedCardsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBilling}
            className="rounded-lg border border-neutral-200 bg-[#fbfbfd] px-2.5 py-1.5 text-xs font-medium text-neutral-800 hover:border-neutral-400"
            title={
              tier === 'managed-credits'
                ? 'Unbranded printing included — click to top up Managed Credits ($5 CAD)'
                : 'Remove Back-Cover Branding ($2 CAD) or Buy Managed Credits ($5 CAD)'
            }
          >
            {tierLabel}
          </button>

          <button
            type="button"
            onClick={onOpenVault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400 hover:text-neutral-950"
            title="BYOK API Key Vault (stored in browser localStorage only)"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Key Vault</span>
          </button>

          {session.isDemoMode ? (
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 hover:border-neutral-950"
              title={
                isFirebaseConfigured
                  ? 'Sign in with Google to sync profiles & cards to Firestore'
                  : 'Running in local Demo Mode (paste VITE_FIREBASE_* keys to enable Google Sign-In)'
              }
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{isFirebaseConfigured ? 'Google Sign-In' : 'Demo Mode'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400"
              title={`Signed in as ${session.email}`}
            >
              <span className="max-w-[100px] truncate">{session.displayName}</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
