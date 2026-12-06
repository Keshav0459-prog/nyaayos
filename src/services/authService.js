import { transientStorage } from '../lib/transientStorage.js';
import { 
  auth, 
  db, 
  googleProvider, 
  isFirebaseConfigured, 
  isProduction,
  isDemoMode,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  signOut, 
  sendPasswordResetEmail, 
  doc, 
  setDoc, 
  getDoc, 
  serverTimestamp 
} from '../lib/firebase.js';
import { auditService } from './auditService.js';

export const authService = {
  /**
   * Registration creates a tenant account. Agent access requires a separate review.
   */
  async register({ name, email, password, phone = '', role = 'tenant', consentAccepted = false }) {
    // Role safety check: Prevent self-registration as admin
    const safeRole = 'tenant';
    const agentStatus = ['landlord', 'agent'].includes(role) ? 'pending' : 'none';
    const advocateStatus = role === 'advocate' ? 'pending' : undefined;

    if (isFirebaseConfigured && auth && db) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const profile = {
        uid: user.uid,
        displayName: name,
        email: email,
        phone: phone,
        role: safeRole,
        agentStatus,
        ...(advocateStatus ? { advocateStatus } : {}),
        verifiedAdvocate: false, // Strict requirement: self-registration NEVER grants verified advocate status
        jurisdiction: 'Rajasthan',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', user.uid), {
        ...profile,
        serverTimestamp: serverTimestamp()
      });

      // If advocate, automatically register a pending verification dossier
      if (safeRole === 'advocate') {
        try {
          await setDoc(doc(db, 'advocateVerifications', user.uid), {
            advocateId: user.uid,
            name,
            email,
            status: 'pending',
            createdAt: new Date().toISOString(),
            serverTimestamp: serverTimestamp()
          });
        } catch (verifErr) {
          console.warn('A background operation failed.');
        }
      }

      await auditService.logEvent({
        action: 'USER_REGISTERED',
        actorUid: user.uid,
        actorRole: safeRole,
        targetId: user.uid,
        details: { name, email, role: safeRole, jurisdiction: 'Rajasthan' }
      });

      return profile;
    }

    // Use the first-party Express API when running in a browser.
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, role, consentAccepted })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Registration is unavailable. Start the API and check your details.');
      if (!data.profile) throw new Error('Registration response was incomplete.');
      transientStorage.setItem('nyaayos_user_profile', JSON.stringify(data.profile));
      return data.profile;
    }

    // In local simulation / test environment
    const mockProfile = {
      uid: 'user_' + Date.now(),
      displayName: name,
      email: email,
      phone: phone,
      role: safeRole,
      agentStatus,
      ...(advocateStatus ? { advocateStatus } : {}),
      verifiedAdvocate: false, // Unverified by default
      jurisdiction: 'Rajasthan',
      createdAt: new Date().toISOString()
    };

    if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
      try {
        transientStorage.setItem('nyaayos_user_profile', JSON.stringify(mockProfile));
      } catch { /* Best-effort demo operation; the caller handles the failure. */ }
    }

    await auditService.logEvent({
      action: 'USER_REGISTERED',
      actorUid: mockProfile.uid,
      actorRole: safeRole,
      targetId: mockProfile.uid,
      details: { name, email, role: safeRole }
    });

    return mockProfile;
  },

  /**
   * Sign In with Email & Password
   */
  async login(email, password) {
    if (isFirebaseConfigured && auth && db) {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Authoritative profile retrieval from Firestore
      const docRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(docRef);

      if (userSnap.exists()) {
        const profile = { uid: user.uid, ...userSnap.data() };
        transientStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
        return profile;
      }

      const defaultProfile = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0],
        role: 'tenant',
        verifiedAdvocate: false,
        jurisdiction: 'Rajasthan',
        createdAt: new Date().toISOString()
      };
      await setDoc(docRef, { ...defaultProfile, serverTimestamp: serverTimestamp() });
      transientStorage.setItem('nyaayos_user_profile', JSON.stringify(defaultProfile));
      return defaultProfile;
    }

    // Use the first-party Express API when running in a browser.
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to authenticate. Start the API and check your credentials.');
      if (!data.profile) throw new Error('Authentication response was incomplete.');
      transientStorage.setItem('nyaayos_user_profile', JSON.stringify(data.profile));
      return data.profile;
    }

    throw new Error('Authentication API is unavailable in this environment.');
  },

  /**
   * Sign in with Google OAuth only when a real provider is configured.
   */
  async loginWithGoogle(desiredRole = 'tenant', customPayload = null) {
    if (isFirebaseConfigured && auth && db && googleProvider) {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const docRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(docRef);

      if (userSnap.exists()) {
        const profile = { uid: user.uid, ...userSnap.data() };
        transientStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
        return profile;
      }

      const safeRole = ['tenant', 'landlord', 'advocate'].includes(desiredRole) ? desiredRole : 'tenant';
      const newProfile = {
        uid: user.uid,
        displayName: user.displayName || 'NyaayOS User',
        email: user.email,
        phone: user.phoneNumber || '',
        role: safeRole,
        verifiedAdvocate: false,
        jurisdiction: 'Rajasthan',
        createdAt: new Date().toISOString()
      };

      await setDoc(docRef, { ...newProfile, serverTimestamp: serverTimestamp() });
      transientStorage.setItem('nyaayos_user_profile', JSON.stringify(newProfile));
      return newProfile;
    }

    throw new Error('Google sign-in is unavailable until verified OAuth is configured.');
  },

  /**
   * Sign Out
   */
  async logout() {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
      try {
        if (typeof window !== 'undefined') await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        transientStorage.removeItem('nyaayos_user_profile');
      } catch { /* Best-effort demo operation; the caller handles the failure. */ }
    }
    return { success: true };
  },

  async getSessionProfile() {
    if (isFirebaseConfigured && auth && db) return this.getCachedProfile();
    if (typeof window === 'undefined') return null;
    try {
      const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!response.ok) return null;
      const result = await response.json();
      if (!result.profile) return null;
      transientStorage.setItem('nyaayos_user_profile', JSON.stringify(result.profile));
      return result.profile;
    } catch {
      return null;
    }
  },

  /**
   * Request Password Reset
   */
  async resetPassword(email) {
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, email);
      return true;
    }
    return true;
  },

  /**
   * Retrieve cached user profile
   */
  getCachedProfile() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem('nyaayos_user_profile');
        if (stored) return JSON.parse(stored);
      }
      return null;
    } catch {
      return null;
    }
  }
};



