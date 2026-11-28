import React, { useState } from 'react';
import { 
  Mail, Lock, Eye, EyeOff, LogIn, AlertCircle, 
  ShieldCheck, User, Building, Gavel, ShieldAlert, ArrowRight, CheckCircle2 
} from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';

export default function SignInScreen({ onNavigate }) {
  const { signIn, signInWithGoogle, signInAsRole, resetPassword } = useAuth();
  const [identifier, setIdentifier] = useState('');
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
      setErrorMsg(err.message || 'Unable to authenticate. Please verify your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleQuickAccess = async (role) => {
    setErrorMsg('');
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
      setErrorMsg(err.message || 'Quick access login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const profile = await signInWithGoogle('tenant');
      const role = profile.role || 'tenant';
      onNavigate(role === 'landlord' ? 'screen-5-landlord-dashboard' : 'screen-4-tenant-dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Google authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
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
                  Act 2001 Compliant
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary mt-1">
                Access Tenancy Workspace
              </h1>
              <p className="text-xs text-text-secondary">
                Secure digital authentication for tenants, owners, advocates, and registrars.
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

          {/* Quick Access Role Selection Grid */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                Direct Workspace Access (Pilot Users & Evaluators)
              </span>
              <span className="text-[11px] text-text-secondary">One-click role login</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Tenant */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('tenant')}
                disabled={isSubmitting}
                className="p-3 bg-surface-subtle hover:bg-emerald-50/60 border border-surface-border hover:border-emerald-300 rounded-xl text-left transition-all group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-emerald-900 flex items-center gap-1.5">
                      <span>Arjun Sharma</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-semibold uppercase">Tenant</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">Flat 402, Royal Palms, Jaipur</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-emerald-700 transition-colors mt-1" />
              </button>

              {/* Landlord */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('landlord')}
                disabled={isSubmitting}
                className="p-3 bg-surface-subtle hover:bg-amber-50/60 border border-surface-border hover:border-amber-300 rounded-xl text-left transition-all group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-amber-900 flex items-center gap-1.5">
                      <span>Ramesh Chandra Mehta</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-semibold uppercase">Owner</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">3 Properties • Jaipur Registry</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-amber-800 transition-colors mt-1" />
              </button>

              {/* Advocate */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('advocate')}
                disabled={isSubmitting}
                className="p-3 bg-surface-subtle hover:bg-blue-50/60 border border-surface-border hover:border-blue-300 rounded-xl text-left transition-all group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <Gavel className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-blue-900 flex items-center gap-1.5">
                      <span>Adv. Rajeshwar Singh</span>
                      <span className="text-[10px] bg-blue-100 text-blue-900 px-1.5 py-0.2 rounded font-semibold uppercase">Advocate</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">Bar Reg. R/1429/2012</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-blue-800 transition-colors mt-1" />
              </button>

              {/* Admin */}
              <button
                type="button"
                onClick={() => handleRoleQuickAccess('admin')}
                disabled={isSubmitting}
                className="p-3 bg-surface-subtle hover:bg-purple-50/60 border border-surface-border hover:border-purple-300 rounded-xl text-left transition-all group flex items-start justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-text-primary group-hover:text-purple-900 flex items-center gap-1.5">
                      <span>State Registrar</span>
                      <span className="text-[10px] bg-purple-100 text-purple-900 px-1.5 py-0.2 rounded font-semibold uppercase">Admin</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">Government Audit &amp; Approvals</p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-purple-800 transition-colors mt-1" />
              </button>
            </div>
          </div>

          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-surface-border w-full"></div>
            <span className="bg-surface px-3 text-[10px] text-text-secondary uppercase tracking-wider font-semibold absolute">
              Or sign in with registered credentials
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-text-primary mb-1">Email or Registered Phone</label>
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
                  placeholder="Enter your security password"
                  required
                  className="w-full px-3 py-2.5 pl-9 pr-9 rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none text-xs"
                />
                <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-text-secondary hover:text-text-primary"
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
                Protected by 256-bit encryption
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
      </main>
    </div>
  );
}
