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
  getDocs,
  orderBy,
  query,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type {
  ByokKeyVault,
  CardDocument,
  CreditLedgerEntry,
  RecipientProfile,
  UserSession,
} from '../types/card';

const KEYS_STORAGE_KEY = 'cardcraftai_byok_vault_v1';
const PROFILES_STORAGE_KEY = 'cardcraftai_profiles_v2';
const CARDS_STORAGE_KEY = 'cardcraftai_cards_v1';
const LEDGER_STORAGE_KEY = 'cardcraftai_ledger_v1';

/** Default starter recipient profiles so Demo Mode feels immediately alive. */
export const DEFAULT_DEMO_PROFILES: RecipientProfile[] = [
  {
    id: 'demo-mom',
    name: 'Mom',
    relationship: 'Mom',
    ageOrStage: 'retired gardener & meat eating vegetarian',
    interests:
      'Experimental cooking that doesnt always work out, terrible netflix slop drama, spoiling the wild animals in the backyard (cardinal, nuthatch, squirrels, inevitably the rat at night via leftovers)',
    insideJokes:
      'Always says "I don\'t want anything" and then hangs the uber ramen packaging as an art deco on the wall',
    senderSignature: 'Love, Jared',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'demo-dad',
    name: 'Dad',
    relationship: 'Dad',
    ageOrStage: '65, thermostat guardian',
    interests: 'grilling in winter, WWII documentaries, Home Depot runs',
    insideJokes: 'Can hear someone touch the thermostat from two floors away',
    senderSignature: 'Your favorite kid',
    updatedAt: new Date().toISOString(),
  },
];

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

/** Persists a recipient profile to Firestore or localStorage. */
export async function saveRecipientProfile(
  session: UserSession,
  profile: RecipientProfile
): Promise<void> {
  if (useCloudFirestore(session) && db) {
    await setDoc(doc(db, 'users', session.uid, 'profiles', profile.id), profile, { merge: true });
    return;
  }
  const existing = await loadRecipientProfiles(session);
  const filtered = existing.filter((p) => p.id !== profile.id);
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify([profile, ...filtered]));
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

/** Saves or updates a card document in Firestore or localStorage (quota-safe auto-pruning). */
export async function saveCardDocument(session: UserSession, card: CardDocument): Promise<void> {
  if (useCloudFirestore(session) && db) {
    await setDoc(doc(db, 'users', session.uid, 'cards', card.id), card, { merge: true });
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
