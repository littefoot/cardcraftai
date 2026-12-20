/**
 * Root Application Orchestrator for CardCraft AI.
 *
 * Connects the Top Studio Bar, 4-Step Creation Wizard, Live 4-Panel Studio
 * Canvas, 8.5" x 11" Print & Fold Engine, BYOK Key Vault, Saved Library Drawer,
 * and HelcimPay.js Checkout Modal into a cohesive, light-themed studio.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiAccessGateModal } from './components/AiAccessGateModal';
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
import {
  fetchManagedCreditBalance,
  runArtDirectorAgent,
  runIllustratorAgent,
  simulateAdminManagedPurchase,
} from './lib/orchestrator';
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
  occasion: Occasion | '';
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
  // Authoritative server-side Managed Credits balance synced from Turso via protoss.ca
  const [serverBalanceCents, setServerBalanceCents] = useState<number | null>(null);

  // Active wizard selections (restored from local draft first; blank starter profile on fresh accounts)
  const [recipient, setRecipient] = useState<RecipientProfile>(
    () => initialDraft.recipient || createBlankRecipientProfile()
  );
  // Intentionally empty on fresh cards so the user must explicitly choose an Occasion on Step 2
  const [occasion, setOccasion] = useState<Occasion | ''>(initialDraft.occasion || '');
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

  // Auto-scroll to the top of #card-wizard whenever the user moves between wizard steps
  // so tall steps (like Step 1) never leave the top of Step 2 ("1. Choose Card Occasion") off-screen.
  const prevWizardStepRef = useRef<number>(wizardStep);
  useEffect(() => {
    if (activeView === 'wizard' && prevWizardStepRef.current !== wizardStep) {
      prevWizardStepRef.current = wizardStep;
      const anchor = document.getElementById('card-wizard');
      if (anchor) {
        anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [wizardStep, activeView]);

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
  const [billingAutoLaunchPlan, setBillingAutoLaunchPlan] = useState<HelcimPlanId | undefined>(undefined);
  const [showLibrary, setShowLibrary] = useState(false);
  // Tight Google Sign-In Auth Gate state + queued action to execute immediately after sign-in
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    ((activeSession: UserSession) => void | Promise<void>) | null
  >(null);
  // AI Access Gate state (single-key provider OR $5 CAD pack) + queued generation callback
  const [showAiAccessGate, setShowAiAccessGate] = useState(false);
  const [pendingAiAction, setPendingAiAction] = useState<
    ((activeVault: ByokKeyVault, activeRoute?: ModelRouteId) => void | Promise<void>) | null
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
        setServerBalanceCents(null);
        // Never leave a signed-out visitor stranded on Steps 2-4
        setWizardStep(1);
      }
    });
  }, []);

  // Load saved profiles, cards, credit ledger, and cloud workspace draft whenever session changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [profiles, cards, entries, cloudDraft, serverBal] = await Promise.all([
        loadRecipientProfiles(session),
        loadSavedCards(session),
        loadCreditLedger(session),
        loadWorkspaceDraft(session),
        session.isDemoMode ? Promise.resolve(null) : fetchManagedCreditBalance(),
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
      setServerBalanceCents(serverBal);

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

  // Authoritative server-side Turso credit balance wins over local ledger when available
  const ledgerBalanceCents = useMemo(
    () => Math.max(0, ledger.reduce((sum, entry) => sum + entry.deltaCents, 0)),
    [ledger]
  );
  const creditBalanceCents =
    serverBalanceCents !== null ? Math.max(0, serverBalanceCents) : ledgerBalanceCents;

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

    const resolvedOccasion: Occasion = occasion || 'Birthday';
    const newCard: CardDocument = {
      id: `card-${Date.now()}`,
      title: `${recipient.name || recipient.relationship} — ${resolvedOccasion}`,
      createdAt: now,
      updatedAt: now,
      recipient,
      occasion: resolvedOccasion,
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

  /** Applies verified Helcim purchase ($2 CAD Unbrand or $5 CAD Credits with $2.00 API cap). */
  const handleCompleteHelcimPurchase = async (planId: HelcimPlanId, transactionId?: string) => {
    if (planId === 'managed-5cad') {
      const updatedLedger = await appendCreditLedgerEntry(session, {
        id: `tx-${Date.now()}`,
        timestamp: new Date().toISOString(),
        description: 'Helcim Managed Credits Pack ($5.00 CAD + Unbranded)',
        deltaCents: 200,
        planId,
        referenceId: transactionId,
      });
      setLedger(updatedLedger);
      // Sync authoritative balance from server after Helcim verify granted 200¢
      const refreshedBal = await fetchManagedCreditBalance();
      if (refreshedBal !== null) {
        setServerBalanceCents(refreshedBal);
      } else {
        setServerBalanceCents((prev) => (prev ?? 0) + 200);
      }
      showToast('Managed Credits Pack unlocked — unbranded printing enabled.');
      // If user clicked Generate Concepts before purchasing, resume automatically
      if (pendingAiAction) {
        const queued = pendingAiAction;
        setPendingAiAction(null);
        await queued(vault);
      }
    } else {
      showToast('Back-cover branding removed for this card ($2.00 CAD).');
    }

    if (activeCard) {
      const updatedCard = { ...activeCard, unbranded: true, updatedAt: new Date().toISOString() };
      setActiveCard(updatedCard);
      await handleSaveCard(updatedCard);
    }
  };

  // Determine whether the user currently has a live single-key all-in-one AI provider or Managed Credits
  const hasActiveApiKey =
    Boolean(vault.geminiNeonKey.trim()) || Boolean(vault.gpt63Key.trim());
  const hasActiveAiAccess = hasActiveApiKey || creditBalanceCents > 0;

  /** Opens the AI Access Gate modal (single-key provider OR $5 CAD pack) and queues the generation callback. */
  const handleRequireAiAccess = (
    onUnlocked: (activeVault: ByokKeyVault, activeRoute?: ModelRouteId) => void | Promise<void>
  ) => {
    setPendingAiAction(() => onUnlocked);
    setShowAiAccessGate(true);
  };

  /** Executes Stage 3 (Art Director) -> Stage 4 (Illustrator) using a verified vault & route. */
  const executeIllustrateSelectedStyle = async (
    activeVault: ByokKeyVault,
    overrideRoute?: ModelRouteId
  ) => {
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
        occasion: (occasion || 'Birthday') as Occasion,
        vibe,
        modelRoute: overrideRoute || modelRoute,
        layoutPresetId,
        artStyle,
        customArtStyle,
        styleReferenceImages,
        sceneReferenceImages,
        onBalanceSync: (bal: number) => setServerBalanceCents(bal),
        vault: activeVault,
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

  /** Gates Stage 3 -> Stage 4 behind Google Sign-In + a real API key or $5 CAD Managed Credits. */
  const handleIllustrateSelectedStyle = () => {
    requireGoogleAuth(() => {
      if (!hasActiveAiAccess) {
        handleRequireAiAccess((updatedVault, updatedRoute) =>
          executeIllustrateSelectedStyle(updatedVault, updatedRoute)
        );
        return;
      }
      void executeIllustrateSelectedStyle(vault);
    });
  };

  /** Resets the wizard & active card cleanly and jumps straight to Occasion & Vibe for the selected recipient. */
  const handleStartNewCard = () => {
    requireGoogleAuth(() => {
      setActiveCard(null);
      setOccasion('');
      setBrainstormConcepts([]);
      setSelectedConceptId('');
      setIllustrateError('');
      setActiveView('wizard');
      if (recipient.name.trim()) {
        setWizardStep(2);
        showToast(`Started a new card for ${recipient.name.trim()} — choose an occasion.`);
      } else {
        setWizardStep(1);
        showToast('Started a fresh card — choose a recipient first.');
      }
    });
  };

  /** Saves a single-key all-in-one provider key (Gemini or OpenAI) from the AI Access Gate and resumes generation. */
  const handleSaveGateKey = (provider: 'gemini-neon' | 'gpt-6-3', key: string) => {
    const trimmed = key.trim();
    const updatedVault: ByokKeyVault =
      provider === 'gpt-6-3'
        ? { ...vault, gpt63Key: trimmed }
        : { ...vault, geminiNeonKey: trimmed };
    saveByokVault(updatedVault);
    setVault(updatedVault);
    setModelRoute(provider);
    setShowAiAccessGate(false);
    showToast(
      `${provider === 'gpt-6-3' ? 'OpenAI' : 'Gemini'} API key saved locally — generating now.`
    );
    if (pendingAiAction) {
      const queued = pendingAiAction;
      setPendingAiAction(null);
      void queued(updatedVault, provider);
    }
  };

  /** Creates a blank recipient profile and jumps to Step 1 from the top-bar dropdown. */
  const handleCreateNewRecipient = () => {
    setRecipient(createBlankRecipientProfile(recipient.senderSignature || ''));
    setOccasion('');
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
        onOpenBilling={() =>
          requireGoogleAuth(() => {
            // Managed Credits users already have Unbranded included -> top up $5 CAD directly (no $2 downsell)
            setBillingAutoLaunchPlan(userTier === 'managed-credits' ? 'managed-5cad' : undefined);
            setShowBilling(true);
          })
        }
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

          <main id="card-wizard" className="no-print mx-auto max-w-4xl scroll-mt-16 px-4 py-10 sm:px-6">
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
                      } else if (st.num >= 3 && !occasion) {
                        requireGoogleAuth(() => {
                          setWizardStep(2);
                          showToast('Choose a card occasion first.');
                        });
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
              onChangeOccasion={setOccasion}
              onChangeVibe={setVibe}
              onBack={() => setWizardStep(1)}
              onNext={() => setWizardStep(3)}
            />
          )}

          {wizardStep === 3 && (
            <WizardStepPipeline
              pipelineInput={{
                recipient,
                occasion: (occasion || 'Birthday') as Occasion,
                vibe,
                modelRoute,
                layoutPresetId,
                artStyle,
                customArtStyle,
                styleReferenceImages,
                sceneReferenceImages,
                onBalanceSync: (bal) => setServerBalanceCents(bal),
                vault,
              }}
              initialConcepts={brainstormConcepts}
              initialSelectedId={selectedConceptId}
              isSignedIn={!session.isDemoMode}
              onRequireSignIn={(cb) => requireGoogleAuth(() => cb())}
              hasAiAccess={hasActiveAiAccess}
              onRequireAiAccess={handleRequireAiAccess}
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
          onOpenBilling={() =>
            requireGoogleAuth(() => {
              // Clicking "Remove Branding ($2 CAD)" on Back Cover launches $2 BYOK downsell directly
              setBillingAutoLaunchPlan('unbrand-2cad');
              setShowBilling(true);
            })
          }
          onGoToPrint={() => setActiveView('print')}
        />
      )}

      {/* View 3: 8.5" x 11" Print & Fold Imposition Engine */}
      {activeView === 'print' && activeCard && (
        <PrintSheetStudio card={activeCard} onUpdateCard={setActiveCard} />
      )}

      {/* Modals & Drawers */}
      {showAiAccessGate && (
        <AiAccessGateModal
          activeRoute={modelRoute}
          vault={vault}
          isAdminTester={[
            'jaredabt@gmail.com',
            'jaredabtprovider@gmail.com',
            'qwertessimal@gmail.com',
            'jbt.makaveli@gmail.com',
          ].includes((session.email || '').toLowerCase())}
          onSaveKeyAndContinue={handleSaveGateKey}
          onChooseManagedCredits={() => {
            setShowAiAccessGate(false);
            setBillingAutoLaunchPlan('managed-5cad');
            setShowBilling(true);
          }}
          onSimulatePurchase={async (deltaCents) => {
            const res = await simulateAdminManagedPurchase(deltaCents);
            if (!res.ok) {
              showToast(`Admin simulate failed: ${res.error || 'unknown error'}`);
              return;
            }
            if (typeof res.balanceCents === 'number') {
              setServerBalanceCents(res.balanceCents);
            }
            setShowAiAccessGate(false);
            showToast(`Simulated purchase granted (${deltaCents}¢ live in Turso) — generating now.`);
            if (pendingAiAction) {
              const queued = pendingAiAction;
              setPendingAiAction(null);
              await queued(vault);
            }
          }}
          onClose={() => {
            setShowAiAccessGate(false);
            setPendingAiAction(null);
          }}
        />
      )}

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
          activeRoute={modelRoute}
          onSave={(updated, nextRoute) => {
            requireGoogleAuth(() => {
              saveByokVault(updated);
              setVault(updated);
              setModelRoute(nextRoute);
              showToast(
                `Saved locally — active provider: ${
                  nextRoute === 'gpt-6-3' ? 'OpenAI (ChatGPT)' : 'Google Gemini'
                }.`
              );
            });
          }}
          onClose={() => setShowVault(false)}
        />
      )}

      {showBilling && (
        <HelcimCheckoutModal
          session={session}
          activeCardId={activeCard?.id}
          autoLaunchPlan={billingAutoLaunchPlan}
          onCompletePurchase={handleCompleteHelcimPurchase}
          onClose={() => {
            setShowBilling(false);
            setBillingAutoLaunchPlan(undefined);
          }}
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
