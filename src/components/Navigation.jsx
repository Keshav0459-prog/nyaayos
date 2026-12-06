import React, { useState, useEffect } from 'react';
import { 
  Menu, X, Home, Folder, FileText, Receipt, Bell,
  Key, LogOut, Shield, ChevronRight, User, Building, Gavel, ShieldAlert, ClipboardCheck, Clock3, Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SCREEN_METADATA } from '../lib/navigationRouter';

export function PublicHeader({ onNavigate }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('nyaayos_lang') === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const selectLanguage = (next) => {
    setLang(next);
    setLangMenuOpen(false);
    try {
      localStorage.setItem('nyaayos_lang', next);
      window.dispatchEvent(new CustomEvent('nyaayos:lang-change', { detail: next }));
    } catch { /* ignore storage restrictions */ }
  };

  useEffect(() => {
    if (!mobileMenuOpen && !langMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, langMenuOpen]);

  return (
    <header className="sticky top-0 w-full z-40 bg-surface/95 backdrop-blur-md border-b border-surface-border shadow-xs">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-brand-primary focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onNavigate('screen-1-homepage')} 
            className="flex items-baseline gap-1.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="font-serif text-2xl sm:text-3xl font-bold text-brand-primary tracking-tight">NyaayOS</span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full tracking-wider border border-brand-primary/20">
              Rajasthan
            </span>
          </button>
          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-900 px-3 py-1 rounded-full border border-amber-200 font-medium">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            Rajasthan Pilot &bull; Not Open Yet
          </span>
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 text-xs font-semibold text-text-secondary">
          <button 
            onClick={() => onNavigate('screen-1-homepage')} 
            className="text-brand-primary font-bold hover:text-brand-dark transition-colors"
          >
            {lang === 'hi' ? 'होम' : 'Home'}
          </button>
          <a href="#how-it-works" onClick={() => onNavigate('screen-1-homepage')} className="hover:text-text-primary transition-colors">
            {lang === 'hi' ? 'यह कैसे काम करता है' : 'How it works'}
          </a>
          <a href="#two-sides" onClick={() => onNavigate('screen-1-homepage')} className="hover:text-text-primary transition-colors">
            {lang === 'hi' ? 'किरायेदारों के लिए' : 'For tenants'}
          </a>
          <a href="#two-sides" onClick={() => onNavigate('screen-1-homepage')} className="hover:text-text-primary transition-colors">
            {lang === 'hi' ? 'मकान मालिकों के लिए' : 'For landlords'}
          </a>
          <a href="#help" onClick={() => onNavigate('screen-1-homepage')} className="hover:text-text-primary transition-colors">
            {lang === 'hi' ? 'सहायता' : 'Help'}
          </a>
        </nav>

        {/* CTA & Language Preview Dropdown */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              aria-label="Language preview options"
              className="btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-surface-border bg-surface-subtle hover:bg-surface text-xs font-bold text-text-primary"
            >
              <span aria-hidden="true">{lang === 'en' ? '🇬🇧' : '🇮🇳'}</span>
              <span>{lang === 'en' ? 'English' : 'हिन्दी'}</span>
            </button>
            {langMenuOpen && (
              <div
                role="menu"
                aria-label="Hero language preview"
                className="absolute right-0 mt-2 w-52 rounded-xl bg-surface border border-surface-border shadow-elevated p-1.5 z-50 text-xs"
              >
                <div className="px-2.5 py-1.5 text-[10px] font-semibold text-text-secondary border-b border-surface-border mb-1">
                  Hero language preview (full site translation pending)
                </div>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={lang === 'en'}
                  onClick={() => selectLanguage('en')}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left font-semibold transition-colors ${
                    lang === 'en' ? 'bg-brand-light text-brand-primary' : 'text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true">🇬🇧</span>
                    <span>English</span>
                  </span>
                  {lang === 'en' && <span className="text-[10px] font-bold">Active</span>}
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={lang === 'hi'}
                  onClick={() => selectLanguage('hi')}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left font-semibold transition-colors ${
                    lang === 'hi' ? 'bg-brand-light text-brand-primary' : 'text-text-primary hover:bg-surface-subtle'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true">🇮🇳</span>
                    <span>हिन्दी</span>
                  </span>
                  {lang === 'hi' && <span className="text-[10px] font-bold">सक्रिय</span>}
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigate('screen-2-signin')}
            className="btn-tactile text-xs font-semibold text-text-primary hover:text-brand-primary hover:bg-surface-subtle px-3 py-2 rounded-xl"
          >
            {lang === 'hi' ? 'साइन इन' : 'Sign In'}
          </button>
          <button
            onClick={() => onNavigate('screen-3-register')}
            className="btn-tactile hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold shadow-xs hover:shadow-sm"
          >
            <span>{lang === 'hi' ? 'शुरू करें' : 'Get Started'}</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-surface-border px-4 py-4 space-y-3 text-xs">
          <div className="text-[11px] text-amber-900 font-semibold bg-amber-50 p-2.5 rounded-xl flex items-center gap-2 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            Rajasthan Pilot &bull; Not Open Yet (Jaipur, Jodhpur, Udaipur, Kota)
          </div>
          <button
            onClick={() => { onNavigate('screen-1-homepage'); setMobileMenuOpen(false); }}
            className="block w-full text-left font-bold text-brand-primary py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            Home
          </button>
          <a
            href="#how-it-works"
            onClick={() => { onNavigate('screen-1-homepage'); setMobileMenuOpen(false); }}
            className="block w-full text-left text-text-primary font-medium py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            How it works
          </a>
          <a
            href="#two-sides"
            onClick={() => { onNavigate('screen-1-homepage'); setMobileMenuOpen(false); }}
            className="block w-full text-left text-text-primary font-medium py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            For tenants &amp; landlords
          </a>
          <a
            href="#help"
            onClick={() => { onNavigate('screen-1-homepage'); setMobileMenuOpen(false); }}
            className="block w-full text-left text-text-primary font-medium py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            Help &amp; Regulatory Notice
          </a>
          <div className="pt-2 border-t border-surface-border flex gap-2">
            <button
              onClick={() => { onNavigate('screen-2-signin'); setMobileMenuOpen(false); }}
              className="flex-1 py-2.5 text-center font-bold text-brand-primary border border-surface-border rounded-xl hover:bg-surface-subtle active:scale-[0.98] transition-all"
            >
              Sign In
            </button>
            <button
              onClick={() => { onNavigate('screen-3-register'); setMobileMenuOpen(false); }}
              className="flex-1 py-2.5 text-center font-bold text-white bg-brand-primary hover:bg-brand-dark rounded-xl shadow-xs active:scale-[0.98] transition-all"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export function AppSidebar({ currentScreen, onNavigate, currentRole }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { currentUser, signOut } = useAuth() || {};
  const displayName = currentUser?.displayName || (currentRole === 'landlord' ? 'Property Owner' : currentRole === 'advocate' ? 'Verified Advocate' : currentRole === 'admin' ? 'Portal Administrator' : 'Tenant User');
  const initials = displayName.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'NY';
  const currentMeta = SCREEN_METADATA[currentScreen] || { title: 'Workspace', section: 'NyaayOS' };

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen]);

  const navItems = currentRole === 'tenant' ? [
    { id: 'screen-4-tenant-dashboard', label: 'Overview', icon: Home },
    { id: 'screen-8-tenancy-overview', label: 'Tenancy Dossier', icon: Key },
    { id: 'screen-9-document-vault', label: 'Document Vault', icon: Folder },
    { id: 'screen-10-agreement-workspace', label: 'Agreement Workspace', icon: FileText },
    { id: 'screen-12-rent-records', label: 'Rent Records Ledger', icon: Receipt },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
    { id: 'screen-17-condition-report', label: 'Condition Reports', icon: ClipboardCheck },
    { id: 'screen-18-deposit-clock', label: 'Deposit Reminder', icon: Clock3 },
    { id: 'screen-20-legal-mediation', label: 'Legal & Mediation', icon: Gavel },
    { id: 'screen-19-privacy-data', label: 'Privacy & Data', icon: Shield },
  ] : currentRole === 'landlord' ? [
    { id: 'screen-5-landlord-dashboard', label: 'Properties & Tenancies', icon: Building },
    { id: 'screen-6-property-details', label: 'Register Property', icon: Home },
    { id: 'screen-7-create-wizard', label: 'Create Tenancy Draft', icon: FileText },
    { id: 'screen-12-rent-records', label: 'Rent Collection Ledger', icon: Receipt },
    { id: 'screen-13-collaboration', label: 'Invitations & Access', icon: User },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
    { id: 'screen-17-condition-report', label: 'Condition Reports', icon: ClipboardCheck },
    { id: 'screen-18-deposit-clock', label: 'Deposit Reminder', icon: Clock3 },
    { id: 'screen-20-legal-mediation', label: 'Legal & Mediation', icon: Gavel },
    { id: 'screen-19-privacy-data', label: 'Privacy & Data', icon: Shield },
  ] : currentRole === 'advocate' ? [
    { id: 'screen-11-advocate-workspace', label: 'Review Queue', icon: Gavel },
    { id: 'screen-10-agreement-workspace', label: 'Agreement Inspector', icon: FileText },
    { id: 'screen-9-document-vault', label: 'Case Dossiers', icon: Folder },
    { id: 'screen-20-legal-mediation', label: 'Mediation & Notices', icon: FileText },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
    { id: 'screen-19-privacy-data', label: 'Privacy & Data', icon: Shield },
  ] : [
    { id: 'screen-15-admin', label: 'Admin Governance', icon: ShieldAlert },
    { id: 'screen-11-advocate-workspace', label: 'Advocate Vetting', icon: Gavel },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
    { id: 'screen-19-privacy-data', label: 'Privacy & Data', icon: Shield },
  ];

  return (
    <>
      {/* Mobile Top App Bar for Dashboard */}
      <div className="md:hidden sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-surface-border px-4 py-3 flex items-center justify-between shadow-2xs">
        <button
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open workspace navigation"
          aria-expanded={mobileDrawerOpen}
          className="p-1.5 rounded-xl border border-surface-border text-text-primary hover:bg-surface-subtle active:scale-[0.98] transition-all"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="text-center min-w-0 px-2">
          <span className="font-serif font-bold text-sm text-brand-primary block truncate">{currentMeta.title}</span>
          <span className="text-[10px] text-text-secondary block truncate">{currentMeta.section}</span>
        </div>
        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 bg-brand-light text-brand-primary rounded-full border border-brand-primary/20 capitalize shrink-0">
          {currentRole}
        </span>
      </div>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:flex w-64 bg-surface border-r border-surface-border p-4 flex-col justify-between shrink-0 h-screen sticky top-0 shadow-2xs">
        <div className="space-y-5">
          <button 
            onClick={() => onNavigate('screen-1-homepage')} 
            className="flex items-baseline gap-1.5 px-2 text-left transition-transform active:scale-[0.98]"
          >
            <span className="font-serif font-bold text-2xl text-brand-primary tracking-tight">NyaayOS</span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full border border-brand-primary/20 capitalize">
              {currentRole}
            </span>
          </button>

          {/* User info card with concentric radius */}
          <div className="bg-surface-subtle/90 p-3 rounded-2xl border border-surface-border flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-brand-primary text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {initials}
            </div>
            <div className="overflow-hidden min-w-0">
              <span className="font-bold text-xs text-text-primary block truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-brand-secondary block truncate capitalize font-medium">
                {currentRole} &bull; {currentUser?.jurisdiction || 'Rajasthan'}
              </span>
            </div>
          </div>

          {/* Current location indicator */}
          <div className="px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-surface-border text-[11px]">
            <span className="text-text-secondary block text-[10px] uppercase tracking-wider font-semibold">{currentMeta.section}</span>
            <span className="font-bold text-text-primary">{currentMeta.title}</span>
          </div>

          {/* Nav links with active pill and hover transition */}
          <nav aria-label="Workspace navigation" className="space-y-1 text-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-left transition-all duration-150 active:scale-[0.98] ${
                    isActive
                      ? 'bg-brand-light text-brand-primary font-bold shadow-2xs border border-brand-primary/20'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-primary' : 'text-text-secondary'}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom area */}
        <div className="space-y-3 pt-3 border-t border-surface-border text-xs">
          <div className="bg-surface-subtle/80 p-2.5 rounded-xl border border-surface-border text-[11px] text-text-secondary">
            <span className="font-bold text-text-primary block">Jurisdiction Lock:</span>
            Rajasthan Rent Control Act, 2001
          </div>
          <button
            onClick={async () => {
              if (signOut) await signOut();
              onNavigate('screen-1-homepage');
            }}
            className="w-full py-2 text-xs text-text-secondary hover:text-red-700 hover:bg-red-50/60 rounded-xl px-2.5 flex items-center gap-2 font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> 
            <span>Sign Out &amp; Exit</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex">
          <div className="w-72 bg-surface p-5 flex flex-col justify-between h-full shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-surface-border">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif font-bold text-xl text-brand-primary">NyaayOS</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full capitalize">
                    {currentRole}
                  </span>
                </div>
                <button 
                  onClick={() => setMobileDrawerOpen(false)} 
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-text-secondary hover:bg-surface-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Nav links */}
              <nav aria-label="Mobile workspace navigation" className="space-y-1 text-xs">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { onNavigate(item.id); setMobileDrawerOpen(false); }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-left transition-all active:scale-[0.98] ${
                        isActive 
                          ? 'bg-brand-light text-brand-primary font-bold border border-brand-primary/20' 
                          : 'text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <button
              onClick={() => { onNavigate('screen-1-homepage'); setMobileDrawerOpen(false); }}
              className="w-full py-2.5 text-center text-xs font-semibold text-text-secondary border border-surface-border rounded-xl hover:bg-surface-subtle transition-colors"
            >
              Back to Public Home
            </button>
          </div>
        </div>
      )}
    </>
  );
}


