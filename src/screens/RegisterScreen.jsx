import React, { useState } from 'react';
import { User, Mail, Phone, Lock, Home, Building2, Gavel, AlertCircle } from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';

export default function RegisterScreen({ onNavigate, onLogin }) {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('tenant');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!agreed) {
      setErrorMsg('Please agree to the Terms of Service and Rajasthan Jurisdiction notice.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password should be at least 6 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await signUp({
        name,
        email,
        phone,
        role,
        password
      });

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
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('tenant')}
                  className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                    role === 'tenant'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Home className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Tenant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('landlord')}
                  className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                    role === 'landlord'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Building2 className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Landlord</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('advocate')}
                  className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                    role === 'advocate'
                      ? 'border-brand-primary bg-brand-light/50 font-bold text-brand-primary'
                      : 'border-surface-border bg-surface-subtle text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Gavel className="w-4 h-4 mb-1" />
                  <span className="text-[11px]">Advocate</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-text-primary mb-1">Create Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="At least 6 characters"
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
                I agree to the Terms of Service and Privacy Policy, and understand that NyaayOS is a digital documentation tool and does not provide escrow or legal representation.
              </span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-brand-primary hover:bg-brand-dark text-white font-semibold transition-all shadow-xs disabled:opacity-60"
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
      </main>
    </div>
  );
}
