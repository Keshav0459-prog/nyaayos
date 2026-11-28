import React from 'react';
import { Monitor, Tablet, Smartphone, ShieldAlert, Sparkles } from 'lucide-react';
import { isDemoMode, isFirebaseConfigured } from '../lib/firebase.js';

export default function StudioToolbar({
  currentScreen,
  onSelectScreen,
  currentRole,
  onSelectRole,
  currentViewport,
  onSelectViewport
}) {
  // CRITICAL SECURITY ENFORCEMENT:
  // StudioToolbar is strictly a development tool.
  // In production builds (import.meta.env.PROD), it does not render.
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.PROD) {
    return null;
  }

  return (
    <header className="sticky top-0 z-[100] bg-[#182321] text-white border-b border-[#2B3A36] px-4 py-2 shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Brand & Dev State Banner */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-lg text-emerald-400 tracking-tight">NyaayOS</span>
            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 bg-[#245D51] text-emerald-100 rounded tracking-wider">
              Dev Studio
            </span>
          </div>

          {isDemoMode ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-200 bg-amber-950/80 px-2.5 py-1 rounded-full border border-amber-700">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>Demo Mode (Local Simulation)</span>
            </span>
          ) : isFirebaseConfigured ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Live Firebase Connected</span>
            </span>
          ) : null}

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-gray-300 bg-[#25322F] px-2.5 py-1 rounded-full border border-gray-700">
            Rajasthan Only (Jaipur, Jodhpur, Udaipur)
          </span>
        </div>

        {/* Screen Selector (Dev Only) */}
        <div className="flex items-center gap-2 flex-1 justify-center max-w-lg">
          <label htmlFor="screenSelect" className="text-gray-400 font-medium hidden md:inline shrink-0">
            Dev Screen:
          </label>
          <select
            id="screenSelect"
            value={currentScreen}
            onChange={(e) => onSelectScreen(e.target.value)}
            className="bg-[#24312E] text-white text-xs rounded-lg border border-gray-700 px-3 py-1.5 focus:ring-1 focus:ring-emerald-400 focus:outline-none w-full cursor-pointer"
          >
            <optgroup label="Public Experience">
              <option value="screen-1-homepage">Screen 1: Public Homepage</option>
              <option value="screen-2-signin">Screen 2: Sign In</option>
              <option value="screen-3-register">Screen 3: Account Registration</option>
            </optgroup>
            <optgroup label="Rent Shield Workspace">
              <option value="screen-4-tenant-dashboard">Screen 4: Tenant Dashboard</option>
              <option value="screen-5-landlord-dashboard">Screen 5: Landlord Dashboard</option>
              <option value="screen-6-property-details">Screen 6: Property Information Registry</option>
              <option value="screen-7-create-wizard">Screen 7: Create Tenancy Wizard</option>
              <option value="screen-8-tenancy-overview">Screen 8: Tenancy Record Dossier</option>
              <option value="screen-9-document-vault">Screen 9: Document Vault & Storage</option>
              <option value="screen-10-agreement-workspace">Screen 10: Agreement Workspace & Editor</option>
              <option value="screen-11-advocate-workspace">Screen 11: Advocate Review Workspace</option>
              <option value="screen-12-rent-records">Screen 12: Rent Records Ledger</option>
              <option value="screen-13-collaboration">Screen 13: Collaboration & Invites</option>
              <option value="screen-14-notifications">Screen 14: In-App Notifications</option>
              <option value="screen-15-admin">Screen 15: Administration Portal</option>
            </optgroup>
            <optgroup label="Design System">
              <option value="screen-16-design-system">Screen 16: Design Tokens & UX States</option>
            </optgroup>
          </select>
        </div>

        {/* Development Demo Switchers */}
        <div className="flex items-center gap-3">
          {/* User demo switcher (Tenant, Landlord, Advocate only - Admin role excluded) */}
          {onSelectRole && (
            <div className="hidden lg:flex items-center gap-1 bg-[#24312E] p-1 rounded-lg border border-gray-700 text-xs">
              <span className="text-gray-400 px-1 text-[11px]">Role:</span>
              {['tenant', 'landlord', 'advocate'].map((role) => (
                <button
                  key={role}
                  onClick={() => onSelectRole(role)}
                  className={`px-2 py-0.5 rounded capitalize font-medium transition-colors ${
                    currentRole === role
                      ? 'bg-[#245D51] text-white shadow-xs'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}

          {/* Viewport switchers */}
          <div className="flex items-center gap-1 bg-[#24312E] p-1 rounded-lg border border-gray-700">
            <button
              onClick={() => onSelectViewport('desktop')}
              title="Responsive Desktop (100%)"
              className={`p-1.5 rounded transition-colors ${
                currentViewport === 'desktop'
                  ? 'bg-[#245D51] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onSelectViewport('tablet')}
              title="Tablet Frame (768px)"
              className={`p-1.5 rounded transition-colors ${
                currentViewport === 'tablet'
                  ? 'bg-[#245D51] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onSelectViewport('mobile')}
              title="Mobile Frame (390px)"
              className={`p-1.5 rounded transition-colors ${
                currentViewport === 'mobile'
                  ? 'bg-[#245D51] text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
