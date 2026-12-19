/**
 * Unified persistence layer for CardCraft AI.
 *
 * Security & Storage Rules:
 * 1. BYOK API Keys are ALWAYS stored exclusively in browser `localStorage` and
 *    are NEVER transmitted to or stored in Cloud Firestore.
 * 2. Saved Recipient Profiles, Saved Cards, and the Credit Ledger automatically
 *    sync to Cloud Firestore under `/users/{uid}/**` when authenticated with
 *    Firebase, and fall back seamlessly to `localStorage` in Demo Mode.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { db, isFirebaseConfigured, storage } from './firebase';
import type {
  ByokKeyVault,
  CardDocument,
  CreditLedgerEntry,
  RecipientProfile,
  UserSession,
  WorkspaceSessionDraft,
} from '../types/card';

const KEYS_STORAGE_KEY = 'cardcraftai_byok_vault_v1';
const PROFILES_STORAGE_KEY = 'cardcraftai_profiles_v3';
const CARDS_STORAGE_KEY = 'cardcraftai_cards_v1';
const LEDGER_STORAGE_KEY = 'cardcraftai_ledger_v1';

/**
 * Empty starter recipient profiles so fresh accounts begin with a clean slate
 * instead of pre-populated demo family profiles.
 */
export const DEFAULT_DEMO_PROFILES: RecipientProfile[] = [];

/**
 * Factory helper that builds a fresh, blank RecipientProfile anchored to 'Mom'
 * so the 14 relationship placeholder carousels are immediately ready to browse.
 */
export function createBlankRecipientProfile(senderSignature = ''): RecipientProfile {
  return {
    id: `profile-${Date.now()}`,
    name: '',
    relationship: 'Mom',
    ageOrStage: '',
    interests: '',
    insideJokes: '',
    senderSignature,
    updatedAt: new Date().toISOString(),
  };
}

/** Reads the client-only BYOK API Key Vault from localStorage. */
export function loadByokVault(): ByokKeyVault {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE_KEY);
    if (!raw) {
      return {
        geminiNeonKey: '',
        nanoBanana3Key: '',
        gpt63Key: '',
        claudeKey: '',
        deepseekKey: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ByokKeyVault>;
    return {
      geminiNeonKey: parsed.geminiNeonKey ?? '',
      nanoBanana3Key: parsed.nanoBanana3Key ?? '',
      gpt63Key: parsed.gpt63Key ?? '',
      claudeKey: parsed.claudeKey ?? '',
      deepseekKey: parsed.deepseekKey ?? '',
    };
  } catch {
    return {
      geminiNeonKey: '',
      nanoBanana3Key: '',
      gpt63Key: '',
      claudeKey: '',
      deepseekKey: '',
    };
  }
}

/** Saves the BYOK API Key Vault strictly to localStorage (never Firestore). */
export function saveByokVault(vault: ByokKeyVault): void {
  localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(vault));
}

/** Helper to check if Firestore should be used for the active user session. */
function useCloudFirestore(session: UserSession): boolean {
  return Boolean(isFirebaseConfigured && db && !session.isDemoMode && session.uid);
}

/** Loads saved recipient profiles from Firestore or Demo localStorage. */
export async function loadRecipientProfiles(session: UserSession): Promise<RecipientProfile[]> {
  if (useCloudFirestore(session) && db) {
    try {
      const ref = collection(db, 'users', session.uid, 'profiles');
      const snap = await getDocs(query(ref, orderBy('updatedAt', 'desc')));
      return snap.docs.map((d) => d.data() as RecipientProfile);
    } catch (err) {
      console.warn('Firestore profile load failed; falling back to localStorage.', err);
    }
  }
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_PROFILES));
      return DEFAULT_DEMO_PROFILES;
    }
    return JSON.parse(raw) as RecipientProfile[];
  } catch {
    return DEFAULT_DEMO_PROFILES;
  }
}

/**
 * Recursively strips `undefined` fields before writing to Cloud Firestore.
 * Firestore rejects any document containing explicit `undefined` values.
 */
