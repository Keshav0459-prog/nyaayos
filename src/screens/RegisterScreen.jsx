import React, { useState } from 'react';
import { User, Mail, Phone, Lock, Home, Building2, Gavel, ShieldAlert, AlertCircle, CheckCircle2, ShieldCheck, ArrowRight, X } from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { userPreferencesCache } from '../lib/userPreferencesCache';

export default function RegisterScreen({ onNavigate, onLogin }) {
  const { signUp, signInWithGoogle } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('tenant');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleRole, setGoogleRole] = useState('tenant');

  const handleGoogleSignUp = async (customEmail = null, customName = null, selectedRole = null) => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const emailInput = customEmail || googleEmail || email;
      if (!emailInput) {
        setShowGoogleModal(true);
        setIsSubmitting(false);
        return;
      }
      const roleToUse = selectedRole || googleRole || role || 'tenant';
      const nameToUse = customName || googleName || name || emailInput.split('@')[0];

      const profile = await signInWithGoogle(roleToUse, {
        email: emailInput,
        name: nameToUse,
        role: roleToUse
      });
      setShowGoogleModal(false);
      const userRole = profile?.role || roleToUse;
      if (userRole === 'landlord') {
        onNavigate('screen-5-landlord-dashboard');
      } else if (userRole === 'advocate') {
        onNavigate('screen-11-advocate-workspace');
      } else {
        onNavigate('screen-4-tenant-dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Google registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!agreed) {
      setErrorMsg('Please agree to the Terms of Service and Rajasthan Jurisdiction notice.');
      return;
    }
    if (!privacyConsent) {
      setErrorMsg('Please consent to using your account information for this demo.');
      return;
    }

    if (password.length < 12) {
      setErrorMsg('Password should be at least 12 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await signUp({
        name,
        email,
        phone,
        role: role === 'advocate' ? 'tenant' : role,
        password,
        consentAccepted: privacyConsent
      });

      if (profile?.uid) {
        userPreferencesCache.set(profile.uid, { selectedRoleIntent: role });
      }
      if (role === 'dispute_victim') {
        onNavigate('screen-18-deposit-clock');
        return;
      }
      if (role === 'landlord') {
        onNavigate('screen-5-landlord-dashboard');
        return;
      }
      if (role === 'advocate') {
        onNavigate('screen-11-advocate-workspace');
        return;
      }

      const userRole = profile?.role || role;
      if (userRole === 'landlord') {
        onNavigate('screen-5-landlord-dashboard');
      } else if (userRole === 'advocate') {
        onNavigate('screen-11-advocate-workspace');
      } else {
        onNavigate('screen-4-tenant-dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check your information.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col">
      <PublicHeader onNavigate={onNavigate} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-surface rounded-2xl shadow-xl border border-surface-border p-6 sm:p-8 relative">
          <div className="h-1.5 bg-brand-primary w-full absolute top-0 left-0 rounded-t-2xl"></div>

          <div className="mb-6">
            <h1 className="font-serif text-2xl font-bold text-text-primary">Create Your Account</h1>
            <p className="text-xs text-text-secondary mt-1">Register for tenancy documentation and records in Rajasthan.</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Google Sign Up (OAuth 2.0 with Selected Role) */}
          <div className="mb-5 space-y-2">
            <button
              type="button"
              onClick={() => {
                const base = window.location.hostname === '129.225.117.157'
                  ? 'http://129.225.117.157.nip.io/api/auth/google'
                  : '/api/auth/google';
                window.location.assign(`${base}?role=${encodeURIComponent(role)}`);
              }}
              disabled={isSubmitting}
              className="btn-tactile w-full py-2.5 px-4 bg-white hover:bg-surface-subtle text-text-primary border border-surface-border rounded-xl font-bold text-xs shadow-card-modern flex items-center justify-center gap-3"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Sign Up with Google</span>
            </button>
            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-surface-border w-full"></div>
              <span className="bg-surface px-3 text-[10px] text-text-secondary uppercase tracking-wider font-semibold absolute">
                Or register with email
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-text-primary mb-1">Full Legal Name</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Arjun Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 pl-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
                <User className="w-4 h-4 text-text-secondary absolute left-3 top-2.5" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-text-primary mb-1">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="arjun@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 pl-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                  />
                  <Mail className="w-4 h-4 text-text-secondary absolute left-3 top-2.5" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-text-primary mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <input
                    type="tel"
                    placeholder="+91 98290 XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 pl-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                  />
                  <Phone className="w-4 h-4 text-text-secondary absolute left-3 top-2.5" />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-text-primary mb-1">Select Account Role</label>
              <p className="text-[10px] text-text-secondary mb-2">Choose your role — your Google Sign-Up or email account will open directly in this workspace.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('tenant')}
                  className={`btn-tactile p-3 rounded-[14px] border flex flex-col items-center text-center transition-all ${
                    role === 'tenant'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary shadow-card-modern'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Home className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Tenant (Kirayedar)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('landlord')}
                  className={`btn-tactile p-3 rounded-[14px] border flex flex-col items-center text-center transition-all ${
                    role === 'landlord'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary shadow-card-modern'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Building2 className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Landlord / Owner</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('advocate')}
                  className={`btn-tactile p-3 rounded-[14px] border flex flex-col items-center text-center transition-all ${
                    role === 'advocate'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary shadow-card-modern'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Gavel className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Advocate / Mediator</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('dispute_victim')}
                  className={`btn-tactile p-3 rounded-[14px] border flex flex-col items-center text-center transition-all ${
                    role === 'dispute_victim'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary shadow-card-modern'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Fraud / Deposit Victim</span>
                </button>
              </div>
              {role === 'advocate' && (
                <p className="mt-2 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  Advocate accounts start with pending Bar Council verification. Click <strong>Sign Up with Google</strong> above for instant advocate workspace onboarding.
                </p>
              )}
            </div>

            <div>
              <label className="block font-bold text-text-primary mb-1">Create Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="At least 12 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3 py-2 pl-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                />
                <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-2.5" />
              </div>
            </div>

            <div className="p-3 bg-surface-subtle rounded-xl border border-surface-border text-[11px] text-text-secondary space-y-1">
              <span className="font-bold text-text-primary block">Territorial Jurisdiction:</span>
              <p>NyaayOS is presently available for rental properties situated in Rajasthan (Jaipur, Jodhpur, Udaipur, Kota, Ajmer, Bikaner).</p>
            </div>

            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="mt-0.5 rounded border-surface-border text-brand-primary focus:ring-brand-primary"
              />
              <span className="text-[11px] text-text-secondary leading-normal">
                I understand this is a demo and will not enter sensitive identity, payment, or tenancy information. Read the <a className="text-brand-primary underline" href="/legal/index.html?page=privacy" target="_blank" rel="noreferrer">draft Privacy notice</a> and <a className="text-brand-primary underline" href="/legal/index.html?page=terms" target="_blank" rel="noreferrer">draft Terms</a> (pending lawyer review).
              </span>
            </label>

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={privacyConsent} onChange={(e) => setPrivacyConsent(e.target.checked)} required className="mt-0.5 rounded border-surface-border text-brand-primary focus:ring-brand-primary" />
              <span className="text-[11px] text-text-secondary leading-normal">I consent to using my account details to operate this demo under the <a className="text-brand-primary underline" href="/legal/index.html?page=privacy" target="_blank" rel="noreferrer">draft Privacy notice</a>. This notice is pending lawyer review.</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-semibold transition-all shadow-xs active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? 'Registering...' : 'Register Account'}
            </button>
          </form>

          <div className="mt-4 pt-3 border-t border-surface-border text-center text-xs text-text-secondary">
            Already have an account?{' '}
            <button onClick={() => onNavigate('screen-2-signin')} className="text-brand-primary font-bold hover:underline">
              Sign In
            </button>
          </div>
        </div>

        {/* Google Registration Modal */}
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
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-serif text-base font-bold text-text-primary">Sign up with Google</h3>
                    <p className="text-[11px] text-text-secondary">Register with your Google profile</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="p-1 rounded-lg hover:bg-surface-subtle text-text-secondary"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-text-primary mb-1">Google Email Address</label>
                  <input
                    type="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="e.g. yourname@gmail.com"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-text-primary mb-1">Your Full Name</label>
                  <input
                    type="text"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="e.g. Arjun Sharma"
                    className="w-full px-3 py-2 rounded-xl border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-text-primary mb-1.5">Primary Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'tenant', label: 'Tenant' },
                      { key: 'landlord', label: 'Landlord' },
                      { key: 'advocate', label: 'Advocate' }
                    ].map((r) => (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => setGoogleRole(r.key)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition-all active:scale-[0.98] ${
                          googleRole === r.key
                            ? 'border-brand-primary bg-brand-light text-brand-primary shadow-2xs'
                            : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-surface-border text-text-secondary hover:bg-surface-subtle font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleGoogleSignUp(googleEmail, googleName, googleRole)}
                  disabled={!googleEmail || isSubmitting}
                  className="px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-semibold text-xs shadow-xs active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Complete Google Sign Up'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


