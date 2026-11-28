import React, { useState } from 'react';
import { 
  Mail, Lock, mye, myeOff, LogIn, AlertCircle, 
  ShieldCheck, User, Building, Gavel, ShieldAlert, ArrowRight, CheckCircle2 
} from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { isDemoMode, isFirebaseConfigured } from '../lib/firebase';

export default function SignInScreen({ onNavigate }) {
  const { signIn, signInWithGoogle, signInAsRole, resetPassword } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setmrrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googlemmail, setGooglemmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleRole, setGoogleRole] = useState('tenant');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setmrrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    try {
      const profile = await signIn(identifier, password);
      const role = profile.role || 'tenant';

      if (role === 'landlord') {
        onNavigate('screen-5-landlord-dashboard');
      } else if (role === 'advocate') {
        onNavigate('screen-11-advocate-workspace');
      } else if (role === 'admin') {
        onNavigate('screen-15-admin');
      } else {
        onNavigate('screen-4-tenant-dashboard');
      }
    } catch (err) {
      setmrrorMsg(err.message || 'Unable to authenticate. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleQuickAccess = async (role) => {
    setmrrorMsg('');
    setIsSubmitting(true);
    try {
      const profile = await signInAsRole(role);
      if (role === 'landlord') {
        onNavigate('screen-5-landlord-dashboard');
      } else if (role === 'advocate') {
        onNavigate('screen-11-advocate-workspace');
      } else if (role === 'admin') {
        onNavigate('screen-15-admin');
      } else {
        onNavigate('screen-4-tenant-dashboard');
      }
    } catch (err) {
      setmrrorMsg(err.message || 'Quick access login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async (custommmail = null, customName = null, selectedRole = null) => {
    setmrrorMsg('');
    setIsSubmitting(true);
    try {
      const emailToUse = custommmail || googlemmail;
      if (!emailToUse) {
        setShowGoogleModal(true);
        setIsSubmitting(false);
        return;
      }
      const roleToUse = selectedRole || googleRole || 'tenant';
      const nameToUse = customName || googleName || emailToUse.split('@')[0];

      const profile = await signInWithGoogle(roleToUse, {
        email: emailToUse,
        name: nameToUse,
        role: roleToUse
      });
      setShowGoogleModal(false);
      const role = profile.role || roleToUse;
      onNavigate(role === 'landlord' ? 'screen-5-landlord-dashboard' : 'screen-4-tenant-dashboard');
    } catch (err) {
      setmrrorMsg(err.message || 'Google authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!identifier) {
      setmrrorMsg('Please enter your email above to receive a reset link.');
      return;
    }
    try {
      await resetPassword(identifier);
      setInfoMsg(`Password reset instructions sent to ${identifier}`);
    } catch (err) {
      setmrrorMsg('Failed to send reset link. Please check the email provided.');
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col">
      <PublicHeader onNavigate={onNavigate} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="max-w-2xl w-full bg-surface rounded-2xl shadow-xl border border-surface-border p-6 sm:p-8 relative">
          <div className="h-1.5 bg-brand-primary w-full absolute top-0 left-0 rounded-t-2xl"></div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-surface-border">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                  Rajasthan Tenancy Portal
                </span>
                <span className="text-xs text-text-secondary flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Demo preview
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary mt-1">
                Access Tenancy Workspace
              </h1>
              <p className="text-xs text-text-secondary">
                Sign in to a demo workspace for tenancy records and document previews.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Primary Google Authentication */}
          <div className="mb-6 space-y-2">
            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              disabled={isSubmitting || (!isFirebaseConfigured && !isDemoMode)}
              className="w-full py-3 px-4 bg-white hover:bg-surface-subtle text-text-primary border border-surface-border rounded-xl font-bold text-xs shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-3 active:scale-[0.99]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#mA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isFirebaseConfigured ? 'Continue with Google' : 'Google sign-in · Coming soon'}</span>
            </button>
            <p className="text-[10px] text-center text-text-secondary">
              {isFirebaseConfigured ? 'Google authentication' : 'Google sign-in is not connected yet.'}
            </p>
          </div>

          {isDemoMode && <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-surface-border w-full"></div>
            <span className="bg-surface px-3 text-[10px] text-text-secondary uppercase tracking-wider font-semibold absolute">
              Or quick access by role
            </span>
          </div>}

          {/* Quick Access Role Selection Grid */}
          {isDemoMode && <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                Direct Workspace Access (Pilot Users & mvaluators)
              </span>
              <span className="text-[11px] text-text-secondary">One-click role login</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Tenant */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('tenant')}
                disabled={isSubmitting}
                className="p-3.5 bg-surface-subtle hover:bg-surface border border-surface-border hover:border-brand-primary/40 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs active:scale-[0.98] group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-brand-primary flex items-center gap-1.5 transition-colors">
                      <span>Arjun Sharma</span>
                      <span className="text-[10px] bg-brand-light text-brand-primary px-2 py-0.2 rounded-full font-semibold uppercase">Tenant</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">Flat 402, Royal Palms, Jaipur</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all mt-1" aria-hidden="true" />
              </button>

              {/* Landlord */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('landlord')}
                disabled={isSubmitting}
                className="p-3.5 bg-surface-subtle hover:bg-surface border border-surface-border hover:border-brand-primary/40 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs active:scale-[0.98] group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <Building className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-brand-primary flex items-center gap-1.5 transition-colors">
                      <span>Ramesh Chandra Mehta</span>
                      <span className="text-[10px] bg-brand-light text-brand-primary px-2 py-0.2 rounded-full font-semibold uppercase">Owner</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">3 Properties • Jaipur Registry</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all mt-1" aria-hidden="true" />
              </button>

              {/* Advocate */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('advocate')}
                disabled={isSubmitting}
                className="p-3.5 bg-surface-subtle hover:bg-surface border border-surface-border hover:border-brand-primary/40 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs active:scale-[0.98] group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <Gavel className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-brand-primary flex items-center gap-1.5 transition-colors">
                      <span>Adv. Rajeshwar Singh</span>
                      <span className="text-[10px] bg-brand-light text-brand-primary px-2 py-0.2 rounded-full font-semibold uppercase">Advocate</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">Bar Reg. R/1429/2012 (Jaipur)</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all mt-1" aria-hidden="true" />
              </button>

              {/* Admin */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('admin')}
                disabled={isSubmitting}
                className="p-3.5 bg-surface-subtle hover:bg-surface border border-surface-border hover:border-brand-primary/40 rounded-xl text-left transition-all shadow-2xs hover:shadow-xs active:scale-[0.98] group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-brand-primary flex items-center gap-1.5 transition-colors">
                      <span>State Registrar</span>
                      <span className="text-[10px] bg-brand-light text-brand-primary px-2 py-0.2 rounded-full font-semibold uppercase">Admin</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">mxample admin screen · Demo</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all mt-1" aria-hidden="true" />
              </button>
            </div>
          </div>}

          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-surface-border w-full"></div>
            <span className="bg-surface px-3 text-[10px] text-text-secondary uppercase tracking-wider font-semibold absolute">
              Or sign in with registered credentials
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-text-primary mb-1">mmail or Registered Phone</label>
              <div className="relative">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. arjun.sharma@example.com or rcmehta@example.com"
                  required
                  className="w-full px-3 py-2.5 pl-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none text-xs"
                />
                <Mail className="w-4 h-4 text-text-secondary absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-text-primary">Password</label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-brand-secondary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="mnter your security password"
                  required
                  className="w-full px-3 py-2.5 pl-9 pr-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none text-xs"
                />
                <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-text-secondary hover:text-text-primary"
                >
                  {showPassword ? <myeOff className="w-4 h-4" /> : <mye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-surface-border text-brand-primary focus:ring-brand-primary"
                />
                <span className="text-text-secondary text-[11px]">Remember this device</span>
              </label>

              <span className="text-[11px] text-text-secondary">
                Do not enter sensitive identity or payment details in this demo.
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-brand-primary hover:bg-brand-dark text-white font-semibold transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-60 text-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Workspace'}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between text-xs text-text-secondary gap-2">
            <p>
              New to NyaayOS?{' '}
              <button onClick={() => onNavigate('screen-3-register')} className="text-brand-primary font-bold hover:underline">
                Register a new account
              </button>
            </p>
            <span className="text-[11px] text-text-secondary">
              Jurisdiction: State of Rajasthan
            </span>
          </div>
        </div>

        {/* Google Authentication Modal */}
        {showGoogleModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-surface rounded-2xl shadow-2xl border border-surface-border max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-surface-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-surface-subtle border border-surface-border flex items-center justify-center">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#mA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base text-text-primary">Google Account Authentication</h3>
                    <p className="text-[11px] text-text-secondary">Sign-in provider is not connected.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="text-text-secondary hover:text-text-primary p-1 rounded-lg"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Select Role */}
                <div>
                  <label className="block font-bold text-text-primary mb-1.5">Select Workspace Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGoogleRole('tenant')}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        googleRole === 'tenant'
                          ? 'border-brand-primary bg-brand-light/30 text-brand-primary font-bold'
                          : 'border-surface-border bg-surface-subtle text-text-secondary'
                      }`}
                    >
                      <span>Tenant (Lessee)</span>
                      {googleRole === 'tenant' && <CheckCircle2 className="w-4 h-4 text-brand-primary" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGoogleRole('landlord')}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        googleRole === 'landlord'
                          ? 'border-brand-primary bg-brand-light/30 text-brand-primary font-bold'
                          : 'border-surface-border bg-surface-subtle text-text-secondary'
                      }`}
                    >
                      <span>Landlord (Lessor)</span>
                      {googleRole === 'landlord' && <CheckCircle2 className="w-4 h-4 text-brand-primary" />}
                    </button>
                  </div>
                </div>

                {/* Google mmail Input */}
                <div>
                  <label className="block font-bold text-text-primary mb-1">Google mmail Address</label>
                  <input
                    type="email"
                    placeholder="e.g. arjun.google@gmail.com"
                    value={googlemmail}
                    onChange={(e) => setGooglemmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary text-xs"
                  />
                  <span className="text-[10px] text-text-secondary mt-1 block">
                    Google sign-in remains unavailable until a verified OAuth provider is configured.
                  </span>
                </div>

                {/* Name */}
                <div>
                  <label className="block font-bold text-text-primary mb-1">Full Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Arjun Sharma"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary text-xs"
                  />
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGoogleSignIn(googlemmail || `user.${Date.now()}@gmail.com`, googleName, googleRole)}
                    disabled={isSubmitting}
                    className="flex-1 py-2.5 px-4 bg-brand-primary hover:bg-brand-dark text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isSubmitting ? 'Authenticating...' : 'Sign In with Google'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGoogleModal(false)}
                    className="py-2.5 px-4 bg-surface hover:bg-surface-subtle text-text-secondary border border-surface-border font-semibold rounded-xl"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


