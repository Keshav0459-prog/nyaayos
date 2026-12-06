import React, { useState } from 'react';
import { 
  Mail, Lock, Eye, EyeOff, LogIn, AlertCircle,
  ShieldCheck, CheckCircle2, Home, Building2, Gavel, ShieldAlert
} from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { userPreferencesCache } from '../lib/userPreferencesCache';

const ROLE_OPTIONS = [
  {
    id: 'tenant',
    label: 'Tenant (Kirayedar)',
    subtitle: 'View your rented flat or browse available Rajasthan properties',
    icon: Home
  },
  {
    id: 'landlord',
    label: 'Landlord / Owner',
    subtitle: 'List flats, run condition reports & manage Schedule-D',
    icon: Building2
  },
  {
    id: 'advocate',
    label: 'Advocate / Mediator',
    subtitle: 'Review drafted notices & mediate deposit disputes (preview)',
    icon: Gavel
  },
  {
    id: 'dispute_victim',
    label: 'Fraud / Deposit Victim',
    subtitle: 'Deposit withheld or fraud? Open one-month reminder & notice drafts',
    icon: ShieldAlert
  }
];

export default function SignInScreen({ onNavigate }) {
  const { signIn, resetPassword } = useAuth();
  const [selectedRole, setSelectedRole] = useState('tenant');
  const [identifier, setIdentifier] = useState(() => userPreferencesCache.getRememberedEmail());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    try {
      const profile = await signIn(identifier, password);
      userPreferencesCache.setRememberedEmail(rememberMe ? identifier : '');
      userPreferencesCache.set(profile.uid, { selectedRoleIntent: selectedRole });
      if (selectedRole === 'dispute_victim') {
        onNavigate('screen-18-deposit-clock');
        return;
      }
      const role = profile.role || selectedRole || 'tenant';
      const cached = userPreferencesCache.get(profile.uid);
      if (cached.lastScreen && !['screen-1-homepage', 'screen-2-signin', 'screen-3-register'].includes(cached.lastScreen)) {
        onNavigate(cached.lastScreen);
        return;
      }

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
      setErrorMsg(err.message || 'Unable to authenticate. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    const base = window.location.hostname === '129.225.117.157'
      ? 'http://129.225.117.157.nip.io/api/auth/google'
      : '/api/auth/google';
    window.location.assign(`${base}?role=${encodeURIComponent(selectedRole)}`);
  };

  const handleForgotPassword = async () => {
    if (!identifier) {
      setErrorMsg('Please enter your email above to receive a reset link.');
      return;
    }
    try {
      await resetPassword(identifier);
      setInfoMsg(`Password reset instructions sent to ${identifier}`);
    } catch (err) {
      setErrorMsg('Failed to send reset link. Please check the email provided.');
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col">
      <PublicHeader onNavigate={onNavigate} />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="max-w-2xl w-full bg-surface rounded-[24px] shadow-elevated border border-surface-border p-6 sm:p-8 relative">
          <div className="h-1.5 bg-brand-primary w-full absolute top-0 left-0 rounded-t-[24px]"></div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-surface-border">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                  NyaayOS: Rent Shield
                </span>
                <span className="text-xs text-text-secondary flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 relative -top-[0.5px]" />
                  Rajasthan Rent Control Act, 2001
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary mt-1">
                Sign In &amp; Choose Your Role
              </h1>
              <p className="text-xs text-text-secondary">
                Select your role below before signing in with Google, Oracle IAM, or email.
              </p>
            </div>
          </div>

          {/* 4-Role Selector (Tenant, Landlord, Advocate, Fraud/Dispute Victim) */}
          <div className="mb-6">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-2">
              1. Select Account Role / Purpose
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedRole === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedRole(opt.id)}
                    className={`btn-tactile text-left p-3 rounded-[14px] border transition-all flex items-start gap-3 ${
                      active
                        ? 'border-brand-primary bg-brand-light/60 shadow-card-modern ring-1 ring-brand-primary/30'
                        : 'border-surface-border bg-surface-subtle/60 hover:bg-surface-subtle'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      active ? 'bg-brand-primary text-white' : 'bg-white text-text-secondary border border-surface-border'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className={`text-xs font-bold ${active ? 'text-brand-primary' : 'text-text-primary'}`}>
                        {opt.label}
                      </div>
                      <p className="text-[11px] text-text-secondary leading-snug mt-0.5">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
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

          {/* Primary SSO Options: Oracle Cloud IAM (Live OIDC) & Google OAuth */}
          <div className="mb-6 space-y-2.5">
            <button
              type="button"
              onClick={() => { window.location.assign('/api/auth/oracle'); }}
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#C74634] hover:bg-[#AE3B2B] text-white rounded-xl font-bold text-xs shadow-xs hover:shadow transition-all flex items-center justify-center gap-2.5 active:scale-[0.99]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Continue with Oracle Cloud IAM (OIDC)</span>
            </button>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-white hover:bg-surface-subtle text-text-primary border border-surface-border rounded-xl font-bold text-xs shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-3 active:scale-[0.99]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>
            <p className="text-[10px] text-center text-text-secondary">
              Oracle Cloud Identity Domain SSO &bull; Google OAuth 2.0 active
            </p>
          </div>

          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-surface-border w-full"></div>
            <span className="bg-surface px-3 text-[10px] text-text-secondary uppercase tracking-wider font-semibold absolute">
              Or sign in with registered credentials
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-text-primary mb-1">Registered Email</label>
              <div className="relative">
                <input
                  type="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. arjun.sharma@nyaayos.in"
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
                  placeholder="Enter your password"
                  required
                  className="w-full px-3 py-2.5 pl-9 pr-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none text-xs"
                />
                <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-2 p-1.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
              className="btn-tactile w-full py-3 px-4 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-semibold shadow-card-modern flex items-center justify-center gap-2 disabled:opacity-60 text-xs"
            >
              <LogIn className="w-4 h-4 relative -top-[0.5px]" />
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
      </main>
    </div>
  );
}


