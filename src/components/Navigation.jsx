import React, { useState } from 'react';
import { 
  Menu, X, Home, Folder, FileText, Receipt, Bell, Settings, 
  Key, LogOut, Shield, ChevronRight, User, Building, Gavel, ShieldAlert
} from 'lucide-react';

export function PublicHeader({ onNavigate }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 w-full z-40 bg-surface/95 backdrop-blur-md border-b border-surface-border shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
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
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-surface-subtle text-brand-secondary px-3 py-1 rounded-full border border-surface-border font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            Serving Rajasthan
          </span>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-text-secondary">
          <button 
            onClick={() => onNavigate('screen-1-homepage')} 
            className="text-brand-primary font-bold hover:text-brand-dark transition-colors"
          >
            Home
          </button>
          <a href="#modules" className="hover:text-text-primary transition-colors">Products</a>
          <a href="#how-it-works" className="hover:text-text-primary transition-colors">How It Works</a>
          <a href="#two-sides" className="hover:text-text-primary transition-colors">For Both Parties</a>
        </nav>

        {/* CTA Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => onNavigate('screen-2-signin')}
            className="text-xs font-semibold text-text-primary hover:text-brand-primary hover:bg-surface-subtle px-3.5 py-2 rounded-xl transition-all active:scale-[0.98]"
          >
            Sign In
          </button>
          <button
            onClick={() => onNavigate('screen-4-tenant-dashboard')}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold shadow-xs hover:shadow-sm transition-all active:scale-[0.98]"
          >
            <span>Access Workspace</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-subtle focus:outline-none transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-surface-border px-4 py-4 space-y-3 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="text-[11px] text-brand-secondary font-semibold bg-surface-subtle p-2.5 rounded-xl flex items-center gap-2 border border-surface-border">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            Serving Rajasthan (Jaipur, Jodhpur, Udaipur, Kota)
          </div>
          <button
            onClick={() => { onNavigate('screen-1-homepage'); setMobileMenuOpen(false); }}
            className="block w-full text-left font-bold text-brand-primary py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            Home
          </button>
          <button
            onClick={() => { onNavigate('screen-4-tenant-dashboard'); setMobileMenuOpen(false); }}
            className="block w-full text-left text-text-primary font-medium py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            Tenant Dashboard
          </button>
          <button
            onClick={() => { onNavigate('screen-5-landlord-dashboard'); setMobileMenuOpen(false); }}
            className="block w-full text-left text-text-primary font-medium py-2 px-1 hover:bg-surface-subtle rounded-lg"
          >
            Landlord Dashboard
          </button>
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
              Create Account
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export function AppSidebar({ currentScreen, onNavigate, currentRole, onSwitchRole }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const navItems = currentRole === 'tenant' ? [
    { id: 'screen-4-tenant-dashboard', label: 'Overview', icon: Home },
    { id: 'screen-8-tenancy-overview', label: 'Tenancy Dossier', icon: Key },
    { id: 'screen-9-document-vault', label: 'Document Vault', icon: Folder },
    { id: 'screen-10-agreement-workspace', label: 'Agreement Workspace', icon: FileText },
    { id: 'screen-12-rent-records', label: 'Rent Records Ledger', icon: Receipt },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
  ] : currentRole === 'landlord' ? [
    { id: 'screen-5-landlord-dashboard', label: 'Properties & Tenancies', icon: Building },
    { id: 'screen-6-property-details', label: 'Register Property', icon: Home },
    { id: 'screen-7-create-wizard', label: 'Create Tenancy Draft', icon: FileText },
    { id: 'screen-12-rent-records', label: 'Rent Collection Ledger', icon: Receipt },
    { id: 'screen-13-collaboration', label: 'Invitations & Access', icon: User },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
  ] : currentRole === 'advocate' ? [
    { id: 'screen-11-advocate-workspace', label: 'Review Queue', icon: Gavel },
    { id: 'screen-10-agreement-workspace', label: 'Agreement Inspector', icon: FileText },
    { id: 'screen-9-document-vault', label: 'Case Dossiers', icon: Folder },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
  ] : [
    { id: 'screen-15-admin', label: 'Admin Governance', icon: ShieldAlert },
    { id: 'screen-11-advocate-workspace', label: 'Advocate Vetting', icon: Gavel },
    { id: 'screen-14-notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <>
      {/* Mobile Top App Bar for Dashboard */}
      <div className="md:hidden sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-surface-border px-4 py-3 flex items-center justify-between shadow-2xs">
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className="p-1.5 rounded-xl border border-surface-border text-text-primary hover:bg-surface-subtle active:scale-[0.98] transition-all"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-serif font-bold text-sm text-brand-primary">NyaayOS Tenancy</span>
        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 bg-brand-light text-brand-primary rounded-full border border-brand-primary/20 capitalize">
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
              {currentRole === 'tenant' ? 'AS' : currentRole === 'landlord' ? 'RM' : currentRole === 'advocate' ? 'RS' : 'AD'}
            </div>
            <div className="overflow-hidden min-w-0">
              <span className="font-bold text-xs text-text-primary block truncate">
                {currentRole === 'tenant' ? 'Arjun Sharma' : currentRole === 'landlord' ? 'Ramesh Mehta' : currentRole === 'advocate' ? 'Adv. Rajeshwar Singh' : 'Portal Administrator'}
              </span>
              <span className="text-[10px] text-brand-secondary block truncate capitalize font-medium">
                {currentRole} &bull; Jaipur Jurisdiction
              </span>
            </div>
          </div>

          {/* Nav links with active pill and hover transition */}
          <nav className="space-y-1 text-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-left transition-all duration-150 active:scale-[0.98] ${
                    isActive
                      ? 'bg-brand-light text-brand-primary font-bold shadow-2xs border border-brand-primary/20'
                      : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-primary' : 'text-text-secondary'}`} />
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
            onClick={() => onNavigate('screen-1-homepage')}
            className="w-full py-2 text-xs text-text-secondary hover:text-red-700 hover:bg-red-50/60 rounded-xl px-2.5 flex items-center gap-2 font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> 
            <span>Exit to Public Portal</span>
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
                  className="p-1 rounded-lg text-text-secondary hover:bg-surface-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Role Switcher */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-text-secondary tracking-wider block">
                  Switch Active Portal Role
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {['tenant', 'landlord', 'advocate', 'admin'].map((r) => (
                    <button
                      key={r}
                      onClick={() => { onSwitchRole(r); setMobileDrawerOpen(false); }}
                      className={`py-2 px-2.5 rounded-xl text-center capitalize font-semibold transition-all active:scale-[0.98] ${
                        currentRole === r 
                          ? 'bg-brand-primary text-white shadow-xs font-bold' 
                          : 'bg-surface-subtle text-text-secondary hover:bg-surface-border'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nav links */}
              <nav className="space-y-1 text-xs">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => { onNavigate(item.id); setMobileDrawerOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-left transition-all active:scale-[0.98] ${
                        isActive 
                          ? 'bg-brand-light text-brand-primary font-bold border border-brand-primary/20' 
                          : 'text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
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


