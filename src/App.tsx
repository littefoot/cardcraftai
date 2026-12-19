/**
 * Root Application Orchestrator for CardCraft AI.
 *
 * Connects the Top Studio Bar, 4-Step Creation Wizard, Live 4-Panel Studio
 * Canvas, 8.5" x 11" Print & Fold Engine, BYOK Key Vault, Saved Library Drawer,
 * and HelcimPay.js Checkout Modal into a cohesive, light-themed studio.
 */
import { useEffect, useMemo, useState } from 'react';
import { AuthGateModal } from './components/AuthGateModal';
import { HelcimCheckoutModal } from './components/HelcimCheckoutModal';
import { HeroShowcase } from './components/HeroShowcase';
import { HowItWorksSection } from './components/HowItWorksSection';
import { KeyVaultModal } from './components/KeyVaultModal';
import { PrintSheetStudio } from './components/PrintSheetStudio';
import { SavedLibraryDrawer } from './components/SavedLibraryDrawer';
import { StudioCanvas } from './components/StudioCanvas';
import { TopStudioBar, type WorkspaceView } from './components/TopStudioBar';
import { WizardStepOccasion } from './components/WizardStepOccasion';
import { WizardStepPipeline } from './components/WizardStepPipeline';
import { WizardStepRecipient } from './components/WizardStepRecipient';
import { WizardStepStyle } from './components/WizardStepStyle';
import { LAYOUT_PRESETS } from './data/presets';
import {
  isFirebaseConfigured,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeAuthState,
} from './lib/firebase';
import { runArtDirectorAgent, runIllustratorAgent } from './lib/orchestrator';
import {
  appendCreditLedgerEntry,
  createBlankRecipientProfile,
  DEFAULT_DEMO_PROFILES,
  deleteCardDocument,
  loadByokVault,
  loadCreditLedger,
  loadRecipientProfiles,
  loadSavedCards,
  loadWorkspaceDraft,
  saveByokVault,
  saveCardDocument,
  saveRecipientProfile,
  saveWorkspaceDraft,
} from './lib/storage';
import type {
  ArtStyleId,
  ByokKeyVault,
  CardDocument,
  CreditLedgerEntry,
  HelcimPlanId,
  JokeConcept,
  ModelRouteId,
  Occasion,
  RecipientProfile,
  StartingMode,
  StoryboardPlan,
  UserSession,
  UserTier,
  Vibe,
} from './types/card';

const DEMO_SESSION: UserSession = {
  uid: 'demo-local-user',
  displayName: 'Demo Studio',
  email: 'demo@cardcraftai.local',
  isDemoMode: true,
};

const WIZARD_STEPS = [
  { num: 1, label: 'Recipient' },
  { num: 2, label: 'Occasion & Vibe' },
  { num: 3, label: 'Brainstorm Jokes' },
  { num: 4, label: 'Style & Illustrate' },
] as const;

const DRAFT_STORAGE_KEY = 'cardcraftai_active_draft_v2';

interface WizardDraft {
  recipient: RecipientProfile;
  occasion: Occasion;
  vibe: Vibe;
  modelRoute: ModelRouteId;
  startingMode: StartingMode;
  layoutPresetId: string;
  artStyle: ArtStyleId;
  customArtStyle?: string;
  styleReferenceImages?: string[];
  sceneReferenceImages?: string[];
  wizardStep: 1 | 2 | 3 | 4;
}

/** Reads the user's in-progress form draft from localStorage so mobile reloads never lose input. */
function loadWizardDraft(): Partial<WizardDraft> {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<WizardDraft>) : {};
  } catch {
    return {};
  }
}