function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Persists a recipient profile to Firestore (+ Firebase Storage for reference photos) or localStorage. */
export async function saveRecipientProfile(
  session: UserSession,
  profile: RecipientProfile
): Promise<void> {
  if (useCloudFirestore(session) && db) {
    let uploadedPhotos = profile.referencePhotos;
    if (Array.isArray(profile.referencePhotos) && profile.referencePhotos.length > 0) {
      const resolved = await Promise.all(
        profile.referencePhotos.map((photo, idx) =>
          uploadArtworkIfDataUrl(session.uid, `profile-${profile.id}`, `ref-${idx}`, photo)
        )
      );
      uploadedPhotos = resolved.filter((u): u is string => Boolean(u));
    }
    const cloudProfile: RecipientProfile = stripUndefined({
      ...profile,
      referencePhotos: uploadedPhotos,
    });
    await setDoc(doc(db, 'users', session.uid, 'profiles', profile.id), cloudProfile, {
      merge: true,
    });
    return;
  }
  const existing = await loadRecipientProfiles(session);
  const filtered = existing.filter((p) => p.id !== profile.id);
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify([profile, ...filtered]));
  } catch {
    // Strip photos only if localStorage quota is full in offline Demo Mode
    const slim = { ...profile, referencePhotos: undefined };
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify([slim, ...filtered]));
  }
}

/** Loads all saved greeting cards for the user. */
export async function loadSavedCards(session: UserSession): Promise<CardDocument[]> {
  if (useCloudFirestore(session) && db) {
    try {
      const ref = collection(db, 'users', session.uid, 'cards');
      const snap = await getDocs(query(ref, orderBy('updatedAt', 'desc')));
      return snap.docs.map((d) => d.data() as CardDocument);
    } catch (err) {
      console.warn('Firestore card load failed; falling back to localStorage.', err);
    }
  }
  try {
    const raw = localStorage.getItem(CARDS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CardDocument[]) : [];
  } catch {
    return [];
  }
}

/**
 * Uploads a large `data:image/...` artwork string to Firebase Storage under
 * `users/{uid}/cards/{cardId}/{panelKey}` and returns its HTTPS download URL.
 * Keeping binary artwork in Storage avoids Firestore's 1 MB document size limit.
 */
async function uploadArtworkIfDataUrl(
  uid: string,
  cardId: string,
  panelKey: string,
  dataUrl?: string
): Promise<string | undefined> {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  // Small inline SVG accents (<150 KB) can safely live in Firestore directly
  if (dataUrl.startsWith('data:image/svg+xml') && dataUrl.length < 150_000) {
    return dataUrl;
  }
  if (!storage) return dataUrl;
  try {
    const fileRef = storageRef(storage, `users/${uid}/cards/${cardId}/${panelKey}`);
    await uploadString(fileRef, dataUrl, 'data_url');
    return await getDownloadURL(fileRef);
  } catch (err) {
    console.warn(`Firebase Storage upload failed for ${panelKey}:`, err);
    // Fallback: compress oversized raster image to a lightweight JPEG (<450 KB) so Firestore save still succeeds
    return await compressDataUrlForFirestore(dataUrl);
  }
}

/** Compresses a large base64 raster image to a print-usable JPEG under Firestore's 1 MB limit. */
async function compressDataUrlForFirestore(dataUrl: string): Promise<string | undefined> {
  if (typeof document === 'undefined' || dataUrl.length < 750_000) return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(undefined);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}

/** Saves or updates a card document in Firestore (+ Firebase Storage for artwork) or localStorage. */
export async function saveCardDocument(session: UserSession, card: CardDocument): Promise<void> {
  if (useCloudFirestore(session) && db) {
    // Offload heavy Nano Banana PNGs and optional style/scene reference images to Firebase Storage
    // so the Firestore document stays compact and well below the 1 MB document size limit.
    const [frontUrl, insideLeftUrl, insideRightUrl, backUrl, uploadedStyleRefs, uploadedSceneRefs] =
      await Promise.all([
        uploadArtworkIfDataUrl(session.uid, card.id, 'front', card.panels.front.artworkDataUrl),
        uploadArtworkIfDataUrl(session.uid, card.id, 'insideLeft', card.panels.insideLeft.artworkDataUrl),
        uploadArtworkIfDataUrl(session.uid, card.id, 'insideRight', card.panels.insideRight.artworkDataUrl),
        uploadArtworkIfDataUrl(session.uid, card.id, 'back', card.panels.back.artworkDataUrl),
        card.styleReferenceImages?.length
          ? Promise.all(
              card.styleReferenceImages.map((img, idx) =>
                uploadArtworkIfDataUrl(session.uid, card.id, `style-ref-${idx}`, img)
              )
            )
          : Promise.resolve(undefined),
        card.sceneReferenceImages?.length
          ? Promise.all(
              card.sceneReferenceImages.map((img, idx) =>
                uploadArtworkIfDataUrl(session.uid, card.id, `scene-ref-${idx}`, img)
              )
            )
          : Promise.resolve(undefined),
      ]);

    const cloudCard: CardDocument = stripUndefined({
      ...card,
      styleReferenceImages: uploadedStyleRefs?.filter((u): u is string => Boolean(u)),
      sceneReferenceImages: uploadedSceneRefs?.filter((u): u is string => Boolean(u)),
      panels: {
        front: { ...card.panels.front, artworkDataUrl: frontUrl },
        insideLeft: { ...card.panels.insideLeft, artworkDataUrl: insideLeftUrl },
        insideRight: { ...card.panels.insideRight, artworkDataUrl: insideRightUrl },
        back: { ...card.panels.back, artworkDataUrl: backUrl },
      },
    });

    await setDoc(doc(db, 'users', session.uid, 'cards', card.id), cloudCard, { merge: true });
    return;
  }
  const existing = await loadSavedCards(session);
  const nextList = [card, ...existing.filter((c) => c.id !== card.id)];

  // Progressively prune oldest local cards if base64 artwork exceeds the 5 MB localStorage cap
  while (nextList.length > 0) {
    try {
      localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(nextList));
      return;
    } catch {
      if (nextList.length === 1) {
        // Even a single card exceeded quota; store metadata without raw base64 artwork
        const slimCard: CardDocument = {
          ...card,
          panels: {
            ...card.panels,
            front: { ...card.panels.front, artworkDataUrl: undefined },
          },
        };
        try {
          localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify([slimCard]));
        } catch {
          // ignore if storage is completely unavailable
        }
        return;
      }
      nextList.pop();
    }
  }
}

