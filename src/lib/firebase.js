/**
 * Legacy Firebase compatibility stubs.
 * The active backend is Express with SQLite; no cloud provider is configured here.
 * This module provides clean compatibility stubs so legacy Firebase SDK packages are 100% eliminated.
 */

const env = (typeof import.meta !== 'undefined' && import.meta.env) 
  ? import.meta.env 
  : (typeof process !== 'undefined' && process.env ? process.env : {});

export const isProduction = Boolean(
  env.PROD || 
  env.NODE_ENV === 'production' || 
  env.MODE === 'production'
);

// The Express API is local to this application; no cloud vendor is asserted.
export const isExpressBackend = true;
export const isCloudProviderConfigured = false;

// Firebase is completely disabled
export const isFirebaseConfigured = false;
export const isProductionConfigMissing = false;
export const isDemoMode = false;

// Stubs for clean compatibility without importing any Firebase packages
export const app = null;
export const auth = null;
export const db = null;
export const storage = null;
export const functions = null;
export const googleProvider = null;

export const initializeApp = () => null;
export const getApps = () => [];
export const getAuth = () => null;
export const GoogleAuthProvider = class {};
export const signInWithPopup = async () => ({ user: { uid: 'user-sso' } });
export const signInWithEmailAndPassword = async () => ({ user: { uid: 'user-auth' } });
export const createUserWithEmailAndPassword = async () => ({ user: { uid: 'user-reg' } });
export const signOut = async () => {};
export const sendPasswordResetEmail = async () => {};
export const onAuthStateChanged = (authObj, callback) => {
  if (typeof callback === 'function') callback(null);
  return () => {};
};

export const getFirestore = () => null;
export const collection = () => ({});
export const doc = () => ({});
export const getDoc = async () => ({ exists: () => false, data: () => ({}) });
export const setDoc = async () => {};
export const addDoc = async () => ({ id: 'doc-' + Date.now() });
export const updateDoc = async () => {};
export const deleteDoc = async () => {};
export const getDocs = async () => ({ empty: true, docs: [], forEach: () => {} });
export const query = (...args) => ({});
export const where = () => ({});
export const orderBy = () => ({});
export const limit = () => ({});
export const serverTimestamp = () => new Date().toISOString();
export const onSnapshot = () => () => {};

export const getStorage = () => null;
export const ref = () => ({});
export const uploadBytes = async () => {};

export const getFunctions = () => null;
export const httpsCallable = () => async () => ({ data: {} });


