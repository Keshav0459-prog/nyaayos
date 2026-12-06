import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, ArrowRight, Check, Clock, Home, FolderOpen,
  Receipt, Camera, Bell, Users, Info, MapPin, Key, Building2,
  FileText, CheckCircle2, MessageSquare, Globe, Scale
} from 'lucide-react';
import { PublicHeader } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/apiClient';

const UPCOMING_MODULES = [
  {
    id: 'inheritance-vault',
    title: 'Inheritance Vault',
    badge: 'COMING SOON',
    description: 'Guided will-preparation workflow, asset register cataloging, and nominee document directories.',
    highlights: ['Asset & property register', 'Nominee access rules'],
    icon: FolderOpen
  },
  {
    id: 'gig-passport',
    title: 'Gig Passport',
    badge: 'COMING SOON',
    description: 'Portable income-profile and financial identity workspace for delivery & gig workers.',
    highlights: ['Earnings profile summary', 'Landlord & credit readiness'],
    icon: Users
  },
  {
    id: 'justice-filing',
    title: 'Justice Filing',
    badge: 'COMING SOON',
    description: 'Structured consumer complaint documentation, timeline builder, and grievance dossier.',
    highlights: ['Chronological evidence log', 'Consumer forum draft helper'],
    icon: Scale
  },
  {
    id: 'whatsapp-hindi-bot',
    title: 'WhatsApp Bot & Hindi Voice',
    badge: 'YEAR 2 ROADMAP',
    description: 'WhatsApp Business API intake with Hindi voice-note transcription — zero app download needed.',
    highlights: ['6-question agreement flow', 'Hindi & regional voice notes'],
    icon: MessageSquare
  },
  {
    id: 'other-rent-disputes',
    title: 'Rent Revision & Amenities',
    badge: 'YEAR 3 ROADMAP',
    description: 'Dispute workflows for rent hikes (Sec 22D/22E), refused rent (Sec 22G), and cut-off amenities (Sec 23).',
    highlights: ['Sec 22D–22G & Sec 23', 'Same evidence & mediation engine'],
    icon: ShieldCheck
  },
  {
    id: 'multi-state-templates',
    title: 'Other States Rent Laws',
    badge: 'YEAR 3 EXPANSION',
    description: 'State-specific rental agreement templates and Rent Authority helpers beyond Rajasthan.',
    highlights: ['Advocate-vetted state drafts', 'Model Tenancy Act alignment'],
    icon: Globe
  }
];

