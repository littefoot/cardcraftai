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
  // Format Tier badge copy based on current account state
  const tierLabel =
    tier === 'managed-credits'
      ? `Managed Credits ($${(creditBalanceCents / 100).toFixed(2)} CAD)`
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
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-950 bg-white text-xs font-bold tracking-tight text-neutral-950">
              CC
            </span>
            <div>
              <div className="text-sm font-semibold tracking-tight text-neutral-950">
                CardCraft AI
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
            title="Upgrade to Unbranded ($2 CAD) or Managed Credits ($5 CAD)"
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
