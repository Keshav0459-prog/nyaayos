/**
 * User-scoped UI preference cache.
 * Persists non-sensitive workspace preferences (last active screen, language EN/HI,
 * selected tenancy ID, and remembered login email) in localStorage keyed by uid
 * so each authenticated user's workspace state survives page reloads without
 * storing sensitive business records or credentials.
 */

const PREF_PREFIX = 'nyaayos_user_prefs_';
const LAST_EMAIL_KEY = 'nyaayos_remembered_email';

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

export const userPreferencesCache = {
  get(uid) {
    if (!uid) return {};
    const store = getStorage();
    if (!store) return {};
    try {
      const raw = store.getItem(`${PREF_PREFIX}${uid}`);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  },

  set(uid, patch) {
    if (!uid || !patch || typeof patch !== 'object') return;
    const store = getStorage();
    if (!store) return;
    try {
      const current = this.get(uid);
      const next = { ...current, ...patch, updatedAt: Date.now() };
      store.setItem(`${PREF_PREFIX}${uid}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  },

  clearLastScreen(uid) {
    if (!uid) return;
    this.set(uid, { lastScreen: null });
  },

  getRememberedEmail() {
    const store = getStorage();
    if (!store) return '';
    try {
      return store.getItem(LAST_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  },

  setRememberedEmail(email) {
    const store = getStorage();
    if (!store) return;
    try {
      if (email) store.setItem(LAST_EMAIL_KEY, String(email).trim());
      else store.removeItem(LAST_EMAIL_KEY);
    } catch {
      // Ignore
    }
  }
};
