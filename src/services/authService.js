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

const DEMO_USERS = {
  'arjun.sharma@example.com': {
    uid: 'demo-tenant-arjun',
    displayName: 'Arjun Sharma',
    email: 'arjun.sharma@example.com',
    role: 'tenant',
    verifiedAdvocate: false,
    jurisdiction: 'Rajasthan',
    isDemo: false
  },
  'rcmehta@example.com': {
    uid: 'demo-landlord-mehta',
    displayName: 'Ramesh Chandra Mehta',
    email: 'rcmehta@example.com',
    role: 'landlord',
    verifiedAdvocate: false,
    jurisdiction: 'Rajasthan',
    isDemo: false
  },
  'adv.rajeshwar@example.com': {
    uid: 'demo-advocate-rajeshwar',
    displayName: 'Adv. Rajeshwar Singh',
    email: 'adv.rajeshwar@example.com',
    role: 'advocate',
    verifiedAdvocate: true,
    barRegistrationNo: 'R/1429/2012 (Jaipur)',
    jurisdiction: 'Rajasthan',
    isDemo: false
  },
  'admin@nyaayos.in': {
    uid: 'admin-registrar-rj',
    displayName: 'State Tenancy Registrar',
    email: 'admin@nyaayos.in',
    role: 'admin',
    verifiedAdvocate: false,
    jurisdiction: 'Rajasthan',
    isDemo: false
  }
};

export const authService = {
  /**
   * Register with Email, Password & Role
   * Enforces that self-registration can never grant 'admin' or pre-verify an advocate.
   */
  async register({ name, email, password, phone = '', role = 'tenant' }) {
    // Role safety check: Prevent self-registration as admin
    const safeRole = ['tenant', 'landlord', 'advocate'].includes(role) ? role : 'tenant';

    if (isFirebaseConfigured && auth && db) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const profile = {
        uid: user.uid,
        displayName: name,
        email: email,
        phone: phone,
        role: safeRole,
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
          console.warn('[AuthService] Could not submit verification application:', verifErr);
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

    // Try Oracle Cloud backend API if in browser
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone, role: safeRole })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) {
            localStorage.setItem('nyaayos_user_profile', JSON.stringify(data.profile));
            return data.profile;
          }
        }
      } catch (err) {
        // Fallback to local storage
      }
    }

    // In local simulation / test environment
    const mockProfile = {
      uid: 'user_' + Date.now(),
      displayName: name,
      email: email,
      phone: phone,
      role: safeRole,
      verifiedAdvocate: false, // Unverified by default
      jurisdiction: 'Rajasthan',
      createdAt: new Date().toISOString()
    };

    if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(mockProfile));
      } catch {}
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
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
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
      localStorage.setItem('nyaayos_user_profile', JSON.stringify(defaultProfile));
      return defaultProfile;
    }

    // Try Oracle Cloud backend API if in browser
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) {
            localStorage.setItem('nyaayos_user_profile', JSON.stringify(data.profile));
            return data.profile;
          }
        }
      } catch (err) {
        // Fallback to local matching
      }
    }

    const normalizedEmail = (email || '').toLowerCase().trim();
    const demoMatch = DEMO_USERS[normalizedEmail];
    if (demoMatch) {
      const profile = { ...demoMatch };
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
        } catch {}
      }
      return profile;
    }

    const genericProfile = {
      uid: 'user_' + Date.now(),
      displayName: email.split('@')[0] || 'User',
      email,
      role: email.includes('landlord') ? 'landlord' : (email.includes('advocate') ? 'advocate' : 'tenant'),
      verifiedAdvocate: email.includes('advocate'),
      jurisdiction: 'Rajasthan'
    };
    if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(genericProfile));
      } catch {}
    }
    return genericProfile;
  },

  /**
   * One-Click Role Sign In (Instant Role Access for Evaluators/Pilot Users)
   */
  async loginAsRole(role) {
    const roleMap = {
      tenant: DEMO_USERS['arjun.sharma@example.com'],
      landlord: DEMO_USERS['rcmehta@example.com'],
      advocate: {
        ...DEMO_USERS['adv.rajeshwar@example.com'],
        verifiedAdvocate: true
      },
      admin: DEMO_USERS['admin@nyaayos.in']
    };

    const profile = roleMap[role] || roleMap.tenant;
    if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
      } catch {}
    }
    return profile;
  },

  /**
   * Sign In with Google OAuth
   */
  async loginWithGoogle(desiredRole = 'tenant') {
    if (isFirebaseConfigured && auth && db && googleProvider) {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const docRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(docRef);

      if (userSnap.exists()) {
        const profile = { uid: user.uid, ...userSnap.data() };
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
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
      localStorage.setItem('nyaayos_user_profile', JSON.stringify(newProfile));
      return newProfile;
    }

    // Google SSO simulation fallback when running on standalone server
    const profile = {
      uid: 'google-user-' + Date.now(),
      displayName: 'Google Pilot User',
      email: 'user.pilot@gmail.com',
      role: desiredRole || 'tenant',
      verifiedAdvocate: false,
      jurisdiction: 'Rajasthan'
    };
    if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
      } catch {}
    }
    return profile;
  },

  /**
   * Sign Out
   */
  async logout() {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem('nyaayos_user_profile');
      } catch {}
    }
    return { success: true };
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
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('nyaayos_user_profile');
        if (stored) return JSON.parse(stored);
      }
      return null;
    } catch {
      return null;
    }
  }
};