export default function HomeScreen({ onNavigate }) {
  const { currentUser } = useAuth() || {};
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('nyaayos_lang') === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    const onLangChange = (e) => {
      if (e?.detail === 'hi' || e?.detail === 'en') setLang(e.detail);
    };
    window.addEventListener('nyaayos:lang-change', onLangChange);
    return () => window.removeEventListener('nyaayos:lang-change', onLangChange);
  }, []);
  const [notifiedIds, setNotifiedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('nyaayos_waitlist_modules');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeNotifyId, setActiveNotifyId] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(currentUser?.email || '');
  const [notifyStatus, setNotifyStatus] = useState('');
  const [notifySaving, setNotifySaving] = useState(false);

  const handleSetNotification = async (e, mod) => {
    e.preventDefault();
    const targetEmail = (notifyEmail || currentUser?.email || '').trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setNotifyStatus('Please enter a valid email address.');
      return;
    }
    setNotifySaving(true);
    setNotifyStatus('');
    try {
      await apiRequest('/api/waitlist-notify', {
        method: 'POST',
        body: JSON.stringify({
          moduleId: mod.id,
          moduleTitle: mod.title,
          email: targetEmail
        })
      });
      const updated = Array.from(new Set([...notifiedIds, mod.id]));
      setNotifiedIds(updated);
      try {
        localStorage.setItem('nyaayos_waitlist_modules', JSON.stringify(updated));
      } catch { /* ignore storage errors */ }
      setActiveNotifyId('');
      setNotifyStatus(`Notification set for ${mod.title}. We will notify ${targetEmail} when it launches.`);
    } catch (err) {
      setNotifyStatus(err.message || 'Could not save notification right now.');
    } finally {
      setNotifySaving(false);
    }
  };
  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col">
      <PublicHeader onNavigate={onNavigate} />

      {/* Hero Section */}
      <section id="main-content" className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-brand-light text-brand-primary px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="w-4 h-4 text-brand-primary relative -top-[0.5px]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'न्यायओएस: रेंट शील्ड • राजस्थान किराया अधिनियम 2001' : 'NyaayOS: Rent Shield • Rajasthan Rent Act, 2001'}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-text-primary font-normal leading-[1.12] tracking-tight">
              {lang === 'hi' ? (
                <>
                  किराया जमा विवाद सुलझाएं, <br className="hidden sm:inline" />
                  <span className="italic text-brand-primary font-medium">बिना लंबी अदालती कतार के।</span>
                </>
              ) : (
                <>
                  Rental deposits settled, <br className="hidden sm:inline" />
                  <span className="italic text-brand-primary font-medium">without the 5-crore court queue.</span>
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base md:text-lg text-text-secondary max-w-2xl leading-relaxed">
              {lang === 'hi'
                ? 'रेंट शील्ड राजस्थान प्रारूप अनुबंध (धारा 22B व अनुसूची-D), कमरे-वार स्थिति रिपोर्ट, एक-माह जमा घड़ी (धारा 22F) और हिंदी-अंग्रेजी मध्यस्थता को एक साथ लाता है।'
                : 'Rent Shield combines a Rajasthan-format agreement (Sec 22B & Schedule-D), a timestamped room-by-room condition report, a one-month deposit clock (Sec 22F), and 48-hour advocate mediation in Hindi & English.'}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="btn-tactile px-6 py-3.5 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-semibold text-xs sm:text-sm shadow-card-modern inline-flex items-center gap-2"
              >
                <span>Choose Role &amp; Sign In</span>
                <ArrowRight className="w-4 h-4 relative -top-[0.5px]" />
              </button>
              <button
                onClick={() => onNavigate('screen-3-register')}
                className="btn-tactile px-6 py-3.5 rounded-xl bg-surface hover:bg-surface-subtle text-brand-primary font-semibold text-xs sm:text-sm border border-surface-border inline-flex items-center gap-2"
              >
                <span>Create Account (4 Roles)</span>
              </button>
            </div>

            {/* Trust points */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-surface-border text-left">
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Rajasthan Law</span>
                <span className="text-xs text-text-secondary">Sec 22B &amp; Sec 22F</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Deposit Clock</span>
                <span className="text-xs text-text-secondary">One-Month Window (Info)</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Legal Notice</span>
                <span className="text-xs text-text-secondary numeral-tabular">₹299 Advocate-Reviewed</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Mediation</span>
                <span className="text-xs text-text-secondary numeral-tabular">48h Hindi &amp; English</span>
              </div>
            </div>
          </div>

          {/* Right Product Preview Card (Sample Record) */}
          <div className="lg:col-span-5">
            <div className="bg-surface rounded-[26px] shadow-elevated border border-surface-border p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between bg-surface-subtle p-3 rounded-[14px] border border-surface-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center">
                    <Home className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary block">RENT SHIELD DOSSIER</span>
                    <h3 className="font-serif text-base font-bold text-text-primary">Flat 402, Royal Palms</h3>
                  </div>
                </div>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 bg-brand-light text-brand-primary rounded-full">
                  Jaipur &bull; 22B
                </span>
              </div>

              <div className="rounded-[16px] overflow-hidden border border-surface-border bg-surface-subtle shadow-card-modern">
                <img
                  src="/images/rent-shield-hero.jpg"
                  alt="How NyaayOS Rent Shield works: 01 Sec 22B Agreement, 02 Condition Photos, 03 30-Day Deposit Clock, 04 Advocate Review and Settlement"
                  className="w-full h-auto aspect-video object-cover block"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-[14px] border border-surface-border flex justify-between items-center text-xs">
                <div>
                  <span className="text-text-secondary block">Monthly Rent (UPI Logged)</span>
                  <span className="font-serif text-xl font-bold text-brand-primary numeral-tabular">₹28,500</span>
                </div>
                <div className="text-right">
                  <span className="text-text-secondary block">Deposit (Sec 22F)</span>
                  <span className="font-serif text-base font-semibold text-text-primary numeral-tabular">₹28,500 (1 mo)</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-surface-subtle">
                  <span className="flex items-center gap-1.5 text-text-primary font-medium">
                    <Check className="w-3.5 h-3.5 text-brand-secondary" />
                    Agreement Draft Prepared
                    Sec 22B Agreement Drafted
                  </span>
                  <span className="text-brand-secondary font-bold text-[10px]">READY</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-surface-subtle">
                  <span className="flex items-center gap-1.5 text-text-primary font-medium">
                    <Clock className="w-3.5 h-3.5 text-accent-warm" />
                    Advocate Human Review
                  </span>
                  <span className="text-accent-warm font-bold text-[10px] bg-accent-warm-light px-2 py-0.5 rounded">
                    REVIEWED
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-surface-subtle">
                  <span className="flex items-center gap-1.5 text-text-primary font-medium">
                    <Check className="w-3.5 h-3.5 text-brand-secondary" />
                    Move-in Checklist &amp; Photos
                    Move-in Photos &amp; Meter Readings
                  </span>
                  <span className="text-brand-secondary font-bold text-[10px]">ORGANIZED</span>
                  <span className="text-brand-secondary font-bold text-[10px]">HASHED</span>
                </div>
              </div>

              <div className="pt-2 border-t border-surface-border flex items-center justify-between text-[11px] text-text-secondary">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-brand-secondary" />
                  C-Scheme, Jaipur, Rajasthan
                </span>
                <span className="font-semibold text-emerald-800">Demo tenancy record · Example only</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Four Pillars of Rent Shield (Focused Scope) */}
      <section id="modules" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto w-full border-t border-surface-border">
        <div className="mb-10 text-left max-w-3xl space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">NyaayOS: Rent Shield</span>
          <h2 className="font-serif text-3xl sm:text-4xl text-text-primary font-medium">
            One Focused System for Rental Deposit Protection
          </h2>
          <p className="text-text-secondary text-xs sm:text-sm">
            Built around the Rajasthan Rent Control Act, 2001 — preventing disputes before move-in and settling them fairly at move-out.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Pillar 1: Agreement & Schedule-D */}
          <div className="bg-surface rounded-[24px] p-5 border-2 border-brand-primary shadow-card-modern flex flex-col justify-between relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-brand-primary text-white flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-1 rounded-full">
                  SEC 22B &bull; SCHEDULE-D
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-text-primary">Rajasthan Agreement</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  Written tenancy agreement in Rajasthan format with Schedule-D particulars ready for Rent Authority filing.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-primary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Schedule-D filing helper</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Enrolled advocate review</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> UPI rent &amp; receipt ledger</li>
              </ul>
            </div>
            <div className="pt-6">
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-1.5"
              >
                <span>Open Agreement Flow</span>
                <ArrowRight className="w-4 h-4 relative -top-[0.5px]" />
              </button>
            </div>
          </div>

          {/* Pillar 2: Digital Condition Report */}
          <div className="bg-surface rounded-[24px] p-5 border border-surface-border shadow-card-modern flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full">
                  SHA-256 HASHED
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Condition Report</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  Room-by-room move-in &amp; move-out inspection with meter readings, timestamped photos, and dual OTP sign-off.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-primary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Side-by-side move-out diff</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Tamper-evident file hash</li>
              </ul>
            </div>
            <div className="pt-6">
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-brand-light text-brand-primary border border-surface-border text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <span>Inspect Condition Flow</span>
                <ArrowRight className="w-3.5 h-3.5 relative -top-[0.5px]" />
              </button>
            </div>
          </div>

          {/* Pillar 3: 30-Day Deposit Clock & Fair Guide */}
          <div className="bg-surface rounded-[24px] p-5 border border-surface-border shadow-card-modern flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full">
                  SEC 22F &bull; 1 MONTH (INFO)
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Deposit Clock</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  One-month informational countdown from vacating date, line-by-line deduction contest, and Fair Deduction Guide.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-primary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Wear-and-tear vs damage</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Mutual escrow release status</li>
              </ul>
            </div>
            <div className="pt-6">
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-brand-light text-brand-primary border border-surface-border text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <span>Track Deposit Clock</span>
                <ArrowRight className="w-3.5 h-3.5 relative -top-[0.5px]" />
              </button>
            </div>
          </div>

          {/* Pillar 4: Mediation & Sec 22F(3) */}
          <div className="bg-surface rounded-[24px] p-5 border border-surface-border shadow-card-modern flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-full numeral-tabular">
                  ₹299 NOTICE &bull; 48H
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Mediation &amp; Notice</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  48-hour advocate mediation in Hindi/English, ₹299 legal notice, Sec 22F(3) draft, and Verified Rental History.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-primary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> Hindi voice-note dictation</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary shrink-0" /> QR Rental History certificate</li>
              </ul>
            </div>
            <div className="pt-6">
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-brand-light text-brand-primary border border-surface-border text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <span>Start Dispute Resolution</span>
                <ArrowRight className="w-3.5 h-3.5 relative -top-[0.5px]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2B: Upcoming NyaayOS Modules & Waitlist Notifications */}
      <section id="upcoming-modules" className="pb-16 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">Future Roadmap &amp; Upcoming Modules</span>
            <h2 className="font-serif text-2xl sm:text-3xl text-text-primary font-medium">
              Launching Next on NyaayOS
            </h2>
            <p className="text-text-secondary text-xs sm:text-sm">
              While our core focus is Rent Shield in Rajasthan, you can set a launch notification for any upcoming module below.
            </p>
          </div>
          {notifyStatus && (
            <div role="status" className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2 rounded-xl font-medium">
              {notifyStatus}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {UPCOMING_MODULES.map((mod) => {
            const Icon = mod.icon;
            const isNotified = notifiedIds.includes(mod.id);
            const isEditing = activeNotifyId === mod.id;
            return (
              <div
                key={mod.id}
                className="bg-surface rounded-[22px] p-5 border border-surface-border shadow-card-modern flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-surface-subtle border border-surface-border text-text-secondary flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-surface-subtle text-text-secondary px-2.5 py-1 rounded-full border border-surface-border">
                      {mod.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-text-primary">{mod.title}</h3>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">{mod.description}</p>
                  </div>
                  <ul className="text-xs space-y-1 text-text-secondary pt-2 border-t border-surface-border">
                    {mod.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-brand-secondary shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2">
                  {isNotified ? (
                    <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 relative -top-[0.5px]" />
                      <span>Notification Set</span>
                    </div>
                  ) : isEditing ? (
                    <form onSubmit={(e) => handleSetNotification(e, mod)} className="space-y-2">
                      <input
                        type="email"
                        required
                        value={notifyEmail}
                        onChange={(e) => setNotifyEmail(e.target.value)}
                        placeholder="Enter email for launch alert"
                        className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-subtle text-xs focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={notifySaving}
                          className="btn-tactile flex-1 py-2 px-3 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold disabled:opacity-60"
                        >
                          {notifySaving ? 'Saving...' : 'Confirm Alert'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveNotifyId('')}
                          className="btn-tactile py-2 px-3 rounded-xl border border-surface-border bg-surface-subtle text-text-secondary text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifyStatus('');
                        setNotifyEmail(currentUser?.email || '');
                        setActiveNotifyId(mod.id);
                      }}
                      className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-brand-light text-brand-primary border border-surface-border text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <Bell className="w-3.5 h-3.5 relative -top-[0.5px]" />
                      <span>Set Notification</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: How NyaayOS Works */}
      <section id="how-it-works" className="py-16 px-4 sm:px-6 bg-surface-subtle border-y border-surface-border">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12 space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">Process Architecture</span>
            <h2 className="font-serif text-3xl sm:text-4xl text-text-primary font-medium">How NyaayOS Operates</h2>
            <p className="text-text-secondary text-xs sm:text-sm">A predictable, calm workflow to keep rental agreements and monthly records in complete order.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <span className="font-serif text-3xl font-bold text-brand-primary block">01</span>
              <h4 className="font-bold text-sm text-text-primary">Create your account</h4>
              <p className="text-text-secondary leading-relaxed">Sign up as a tenant or landlord with validated contact details and Rajasthan premises location.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <span className="font-serif text-3xl font-bold text-brand-primary block">02</span>
              <h4 className="font-bold text-sm text-text-primary">Add tenancy details</h4>
              <p className="text-text-secondary leading-relaxed">Input premises info, agreed monthly rent, recorded deposit, and tenancy duration.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <span className="font-serif text-3xl font-bold text-brand-primary block">03</span>
              <h4 className="font-bold text-sm text-text-primary">Organise documents</h4>
              <p className="text-text-secondary leading-relaxed">Store lease drafts, supporting documents, move-in condition photos, and meter reading notes. Documents are not identity-verified.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <span className="font-serif text-3xl font-bold text-brand-primary block">04</span>
              <h4 className="font-bold text-sm text-text-primary">Track records &amp; updates</h4>
              <p className="text-text-secondary leading-relaxed">Maintain self-reported rent records, acknowledge notes, and get alerts before renewal dates.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Built for Two Sides of a Tenancy */}
      <section id="two-sides" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">Mutual Protection</span>
          <h2 className="font-serif text-3xl sm:text-4xl text-text-primary font-medium">Built for Both Parties</h2>
          <p className="text-text-secondary text-xs sm:text-sm">NyaayOS provides clear, dedicated workspaces for tenants and landlords to prevent disputes.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Tenant */}
          <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-surface-border shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 bg-brand-light text-brand-primary px-3 py-1 rounded-full text-xs font-bold uppercase">
                <Key className="w-3.5 h-3.5" /> For Tenants
              </span>
              <h3 className="font-serif text-2xl text-text-primary">Clear record keeping, peaceful move-outs.</h3>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                Maintain clear records of your rent transfers, keep your move-in inspection notes safe, and avoid miscommunications when lease terms conclude.
              </p>
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex items-start gap-3">
                  <Receipt className="w-5 h-5 text-brand-secondary shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-text-primary">Recorded Rent Receipts</h5>
                    <p className="text-text-secondary">Self-reported payment notes with UPI/bank reference numbers for HRA claims.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Camera className="w-5 h-5 text-brand-secondary shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-text-primary">Condition Notes &amp; Handover</h5>
                    <p className="text-text-secondary">Capture baseline premises condition on move-in to protect your deposit.</p>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => onNavigate('screen-4-tenant-dashboard')}
              className="text-xs font-bold text-brand-primary inline-flex items-center gap-1.5 hover:underline"
            >
              <span>Explore Tenant Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Landlord */}
          <div className="bg-surface rounded-2xl p-6 sm:p-8 border border-surface-border shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 bg-brand-primary text-white px-3 py-1 rounded-full text-xs font-bold uppercase">
                <Building2 className="w-3.5 h-3.5" /> For Landlords &amp; Managers
              </span>
              <h3 className="font-serif text-2xl text-text-primary">Multi-property records, organized lease drafts.</h3>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                Manage paperwork across multiple properties, track renewals easily, and keep structured records of tenant agreements and notices.
              </p>
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex items-start gap-3">
                  <Home className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-text-primary">Multi-Property Portfolio</h5>
                    <p className="text-text-secondary">Track tenancies across Jaipur, Jodhpur, and Udaipur in one clean view.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-text-primary">Standardized Draft Clauses</h5>
                    <p className="text-text-secondary">Maintain clear clauses for rent escalation, maintenance, and notice terms.</p>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => onNavigate('screen-5-landlord-dashboard')}
              className="text-xs font-bold text-brand-primary inline-flex items-center gap-1.5 hover:underline"
            >
              <span>Explore Landlord Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 5: Six Essential Tenancy Instruments */}
      <section className="py-16 px-4 sm:px-6 bg-surface-subtle border-t border-surface-border">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12 space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">Grounded Features</span>
            <h2 className="font-serif text-3xl sm:text-4xl text-text-primary font-medium">Six Essential Tenancy Instruments</h2>
            <p className="text-text-secondary text-xs sm:text-sm">Simple, intuitive utilities designed for day-to-day tenancy administration.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <FileText className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Agreement Drafter</h4>
              <p className="text-text-secondary leading-relaxed">Draft clause templates for recording notice, deposit, and maintenance terms. Legal content requires counsel review before use.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <FolderOpen className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Document Vault</h4>
              <p className="text-text-secondary leading-relaxed">Private, organized file storage for identity proofs, address documents, utility bills, and previous lease records.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <Receipt className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Rent Record Log</h4>
              <p className="text-text-secondary leading-relaxed">User-recorded payment tracker to log monthly rent transactions, reference numbers, and generate clear receipt summaries.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <Camera className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Condition Notes</h4>
              <p className="text-text-secondary leading-relaxed">Photo &amp; note timestamps capturing property condition at move-in and move-out to avoid mutual misunderstandings.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <Bell className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Milestone Alerts</h4>
              <p className="text-text-secondary leading-relaxed">Renewal &amp; notice date tracking with reminders ahead of agreement expiry, rent revision dates, and notice deadlines.</p>
            </div>
            <div className="bg-surface p-6 rounded-xl border border-surface-border space-y-2">
              <Users className="w-6 h-6 text-brand-primary mb-1" />
              <h4 className="font-bold text-sm text-text-primary">Collaboration</h4>
              <p className="text-text-secondary leading-relaxed">Invite co-tenants and landlords into the shared workspace to view documents, review drafts, and acknowledge payment notes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Institutional Disclaimer & Help */}
      <section id="help" className="py-12 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="bg-surface p-6 rounded-2xl border border-surface-border flex items-start gap-4">
          <Info className="w-6 h-6 text-brand-secondary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-text-secondary space-y-1.5 leading-relaxed">
            <h5 className="font-bold text-text-primary text-sm">Regulatory Notice &amp; Help</h5>
            <p>
              NyaayOS is an independent private technology platform for document preparation and information. It does not process payments or verify identity, property, or tenancy details, and is not affiliated with any government department, court, or rent tribunal. Documents shown in this preview are examples and have not been reviewed by an advocate.
            </p>
            <p className="text-brand-secondary font-medium">Rajasthan pilot is not open yet. No real-user registration or data collection is enabled. Security deposits and rent amounts displayed are strictly user-recorded values.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-surface border-t border-surface-border py-12 px-4 sm:px-6 mt-auto text-xs text-text-secondary">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-baseline gap-1.5 mb-2">
              <span className="font-serif font-bold text-lg text-brand-primary">NyaayOS</span>
              <span className="text-[9px] font-semibold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full">Rajasthan Portal</span>
            </div>
            <p className="leading-relaxed">Digital rental documentation and tenancy management.</p>
            <p className="text-brand-secondary font-medium mt-2">Currently available in Rajasthan.</p>
          </div>
          <div>
            <span className="font-bold text-text-primary block mb-2 uppercase tracking-wider text-[11px]">Navigation</span>
            <ul className="space-y-1.5">
              <li><button onClick={() => onNavigate('screen-1-homepage')} className="hover:underline">About NyaayOS</button></li>
              <li><button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="hover:underline">Tenancy Portal</button></li>
              <li><button onClick={() => onNavigate('screen-2-signin')} className="hover:underline">Sign In</button></li>
            </ul>
          </div>
          <div>
            <span className="font-bold text-text-primary block mb-2 uppercase tracking-wider text-[11px]">Policies</span>
            <ul className="space-y-1.5">
              <li><a href="#privacy" className="hover:underline">Privacy Policy</a></li>
              <li><a href="#terms" className="hover:underline">Terms of Use</a></li>
              <li><a href="#security" className="hover:underline">Security Overview</a></li>
            </ul>
          </div>
          <div>
            <span className="font-bold text-text-primary block mb-2 uppercase tracking-wider text-[11px]">Contact</span>
            <p>support@nyaayos.in</p>
            <p className="mt-1">C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© 2025 NyaayOS. All rights reserved. Made for Rajasthan tenancies.</p>
          <div className="flex items-center gap-4">
            <span>Rajasthan, India</span>
            <span>•</span>
            <span>Version 2.4 (React)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}



