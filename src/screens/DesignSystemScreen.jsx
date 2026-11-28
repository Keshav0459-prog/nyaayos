import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function DesignSystemScreen({ onNavigate, currentRole, onSwitchRole }) {
  const [focusInput, setFocusInput] = useState('Active focus input');
  const [filledInput, setFilledInput] = useState('Arjun Sharma, Jaipur');
  const [errorInput, setErrorInput] = useState('invalid-email@');

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-16-design-system" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-8 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-baseline gap-2">
                  <h1 className="font-serif text-2xl font-bold text-text-primary">NyaayOS Global Design System</h1>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded">
                    Tokens &amp; States
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">Component standards, typography rules, color tokens, and 8 UX form states.</p>
              </div>
            </div>
          </div>

          {/* 1. Color Palette Tokens */}
          <div className="space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">1. Color Palette Tokens</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-surface-border bg-canvas">
                <span className="font-bold text-text-primary block">Canvas</span>
                <span className="text-[10px] text-text-secondary">#F7F7F4</span>
              </div>
              <div className="p-3.5 rounded-xl border border-surface-border bg-surface">
                <span className="font-bold text-text-primary block">Surface</span>
                <span className="text-[10px] text-text-secondary">#FFFFFF</span>
              </div>
              <div className="p-3.5 rounded-xl text-white bg-brand-dark">
                <span className="font-bold block">Brand Dark</span>
                <span className="text-[10px] opacity-80">#02453A</span>
              </div>
              <div className="p-3.5 rounded-xl text-white bg-brand-primary">
                <span className="font-bold block">Brand Primary</span>
                <span className="text-[10px] opacity-80">#245D51</span>
              </div>
              <div className="p-3.5 rounded-xl text-white bg-brand-secondary">
                <span className="font-bold block">Rajasthan Sage</span>
                <span className="text-[10px] opacity-80">#397C6B</span>
              </div>
              <div className="p-3.5 rounded-xl text-white bg-accent-warm">
                <span className="font-bold block">Jaipur Sandstone</span>
                <span className="text-[10px] opacity-80">#C38A53</span>
              </div>
            </div>
          </div>

          {/* 2. Typography Rules */}
          <div className="space-y-3 pt-2">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">2. Typography Scale</h3>
            <div className="space-y-3 p-4 bg-surface-subtle rounded-xl border border-surface-border">
              <div>
                <span className="text-[10px] text-brand-secondary font-bold uppercase tracking-wider block">Newsreader (Headings &amp; Editorial)</span>
                <h2 className="font-serif text-3xl font-normal text-text-primary mt-1">
                  Rental paperwork, without the usual confusion.
                </h2>
              </div>
              <div className="pt-2 border-t border-surface-border">
                <span className="text-[10px] text-brand-secondary font-bold uppercase tracking-wider block">Manrope (Product UI &amp; Tabular Figures)</span>
                <p className="font-sans text-xs text-text-secondary mt-1 leading-relaxed">
                  Clear, uncluttered SaaS layout with tabular numerals for financial and calendar records: <span className="font-bold text-text-primary numeral-tabular">₹28,500</span> due on <span className="font-bold text-text-primary numeral-tabular">05 Dec 2024</span>.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Form Validation States (Part C Requirements) */}
          <div className="space-y-4 pt-2">
            <div className="border-b border-surface-border pb-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">
                3. Interactive Form States (Part C Requirements)
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Default, Focus, Filled, Error, Loading, Success, Disabled, and Empty states.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              {/* Default */}
              <div className="space-y-1">
                <label className="font-bold text-text-primary block">1. Default State</label>
                <input
                  type="text"
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle"
                />
                <span className="text-[10px] text-text-secondary">Standard resting input.</span>
              </div>

              {/* Focus */}
              <div className="space-y-1">
                <label className="font-bold text-brand-primary block">2. Focus State</label>
                <input
                  type="text"
                  value={focusInput}
                  onChange={(e) => setFocusInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border-2 border-brand-primary bg-surface outline-none ring-1 ring-brand-primary"
                />
                <span className="text-[10px] text-brand-primary">Active focus outline.</span>
              </div>

              {/* Filled */}
              <div className="space-y-1">
                <label className="font-bold text-text-primary block">3. Filled State</label>
                <input
                  type="text"
                  value={filledInput}
                  onChange={(e) => setFilledInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface font-medium text-text-primary"
                />
                <span className="text-[10px] text-brand-secondary">User entered content.</span>
              </div>

              {/* Error */}
              <div className="space-y-1">
                <label className="font-bold text-red-600 block">4. Error State</label>
                <input
                  type="text"
                  value={errorInput}
                  onChange={(e) => setErrorInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border-2 border-red-500 bg-red-50 text-red-800"
                />
                <span className="text-[10px] text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Invalid email format.
                </span>
              </div>

              {/* Loading */}
              <div className="space-y-1">
                <label className="font-bold text-text-primary block">5. Loading State</label>
                <button
                  disabled
                  className="w-full py-2 px-3 rounded-lg bg-brand-primary text-white text-xs opacity-75 flex items-center justify-center gap-2 cursor-wait"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Demo state: draft review</span>
                </button>
                <span className="text-[10px] text-text-secondary">Asynchronous processing.</span>
              </div>

              {/* Success */}
              <div className="space-y-1">
                <label className="font-bold text-emerald-800 block">6. Success State</label>
                <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Demo state: approved</span>
                </div>
                <span className="text-[10px] text-emerald-700">Illustrative demo state only.</span>
              </div>

              {/* Disabled */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 block">7. Disabled State</label>
                <input
                  type="text"
                  value="Locked by advocate review"
                  disabled
                  className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-gray-100 text-gray-400 cursor-not-allowed"
                />
                <span className="text-[10px] text-gray-400">Non-editable field.</span>
              </div>

              {/* Empty state */}
              <div className="space-y-1">
                <label className="font-bold text-text-primary block">8. Empty State</label>
                <div className="p-2.5 bg-surface-subtle border border-dashed border-surface-border rounded-lg text-center text-[10px] text-text-secondary">
                  No active records found.
                </div>
                <span className="text-[10px] text-text-secondary">Zero data placeholder.</span>
              </div>
            </div>
          </div>

          {/* 4. Badges & Indicators */}
          <div className="space-y-3 pt-2 border-t border-surface-border">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">4. Badges &amp; Status Indicators</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-brand-light text-brand-primary font-bold text-[11px] uppercase">
                Available in Rajasthan
              </span>
              <span className="px-2.5 py-1 rounded-full bg-surface-subtle text-text-secondary font-bold text-[11px] uppercase">
                Coming Soon
              </span>
              <span className="px-2.5 py-1 rounded-full bg-brand-primary text-white font-bold text-[11px]">
                Demo review · unverified
              </span>
              <span className="px-2.5 py-1 rounded-full bg-accent-warm-light text-accent-warm font-bold text-[11px]">
                Action Needed
              </span>
              <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-bold text-[11px]">
                Restricted Admin
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}



