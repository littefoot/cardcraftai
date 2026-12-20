/**
 * Firebase SDK initialization for CardCraft AI (project: cardcraftai).
 *
 * Gracefully checks whether `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID`
 * are present in the environment. When keys are not yet pasted into `.env.local`,
 * `isFirebaseConfigured` is `false` so the studio immediately runs in local Demo
 * Mode without throwing initialization errors.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

// Read Vite public environment variables (empty strings if .env.local is not created yet)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'cardcraftai.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'cardcraftai',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'cardcraftai.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '144349712187',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

/** True only when a real Firebase Web SDK API key and App ID have been configured. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey.trim() && firebaseConfig.appId.trim()
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;

// Lazily bootstrap Firebase only when valid credentials exist
if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  googleProvider = new GoogleAuthProvider();
}

export { app, auth, db, storage };

/**
 * Launches Firebase Google Sign-In popup when configured.
 * Throws a clear instructional message if Firebase Web SDK keys are missing.
 */
export async function signInWithGooglePopup(): Promise<User> {
  if (!auth || !googleProvider) {
    throw new Error(
      'Firebase Web SDK keys are not yet configured in .env.local. Continue in Demo Mode or paste VITE_FIREBASE_* keys.'
    );
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

/** Signs out the current Firebase Auth user if signed in. */
export async function signOutFirebase(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}

/** Subscribes to Firebase Auth state changes; returns a no-op unsubscriber in Demo Mode. */
export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  if (!auth) {
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

/** Returns the current signed-in user's Firebase Auth ID token for server-side Managed Credits calls. */
export async function getFirebaseIdToken(): Promise<string | null> {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}