/** Deletes a saved card document by ID. */
export async function deleteCardDocument(session: UserSession, cardId: string): Promise<void> {
  if (useCloudFirestore(session) && db) {
    await deleteDoc(doc(db, 'users', session.uid, 'cards', cardId));
    return;
  }
  const existing = await loadSavedCards(session);
  const filtered = existing.filter((c) => c.id !== cardId);
  localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(filtered));
}

/** Loads the user's credit ledger entries (for Tier B Managed Credits). */
export async function loadCreditLedger(session: UserSession): Promise<CreditLedgerEntry[]> {
  if (useCloudFirestore(session) && db) {
    try {
      const ref = collection(db, 'users', session.uid, 'creditLedger');
      const snap = await getDocs(query(ref, orderBy('timestamp', 'desc')));
      return snap.docs.map((d) => d.data() as CreditLedgerEntry);
    } catch (err) {
      console.warn('Firestore creditLedger load failed; falling back to localStorage.', err);
    }
  }
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CreditLedgerEntry[]) : [];
  } catch {
    return [];
  }
}

/** Appends a credit ledger entry (e.g. $5 CAD Helcim Managed Pack -> +300 cents pool). */
export async function appendCreditLedgerEntry(
  session: UserSession,
  entry: CreditLedgerEntry
): Promise<CreditLedgerEntry[]> {
  if (useCloudFirestore(session) && db) {
    await setDoc(doc(db, 'users', session.uid, 'creditLedger', entry.id), entry);
    return loadCreditLedger(session);
  }
  const existing = await loadCreditLedger(session);
  const updated = [entry, ...existing];
  localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

const WORKSPACE_DRAFT_KEY = 'cardcraftai_active_draft_v2';

/** Loads the user's synced wizard/brainstorm draft from Cloud Firestore (or localStorage). */
export async function loadWorkspaceDraft(
  session: UserSession
): Promise<Partial<WorkspaceSessionDraft> | null> {
  if (useCloudFirestore(session) && db) {
    try {
      const snap = await getDoc(doc(db, 'users', session.uid, 'workspace', 'activeDraft'));
      if (snap.exists()) {
        return snap.data() as Partial<WorkspaceSessionDraft>;
      }
    } catch (err) {
      console.warn('Firestore workspace draft load failed; falling back to localStorage.', err);
    }
  }
  try {
    const raw = localStorage.getItem(WORKSPACE_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<WorkspaceSessionDraft>) : null;
  } catch {
    return null;
  }
}

/** Persists the user's full wizard + Writers' Room brainstorm state to Firestore & localStorage. */
export async function saveWorkspaceDraft(
  session: UserSession,
  draft: WorkspaceSessionDraft
): Promise<void> {
  try {
    localStorage.setItem(WORKSPACE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota errors
  }
  if (useCloudFirestore(session) && db) {
    try {
      await setDoc(
        doc(db, 'users', session.uid, 'workspace', 'activeDraft'),
        stripUndefined(draft),
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore workspace draft save failed:', err);
    }
  }
}
