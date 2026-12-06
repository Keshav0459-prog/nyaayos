import React, { useEffect, useState } from 'react';
import { ArrowRight, Globe, Lock, ShieldCheck, FileText, Camera, Clock, Scale } from 'lucide-react';
import { apiRequest } from './services/apiClient.js';
import ProductionConditionWorkspace from './components/ProductionConditionWorkspace.jsx';

const ROUTES = new Set(['home', 'signin', 'condition-report']);

function normalizeHash(raw) {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/^#/, '') : '';
  return ROUTES.has(cleaned) ? cleaned : 'home';
}

export default function App() {
  const [route, setRoute] = useState(() => normalizeHash(typeof window !== 'undefined' ? window.location.hash : ''));
  const [lang, setLang] = useState('en');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = (nextRoute, { replace = false } = {}) => {
    const target = normalizeHash(nextRoute);
    setRoute(target);
    if (typeof window !== 'undefined') {
      const nextUrl = target === 'home' ? '/' : `#${target}`;
      if (replace) {
        window.history.replaceState({ nyaayosProdRoute: target }, '', nextUrl);
      } else if (window.history.state?.nyaayosProdRoute !== target) {
        window.history.pushState({ nyaayosProdRoute: target }, '', nextUrl);
      }
    }
  };

  useEffect(() => {
    const initial = normalizeHash(window.location.hash);
    if (!window.history.state?.nyaayosProdRoute) {
      window.history.replaceState({ nyaayosProdRoute: initial }, '', initial === 'home' ? '/' : `#${initial}`);
    }
    const syncFromBrowser = () => {
      setRoute(normalizeHash(window.location.hash));
    };
    window.addEventListener('popstate', syncFromBrowser);
    window.addEventListener('hashchange', syncFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncFromBrowser);
      window.removeEventListener('hashchange', syncFromBrowser);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest('/api/auth/me')
      .then((res) => {
        if (!cancelled && res?.profile) {
          setUser(res.profile);
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res?.profile) {
        setUser(res.profile);
        setPassword('');
        navigate('condition-report');
      } else {
        setAuthError('Sign-in response was incomplete.');
      }
    } catch (err) {
      setAuthError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', body: JSON.stringify({}) });
    } catch { /* clear local session view regardless */ }
    setUser(null);
    navigate('home');
  };

  const effectiveRoute = route === 'condition-report' && !authChecking && !user ? 'signin' : route;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      <header className="sticky top-0 w-full z-40 bg-surface/95 backdrop-blur-md border-b border-surface-border shadow-xs">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-brand-primary focus:text-white focus:text-xs focus:font-bold"
        >
          Skip to main content
        </a>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-baseline gap-1.5 text-left"
            >
              <span className="font-serif text-2xl sm:text-3xl font-bold text-brand-primary tracking-tight">NyaayOS</span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full tracking-wider border border-brand-primary/20">
                Rajasthan
              </span>
            </button>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-900 px-3 py-1 rounded-full border border-amber-200 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Closed Pilot &bull; Registration Disabled
            </span>
          </div>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 text-xs font-semibold text-text-secondary">
            <button type="button" onClick={() => navigate('home')} className="hover:text-text-primary">
              Home
            </button>
            <a href="#how-it-works" onClick={() => navigate('home')} className="hover:text-text-primary">
              How it works
            </a>
            <a href="/legal/index.html?page=privacy" className="hover:text-text-primary">
              Privacy &amp; Legal
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-surface-border bg-surface-subtle">
              <Globe className="w-3.5 h-3.5 text-brand-primary shrink-0" aria-hidden="true" />
              <select
                aria-label="Hero language (full translation pending)"
                value={lang}
                onChange={(e) => setLang(e.target.value === 'hi' ? 'hi' : 'en')}
                className="bg-transparent text-xs font-bold text-text-primary focus:outline-none cursor-pointer pr-1"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => navigate('condition-report')}
                className="btn-tactile px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold"
              >
                Condition Report
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('signin')}
                className="btn-tactile px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold"
              >
                Pilot Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {effectiveRoute === 'condition-report' && user ? (
        <ProductionConditionWorkspace
          user={user}
          onSignOut={handleSignOut}
          onBackHome={() => navigate('home')}
        />
      ) : effectiveRoute === 'signin' ? (
        <main id="main-content" className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-md w-full bg-surface rounded-2xl border border-surface-border shadow-elevated p-6 sm:p-8 space-y-5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full">
                Closed Pilot Access Only
              </span>
              <h1 className="font-serif text-2xl font-bold text-text-primary mt-2">
                Sign In with Test Account
              </h1>
              <p className="text-xs text-text-secondary mt-1">
                Sign in with a pre-provisioned account to access the SQLite-backed Condition Report workflow.
              </p>
            </div>

            {authError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {authError}
              </p>
            )}

            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <label className="block font-bold text-text-primary">
                Email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2.5 font-normal"
                />
              </label>
              <label className="block font-bold text-text-primary">
                Password
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2.5 font-normal"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-bold disabled:opacity-50"
              >
                {submitting ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <div className="rounded-xl bg-surface-subtle border border-surface-border p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-text-primary">
                <Lock className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>Public Registration Disabled</span>
              </div>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                New account creation and real-user data collection are closed while legal, security, and operational launch gates are completed.
              </p>
            </div>
          </div>
        </main>
      ) : (
        <main id="main-content" className="flex-1">
          <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 bg-brand-light text-brand-primary px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'hi' ? 'न्यायओएस: रेंट शील्ड • बंद पायलट' : 'NyaayOS: Rent Shield • Closed Pilot'}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl text-text-primary leading-[1.12] tracking-tight">
                {lang === 'hi'
                  ? 'राजस्थान में किराया दस्तावेज़ और स्थिति रिकॉर्ड, स्पष्ट रूप से।'
                  : 'Rental paperwork and condition records in Rajasthan, organised clearly.'}
              </h1>
              <p className="text-sm sm:text-base text-text-secondary max-w-2xl leading-relaxed">
                {lang === 'hi'
                  ? 'रेंट शील्ड राजस्थान प्रारूप अनुबंध तैयारी, कमरे-वार स्थिति लॉग और एक-माह जमा अनुस्मारक के लिए एक स्वतंत्र प्लेटफ़ॉर्म है। सार्वजनिक पंजीकरण अभी बंद है।'
                  : 'NyaayOS: Rent Shield is an independent software platform for rental documentation, room-by-room condition logs, and deposit record-keeping in Rajasthan. Public registration is currently closed.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(user ? 'condition-report' : 'signin')}
                  className="btn-tactile px-6 py-3 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>{user ? 'Open Condition Report' : 'Pilot Sign In'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled
                  title="Public registration is closed until launch gates pass"
                  className="px-5 py-3 rounded-xl border border-surface-border bg-surface-subtle text-text-secondary text-xs sm:text-sm font-semibold cursor-not-allowed opacity-75 inline-flex items-center gap-2"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Registration Closed (Pilot Not Open)</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-surface rounded-[24px] border border-surface-border shadow-elevated p-5 space-y-4">
                <div className="rounded-2xl overflow-hidden border border-surface-border bg-surface-subtle">
                  <img
                    src="/images/rent-shield-hero.jpg"
                    alt="NyaayOS Rent Shield four-part workflow: Agreement preparation, Condition photos, Deposit reminder, and Review"
                    className="w-full h-auto aspect-video object-cover block"
                  />
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Public registration, payment gateways, deposit holding, automated messaging, and e-sign are disabled while launch, security, and legal reviews remain incomplete.
                </p>
              </div>
            </div>
          </section>

          <section id="how-it-works" className="py-12 px-4 sm:px-6 max-w-7xl mx-auto border-t border-surface-border">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-text-primary mb-6">
              Planned &amp; Pilot Capabilities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
              <div className="bg-surface rounded-2xl p-5 border border-surface-border space-y-2">
                <FileText className="w-5 h-5 text-brand-primary" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">Agreement Drafting</h3>
                <p className="text-text-secondary">Structured Rajasthan-format residential draft templates (informational).</p>
              </div>
              <div className="bg-surface rounded-2xl p-5 border border-surface-border space-y-2">
                <Camera className="w-5 h-5 text-brand-primary" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">Condition Reports</h3>
                <p className="text-text-secondary">Active in closed pilot: room-by-room notes, meter readings, and party confirmation.</p>
              </div>
              <div className="bg-surface rounded-2xl p-5 border border-surface-border space-y-2">
                <Clock className="w-5 h-5 text-brand-primary" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">Deposit Reminder</h3>
                <p className="text-text-secondary">One-month informational timeline and itemised deduction log (no money held).</p>
              </div>
              <div className="bg-surface rounded-2xl p-5 border border-surface-border space-y-2">
                <Scale className="w-5 h-5 text-brand-primary" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold">Legal Notices</h3>
                <p className="text-text-secondary">Draft preparation helpers; formal advocate review and messaging are not live yet.</p>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="bg-surface border-t border-surface-border py-8 px-4 sm:px-6 mt-auto text-xs text-text-secondary">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p>NyaayOS: Rent Shield &bull; Closed Pilot &bull; No real-user registration or payment processing is enabled.</p>
          <div className="flex items-center gap-4">
            <a href="/legal/index.html?page=privacy" className="underline hover:text-text-primary">Privacy Notice</a>
            <a href="/legal/index.html?page=terms" className="underline hover:text-text-primary">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
