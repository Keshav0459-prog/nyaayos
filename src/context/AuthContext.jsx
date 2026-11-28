import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  auth, 
  db, 
  isFirebaseConfigured, 
  isDemoMode,
  onAuthStateChanged, 
  doc, 
  getDoc 
} from '../lib/firebase.js';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Default currentUser is null: Never start with synthetic authenticated users
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe = () => {};

    if (isFirebaseConfigured && auth && db) {
      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        setLoading(true);
        if (fbUser) {
          try {
            // Fetch authoritative profile from Firestore
            const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
            if (userSnap.exists()) {
              const data = userSnap.data();
              const profile = {
                uid: fbUser.uid,
                email: fbUser.email,
                displayName: data.displayName || fbUser.displayName || 'NyaayOS User',
                role: data.role || 'tenant',
                verifiedAdvocate: Boolean(data.verifiedAdvocate),
                jurisdiction: data.jurisdiction || 'Rajasthan',
                createdAt: data.createdAt
              };
              setCurrentUser(profile);
              setUserRole(profile.role);
              localStorage.setItem('nyaayos_user_profile', JSON.stringify(profile));
            } else {
              // Minimal profile if document doesn't exist yet
              const basic = {
                uid: fbUser.uid,
                email: fbUser.email,
                displayName: fbUser.displayName || 'NyaayOS User',
                role: 'tenant',
                verifiedAdvocate: false,
                jurisdiction: 'Rajasthan'
              };
              setCurrentUser(basic);
              setUserRole('tenant');
            }
          } catch (err) {
            console.error('[AuthContext] Error retrieving authoritative profile:', err);
            // Do not fabricate an elevated session on error
            setCurrentUser(null);
            setUserRole(null);
          }
        } else {
          // Firebase reports signed out: clear all user state
          setCurrentUser(null);
          setUserRole(null);
          localStorage.removeItem('nyaayos_user_profile');
        }
        setLoading(false);
      });
    } else if (isDemoMode) {
      // In development demo mode only, check if a session was previously initiated
      const cached = authService.getCachedProfile();
      if (cached) {
        setCurrentUser(cached);
        setUserRole(cached.role || 'tenant');
      }
      setLoading(false);
    } else {
      // Unconfigured production or non-demo
      setCurrentUser(null);
      setUserRole(null);
      setLoading(false);
    }

    return () => unsubscribe();
  }, []);

  const signIn = async (email, password) => {
    setLoading(true);
    try {
      const profile = await authService.login(email, password);
      setCurrentUser(profile);
      setUserRole(profile.role);
      return profile;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (registrationData) => {
    setLoading(true);
    try {
      const profile = await authService.register(registrationData);
      setCurrentUser(profile);
      setUserRole(profile.role);
      return profile;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (role = 'tenant') => {
    setLoading(true);
    try {
      const profile = await authService.loginWithGoogle(role);
      setCurrentUser(profile);
      setUserRole(profile.role);
      return profile;
    } finally {
      setLoading(false);
    }
  };

  const signOutUser = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setCurrentUser(null);
      setUserRole(null);
    } finally {
      setLoading(false);
    }
  };

  const signInAsRole = async (role) => {
    setLoading(true);
    try {
      const profile = await authService.loginAsRole(role);
      setCurrentUser(profile);
      setUserRole(profile.role);
      return profile;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Development-only demo mode role switcher.
   * Completely disabled in production builds.
   * Never fabricates verified advocate or admin rights in production.
   */
  const switchDemoRole = (newRole) => {
    if (!isDemoMode) {
      console.warn('[Security] switchDemoRole is disabled outside development demo mode.');
      return;
    }
    const safeRole = ['tenant', 'landlord', 'advocate'].includes(newRole) ? newRole : 'tenant';
    setUserRole(safeRole);
    const demoProfile = {
      uid: 'demo-' + safeRole + '-user',
      displayName: safeRole === 'landlord' ? 'Ramesh Chandra Mehta' : safeRole === 'advocate' ? 'Adv. Rajeshwar Singh' : 'Arjun Sharma',
      email: safeRole === 'landlord' ? 'rcmehta@example.com' : safeRole === 'advocate' ? 'adv.rajeshwar@example.com' : 'arjun.sharma@example.com',
      role: safeRole,
      verifiedAdvocate: false, // Stays UNVERIFIED even in demo switch
      jurisdiction: 'Rajasthan',
      isDemo: true
    };
    setCurrentUser(demoProfile);
    localStorage.setItem('nyaayos_user_profile', JSON.stringify(demoProfile));
  };

  const value = {
    currentUser,
    userRole,
    loading,
    isAuthenticated: Boolean(currentUser),
    signIn,
    signUp,
    signInWithGoogle,
    signInAsRole,
    signOut: signOutUser,
    switchDemoRole: isDemoMode ? switchDemoRole : undefined
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