export function App() {
  const initialDraft = useMemo(() => loadWizardDraft(), []);
  const [session, setSession] = useState<UserSession>(DEMO_SESSION);
  const [activeView, setActiveView] = useState<WorkspaceView>('wizard');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(initialDraft.wizardStep || 1);
  const [notice, setNotice] = useState<string>('');

  // Persistent user collections & local-only BYOK vault
  const [vault, setVault] = useState<ByokKeyVault>(() => loadByokVault());
  const [savedProfiles, setSavedProfiles] = useState<RecipientProfile[]>(DEFAULT_DEMO_PROFILES);
  const [savedCards, setSavedCards] = useState<CardDocument[]>([]);
  const [ledger, setLedger] = useState<CreditLedgerEntry[]>([]);

  // Active wizard selections (restored from local draft first; blank starter profile on fresh accounts)
  const [recipient, setRecipient] = useState<RecipientProfile>(
    () => initialDraft.recipient || createBlankRecipientProfile()
  );
  const [occasion, setOccasion] = useState<Occasion>(initialDraft.occasion || 'Birthday');
  const [vibe, setVibe] = useState<Vibe>(initialDraft.vibe || 'Funny');
  const [modelRoute, setModelRoute] = useState<ModelRouteId>(
    initialDraft.modelRoute || 'gemini-neon'
  );
  const [startingMode, setStartingMode] = useState<StartingMode>(
    initialDraft.startingMode || 'template'
  );
  const [layoutPresetId, setLayoutPresetId] = useState<string>(
    initialDraft.layoutPresetId || 'tpl-new-yorker'
  );
  const [artStyle, setArtStyle] = useState<ArtStyleId>(
    initialDraft.artStyle || 'editorial-watercolor'
  );
  const [customArtStyle, setCustomArtStyle] = useState<string>(
    initialDraft.customArtStyle || ''
  );
  const [styleReferenceImages, setStyleReferenceImages] = useState<string[]>(
    initialDraft.styleReferenceImages || []
  );
  const [sceneReferenceImages, setSceneReferenceImages] = useState<string[]>(
    initialDraft.sceneReferenceImages || []
  );

  // Active card currently open in Studio Canvas / Print Engine
  const [activeCard, setActiveCard] = useState<CardDocument | null>(null);

  // Selected joke concepts persisted across refreshes and synced to Cloud Firestore
  const [brainstormConcepts, setBrainstormConcepts] = useState<JokeConcept[]>(
    () => (initialDraft as { brainstormConcepts?: JokeConcept[] }).brainstormConcepts || []
  );
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    () => (initialDraft as { selectedConceptId?: string }).selectedConceptId || ''
  );
  const [illustrating, setIllustrating] = useState(false);
  const [illustrateError, setIllustrateError] = useState('');

  // Auto-save active form + brainstorm draft to localStorage and Cloud Firestore (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      void saveWorkspaceDraft(session, {
        recipient,
        occasion,
        vibe,
        modelRoute,
        startingMode,
        layoutPresetId,
        artStyle,
        customArtStyle,
        styleReferenceImages,
        sceneReferenceImages,
        wizardStep,
        brainstormConcepts,
        selectedConceptId,
        activeCardId: activeCard?.id,
        updatedAt: new Date().toISOString(),
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [
    session,
    recipient,
    occasion,
    vibe,
    modelRoute,
    startingMode,
    layoutPresetId,
    artStyle,
    customArtStyle,
    styleReferenceImages,
    sceneReferenceImages,
    wizardStep,
    brainstormConcepts,
    selectedConceptId,
    activeCard?.id,
  ]);

  // Modals & Drawers
  const [showVault, setShowVault] = useState(false);
  const [showBilling, setShowBilling] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  // Tight Google Sign-In Auth Gate state + queued action to execute immediately after sign-in
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    ((activeSession: UserSession) => void | Promise<void>) | null
  >(null);

  // Subscribe to Firebase Auth when configured
  useEffect(() => {
    return subscribeAuthState((fbUser) => {
      if (fbUser) {
        setSession({
          uid: fbUser.uid,
          displayName: fbUser.displayName || 'Creator',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || undefined,
          isDemoMode: false,
        });
      } else {
        setSession(DEMO_SESSION);
      }
    });
  }, []);

  // Load saved profiles, cards, credit ledger, and cloud workspace draft whenever session changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [profiles, cards, entries, cloudDraft] = await Promise.all([
        loadRecipientProfiles(session),
        loadSavedCards(session),
        loadCreditLedger(session),
        loadWorkspaceDraft(session),
      ]);
      if (cancelled) return;
      if (profiles.length > 0) {
        setSavedProfiles(profiles);
        if (!cloudDraft?.recipient && !initialDraft.recipient) {
          setRecipient(profiles[0]);
        }
      }
      setSavedCards(cards);
      setLedger(entries);

      // Restore full cloud workspace (jokes, layout, art style, active card) when signed in
      if (!session.isDemoMode && cloudDraft) {
        if (cloudDraft.recipient) setRecipient(cloudDraft.recipient);
        if (cloudDraft.occasion) setOccasion(cloudDraft.occasion);
        if (cloudDraft.vibe) setVibe(cloudDraft.vibe);
        if (cloudDraft.modelRoute) setModelRoute(cloudDraft.modelRoute);
        if (cloudDraft.startingMode) setStartingMode(cloudDraft.startingMode);
        if (cloudDraft.layoutPresetId) setLayoutPresetId(cloudDraft.layoutPresetId);
        if (cloudDraft.artStyle) setArtStyle(cloudDraft.artStyle);
        if (typeof cloudDraft.customArtStyle === 'string') setCustomArtStyle(cloudDraft.customArtStyle);
        if (Array.isArray(cloudDraft.styleReferenceImages)) {
          setStyleReferenceImages(cloudDraft.styleReferenceImages);
        }
        if (Array.isArray(cloudDraft.sceneReferenceImages)) {
          setSceneReferenceImages(cloudDraft.sceneReferenceImages);
        }
        if (Array.isArray(cloudDraft.brainstormConcepts) && cloudDraft.brainstormConcepts.length > 0) {
          setBrainstormConcepts(cloudDraft.brainstormConcepts);
        }
        if (cloudDraft.selectedConceptId) setSelectedConceptId(cloudDraft.selectedConceptId);
        if (cloudDraft.activeCardId) {
          const found = cards.find((c) => c.id === cloudDraft.activeCardId);
          if (found) setActiveCard(found);
        } else if (cards.length > 0 && !activeCard) {
          setActiveCard(cards[0]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  const creditBalanceCents = useMemo(
    () => ledger.reduce((sum, entry) => sum + entry.deltaCents, 0),
    [ledger]
  );

  const userTier: UserTier = useMemo(() => {
    if (creditBalanceCents > 0) return 'managed-credits';
    if (activeCard?.unbranded) return 'byok-unbranded';
    return 'byok-free';
  }, [creditBalanceCents, activeCard?.unbranded]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGooglePopup();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Running in local Demo Mode.');
    }
  };

  /**
   * Tight Google Sign-In Auth Gate helper.
   *
   * Whenever Firebase Auth is configured and the visitor is still in unauthenticated
   * Demo Mode, intercepts the action, opens `AuthGateModal`, and stores the callback
   * in `pendingAction` so it runs automatically the instant Google Sign-In completes.
   */
  const requireGoogleAuth = (
    action: (activeSession: UserSession) => void | Promise<void>
  ) => {
    if (isFirebaseConfigured && session.isDemoMode) {
      setPendingAction(() => action);
      setShowAuthGate(true);
      return;
    }
    void action(session);
  };

  /** Completes Google Sign-In from `AuthGateModal`, closes it, and runs the queued action. */
  const handleAuthGateSignIn = async () => {
    const fbUser = await signInWithGooglePopup();
    const signedInSession: UserSession = {
      uid: fbUser.uid,
      displayName: fbUser.displayName || 'Creator',
      email: fbUser.email || '',
      photoURL: fbUser.photoURL || undefined,
      isDemoMode: false,
    };
    setSession(signedInSession);
    setShowAuthGate(false);

    const queued = pendingAction;
    setPendingAction(null);
    if (queued) {
      await queued(signedInSession);
    }
  };

  const handleSaveProfile = async (profile: RecipientProfile) => {
    requireGoogleAuth(async (activeSession) => {
      await saveRecipientProfile(activeSession, profile);
      const updated = await loadRecipientProfiles(activeSession);
      setSavedProfiles(updated);
      showToast('Recipient profile saved.');
    });
  };

  const handleSaveCard = async (card: CardDocument) => {
    await saveCardDocument(session, card);
    const updated = await loadSavedCards(session);
    setSavedCards(updated);
    const persisted = updated.find((c) => c.id === card.id);
    if (persisted) setActiveCard(persisted);
    showToast('Card saved to Library.');
  };

  /** Opens a saved card into Studio Canvas and restores its wizard/brainstorm context. */
  const handleOpenSavedCard = (card: CardDocument) => {
    setActiveCard(card);
    setRecipient(card.recipient);
    setOccasion(card.occasion);
    setVibe(card.vibe);
    setModelRoute(card.modelRoute);
    setStartingMode(card.startingMode);
    setLayoutPresetId(card.layoutPresetId);
    setArtStyle(card.artStyle);
    setCustomArtStyle(card.customArtStyle || '');
    setStyleReferenceImages(card.styleReferenceImages || []);
    setSceneReferenceImages(card.sceneReferenceImages || []);
    if (card.brainstormConcepts && card.brainstormConcepts.length > 0) {
      setBrainstormConcepts(card.brainstormConcepts);
      setSelectedConceptId(card.selectedConceptId || card.brainstormConcepts[0].id);
    }
    setActiveView('studio');
  };

  const handleDeleteCard = async (cardId: string) => {
    await deleteCardDocument(session, cardId);
    const updated = await loadSavedCards(session);
    setSavedCards(updated);
    if (activeCard?.id === cardId) setActiveCard(null);
  };

  /** Assembles a complete 4-panel CardDocument from Pipeline Stages 2-4 and opens Studio. */
  const handleCompletePipeline = async ({
    concept,
    storyboard,
    frontArtworkUrl,
    insideAccentUrl,
  }: {
    concept: JokeConcept;
    storyboard: StoryboardPlan;
    frontArtworkUrl: string;
    insideAccentUrl: string;
  }) => {
    const preset = LAYOUT_PRESETS.find((p) => p.id === layoutPresetId) || LAYOUT_PRESETS[0];
    const now = new Date().toISOString();

    const newCard: CardDocument = {
      id: `card-${Date.now()}`,
      title: `${recipient.name || recipient.relationship} — ${occasion}`,
      createdAt: now,
      updatedAt: now,
      recipient,
      occasion,
      vibe,
      modelRoute,
      startingMode,
      layoutPresetId,
      artStyle,
      customArtStyle: artStyle === 'custom-other' ? customArtStyle : undefined,
      styleReferenceImages: styleReferenceImages.length > 0 ? styleReferenceImages : undefined,
      sceneReferenceImages: sceneReferenceImages.length > 0 ? sceneReferenceImages : undefined,
      foldFormat: 'quarter-fold',
      duplexFlipEdge: 'short-edge',
      unbranded: creditBalanceCents > 0,
      brainstormConcepts,
      selectedConceptId: concept.id,
      panels: {
        front: {
          id: 'front',
          label: 'Front Cover',
          headline: concept.frontHeadline,
          body: concept.frontSubtext,
          footer: '',
          artworkDataUrl: frontArtworkUrl,
          backgroundColor: storyboard.palette[0] || preset.bgTint,
          style: {
            fontFamily: preset.defaultFont,
            headlineSize: 22,
            bodySize: 13,
            textColor: '#0a0a0a',
            align: 'center',
            verticalPosition: preset.safeTextZone,
          },
        },
        insideLeft: {
          id: 'insideLeft',
          label: 'Inside Left',
          headline: '',
          body: concept.insideLeftNote,
          footer: '',
          artworkDataUrl: insideAccentUrl,
          backgroundColor: '#ffffff',
          style: {
            fontFamily: preset.defaultFont,
            headlineSize: 18,
            bodySize: 13,
            textColor: '#525252',
            align: 'center',
            verticalPosition: 'center',
          },
        },
        insideRight: {
          id: 'insideRight',
          label: 'Inside Right',
          headline: concept.insideRightPayoff,
          body: '',
          footer: recipient.senderSignature || '',
          backgroundColor: '#ffffff',
          style: {
            fontFamily: preset.defaultFont,
            headlineSize: 18,
            bodySize: 14,
            textColor: '#0a0a0a',
            align: 'center',
            verticalPosition: 'center',
          },
        },
        back: {
          id: 'back',
          label: 'Back Cover',
          headline: '',
          body: '',
          footer: '',
          backgroundColor: '#ffffff',
          style: {
            fontFamily: 'grotesk',
            headlineSize: 14,
            bodySize: 11,
            textColor: '#525252',
            align: 'center',
            verticalPosition: 'bottom',
          },
        },
      },
    };

    // Always transition to Studio Canvas immediately (never let localStorage quota block navigation)
    setActiveCard(newCard);
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await handleSaveCard(newCard);
    } catch (err) {
      console.warn('Card auto-save failed:', err);
      showToast(`Cloud save error: ${err instanceof Error ? err.message : 'retry Save Changes'}`);
    }
  };

  /** Applies verified Helcim purchase ($2 CAD Unbrand or $5 CAD Credits). */
  const handleCompleteHelcimPurchase = async (planId: HelcimPlanId, transactionId?: string) => {
    if (planId === 'managed-5cad') {
      const updatedLedger = await appendCreditLedgerEntry(session, {
        id: `tx-${Date.now()}`,
        timestamp: new Date().toISOString(),
        description: 'Helcim Tier B Pack ($5.00 CAD -> $3.00 CAD Compute Pool + Unbranded)',
        deltaCents: 300,
        planId,
        referenceId: transactionId,
      });
      setLedger(updatedLedger);
      showToast('Added $3.00 CAD Managed Credits + Unbranded printing unlocked.');
    } else {
      showToast('Back-cover branding removed for this card ($2.00 CAD).');
    }

    if (activeCard) {
      const updatedCard = { ...activeCard, unbranded: true, updatedAt: new Date().toISOString() };
      setActiveCard(updatedCard);
      await handleSaveCard(updatedCard);
    }
  };

  /** Runs Stage 3 (Art Director) -> Stage 4 (Nano Banana Illustrator) using chosen layout & style. */
  const handleIllustrateSelectedStyle = async () => {
    const selectedConcept = brainstormConcepts.find((c) => c.id === selectedConceptId);
    if (!selectedConcept) {
      setIllustrateError('Pick or generate a joke concept in Step 3 first.');
      return;
    }
    setIllustrating(true);
    setIllustrateError('');
    try {
      const pipelineInput = {
        recipient,
        occasion,
        vibe,
        modelRoute,
        layoutPresetId,
        artStyle,
        customArtStyle,
        styleReferenceImages,
        sceneReferenceImages,
        vault,
      };
      const directorRes = await runArtDirectorAgent(pipelineInput, selectedConcept);
      const artRes = await runIllustratorAgent(pipelineInput, directorRes.storyboard);
      if (artRes.errorNote) {
        setIllustrateError(artRes.errorNote);
      }
      await handleCompletePipeline({
        concept: selectedConcept,
        storyboard: directorRes.storyboard,
        frontArtworkUrl: artRes.frontArtworkUrl,
        insideAccentUrl: artRes.insideAccentUrl,
      });
    } finally {
      setIllustrating(false);
    }
  };

  /** Resets the wizard & active card cleanly and jumps straight to Occasion & Vibe for the selected recipient. */
  const handleStartNewCard = () => {
    requireGoogleAuth(() => {
      setActiveCard(null);
      setBrainstormConcepts([]);
      setSelectedConceptId('');
      setIllustrateError('');
      setActiveView('wizard');
      if (recipient.name.trim()) {
        setWizardStep(2);
        showToast(`Started a new card for ${recipient.name.trim()} — choose Occasion & Vibe.`);
      } else {
        setWizardStep(1);
        showToast('Started a fresh card — choose a recipient first.');
      }
    });
  };

  /** Saves or updates the Gemini API key directly from Step 1's inline Quick Start bar. */
  const handleSaveInlineGeminiKey = (key: string) => {
    requireGoogleAuth(() => {
      const trimmed = key.trim();
      const updatedVault: ByokKeyVault = { ...vault, geminiNeonKey: trimmed };
      saveByokVault(updatedVault);
      setVault(updatedVault);
      showToast(
        trimmed
          ? 'Gemini API key saved locally in browser storage.'
          : 'Gemini API key cleared from local browser storage.'
      );
    });
  };

  /** Creates a blank recipient profile and jumps to Step 1 from the top-bar dropdown. */
  const handleCreateNewRecipient = () => {
    setRecipient(createBlankRecipientProfile(recipient.senderSignature || ''));
    setBrainstormConcepts([]);
    setSelectedConceptId('');
    setWizardStep(1);
    setActiveView('wizard');
  };

  return (
    <div className="print-app-shell min-h-screen bg-[#fbfbfd] text-neutral-950">
      <TopStudioBar
        activeView={activeView}
        onChangeView={setActiveView}
        session={session}
        tier={userTier}
        creditBalanceCents={creditBalanceCents}
        savedCardsCount={savedCards.length}
        hasActiveCard={Boolean(activeCard)}
        savedProfiles={savedProfiles}
        activeRecipient={recipient}
        onSelectRecipient={(picked) => {
          setRecipient(picked);
          setActiveView('wizard');
        }}
        onCreateNewRecipient={handleCreateNewRecipient}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={signOutFirebase}
        onOpenVault={() => requireGoogleAuth(() => setShowVault(true))}
        onOpenBilling={() => setShowBilling(true)}
        onOpenLibrary={() => setShowLibrary(true)}
      />

      {notice && (
        <div className="no-print border-b border-neutral-200 bg-white px-4 py-2 text-center text-xs font-medium text-neutral-800">
          {notice}
        </div>
      )}

      {/* View 1: Hero Showcase + How It Works Print Previews + 4-Step Guided Creation Wizard */}
      {activeView === 'wizard' && (
        <>
          <HeroShowcase />
          <HowItWorksSection />

          <main id="card-wizard" className="mx-auto max-w-4xl scroll-mt-16 px-4 py-10 sm:px-6">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl leading-[1.18] font-[450] tracking-tight text-neutral-950 sm:text-3xl">
                  Start your card.
                </h2>
                <p className="mt-1.5 text-sm text-neutral-600">
                  Interview, multi-agent joke room, live typography, and exact 8.5&quot; &times; 11&quot; home printing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartNewCard}
                className="shrink-0 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
              >
                + New Card
              </button>
            </div>

            {/* Stepper Bar (Step 1 is open to explore; Steps 2-4 require Google Sign-In when Firebase is configured) */}
            <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WIZARD_STEPS.map((st) => {
                const isSelected = wizardStep === st.num;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => {
                      if (st.num === 1) {
                        setWizardStep(1);
                      } else {
                        requireGoogleAuth(() => setWizardStep(st.num));
                      }
                    }}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                        : 'border border-neutral-200 bg-white font-medium text-neutral-500 hover:border-neutral-400 hover:text-neutral-900'
                    }`}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-[10px]">
                      {st.num}
                    </span>
                    <span className="truncate">{st.label}</span>
                  </button>
                );
              })}
            </div>

            {wizardStep === 1 && (
              <WizardStepRecipient
                recipient={recipient}
                savedProfiles={savedProfiles}
                savedCards={savedCards}
                geminiKey={vault.geminiNeonKey}
                onSaveGeminiKey={handleSaveInlineGeminiKey}
                onChange={setRecipient}
                onSaveProfile={handleSaveProfile}
                onOpenSavedCard={handleOpenSavedCard}
                onStartNewCard={handleStartNewCard}
                onNext={() => requireGoogleAuth(() => setWizardStep(2))}
              />
            )}

          {wizardStep === 2 && (
            <WizardStepOccasion
              occasion={occasion}
              vibe={vibe}
              modelRoute={modelRoute}
              onChangeOccasion={setOccasion}
              onChangeVibe={setVibe}
              onChangeModelRoute={setModelRoute}
              onBack={() => setWizardStep(1)}
              onNext={() => setWizardStep(3)}
            />
          )}

          {wizardStep === 3 && (
            <WizardStepPipeline
              pipelineInput={{
                recipient,
                occasion,
                vibe,
                modelRoute,
                layoutPresetId,
                artStyle,
                customArtStyle,
                styleReferenceImages,
                sceneReferenceImages,
                vault,
              }}
              initialConcepts={brainstormConcepts}
              initialSelectedId={selectedConceptId}
              onSyncConcepts={(list, id) => {
                setBrainstormConcepts(list);
                setSelectedConceptId(id);
              }}
              onBack={() => setWizardStep(2)}
              onNextToStyle={(chosen) => {
                setSelectedConceptId(chosen.id);
                setWizardStep(4);
              }}
            />
          )}

          {wizardStep === 4 && (
            <WizardStepStyle
              startingMode={startingMode}
              layoutPresetId={layoutPresetId}
              artStyle={artStyle}
              customArtStyle={customArtStyle}
              styleReferenceImages={styleReferenceImages}
              sceneReferenceImages={sceneReferenceImages}
              selectedConcept={
                brainstormConcepts.find((c) => c.id === selectedConceptId) || null
              }
              illustrating={illustrating}
              errorNotice={illustrateError}
              onChangeMode={(mode, firstPresetId) => {
                setStartingMode(mode);
                setLayoutPresetId(firstPresetId);
              }}
              onChangePreset={setLayoutPresetId}
              onChangeArtStyle={setArtStyle}
              onChangeCustomArtStyle={setCustomArtStyle}
              onChangeStyleRefImages={setStyleReferenceImages}
              onChangeSceneRefImages={setSceneReferenceImages}
              onBack={() => setWizardStep(3)}
              onIllustrate={handleIllustrateSelectedStyle}
            />
          )}
          </main>
        </>
      )}

      {/* View 2: Live Editable 4-Panel Studio Canvas */}
      {activeView === 'studio' && activeCard && (
        <StudioCanvas
          card={activeCard}
          isPersistedInLibrary={savedCards.some((c) => c.id === activeCard.id)}
          onUpdateCard={setActiveCard}
          onSaveCard={handleSaveCard}
          onOpenBilling={() => setShowBilling(true)}
          onGoToPrint={() => setActiveView('print')}
        />
      )}

      {/* View 3: 8.5" x 11" Print & Fold Imposition Engine */}
      {activeView === 'print' && activeCard && (
        <PrintSheetStudio card={activeCard} onUpdateCard={setActiveCard} />
      )}

      {/* Modals & Drawers */}
      {showAuthGate && (
        <AuthGateModal
          onSignInWithGoogle={handleAuthGateSignIn}
          onClose={() => {
            setShowAuthGate(false);
            setPendingAction(null);
          }}
        />
      )}

      {showVault && (
        <KeyVaultModal
          vault={vault}
          onSave={(updated) => {
            requireGoogleAuth(() => {
              saveByokVault(updated);
              setVault(updated);
              showToast('BYOK API keys saved locally in browser storage.');
            });
          }}
          onClose={() => setShowVault(false)}
        />
      )}

      {showBilling && (
        <HelcimCheckoutModal
          session={session}
          activeCardId={activeCard?.id}
          onCompletePurchase={handleCompleteHelcimPurchase}
          onClose={() => setShowBilling(false)}
        />
      )}

      {showLibrary && (
        <SavedLibraryDrawer
          cards={savedCards}
          activeCardId={activeCard?.id}
          onSelectCard={handleOpenSavedCard}
          onDeleteCard={handleDeleteCard}
          onClose={() => setShowLibrary(false)}
        />
      )}
    </div>
  );
}

export default App;
