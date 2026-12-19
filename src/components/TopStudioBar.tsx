/**
 * Top Studio Bar for CardCraft AI.
 *
 * Provides minimalist navigation between the 3 primary workspace views
 * (Wizard, Studio Canvas, Print & Export), Google Sign-In / Demo Mode toggle,
 * monetization Tier Badge, Saved Library drawer trigger, and BYOK Key Vault.
 */
import { FolderOpen, KeyRound, LogIn, LogOut, Printer, SlidersHorizontal, Sparkles } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import type { UserSession, UserTier } from '../types/card';

export type WorkspaceView = 'wizard' | 'studio' | 'print';

interface TopStudioBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  session: UserSession;
  tier: UserTier;
  creditBalanceCents: number;
  savedCardsCount: number;
  hasActiveCard: boolean;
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
        {/* Brand Wordmark */}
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
