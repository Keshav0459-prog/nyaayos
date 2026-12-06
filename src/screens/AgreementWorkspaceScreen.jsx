import React from 'react';
import { ArrowLeft, Download, Gavel, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function AgreementWorkspaceScreen({ onNavigate, currentRole, onSwitchRole }) {
  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-10-agreement-workspace" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Agreement Workspace</h1>
                <p className="text-xs text-text-secondary mt-0.5">Rajasthan Standard 11-Month Residential Draft • Version 1.2</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled
                title="PDF export is unavailable in preview"
                className="px-3.5 py-2 border border-surface-border rounded-lg text-xs font-semibold text-text-secondary bg-surface-subtle cursor-not-allowed opacity-70 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Draft PDF (Unavailable in Preview)</span>
              </button>
              {(currentRole === 'advocate' || onSwitchRole) ? (
                <button
                  type="button"
                  onClick={() => { if (onSwitchRole) onSwitchRole('advocate'); onNavigate('screen-11-advocate-workspace'); }}
                  className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Advocate Review Workspace</span>
                </button>
              ) : (
                <span className="px-3.5 py-2 rounded-lg bg-surface-subtle border border-surface-border text-xs font-semibold text-text-secondary inline-flex items-center gap-1.5">
                  <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Advocate Review: Pending Assignment</span>
                </span>
              )}
            </div>
          </div>

          {/* 5-State Lifecycle Track */}
          <div className="bg-surface-subtle p-4 rounded-xl border border-surface-border space-y-2">
            <span className="text-[10px] font-bold uppercase text-text-secondary tracking-wider block">Draft Agreement Lifecycle</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="p-2.5 rounded bg-surface border border-surface-border text-center text-text-secondary">
                <span className="block font-bold text-text-primary">1. Draft</span>
                <span className="text-[10px]">Prepared</span>
              </div>
              <div className="p-2.5 rounded bg-surface border border-surface-border text-center text-text-secondary">
                <span className="block font-bold text-text-primary">2. Awaiting Review</span>
                <span className="text-[10px]">Submitted</span>
              </div>
              <div className="p-2.5 rounded bg-surface border border-surface-border text-center text-text-secondary">
                <span className="block font-bold text-text-primary">3. Under Review</span>
                <span className="text-[10px]">In Progress</span>
              </div>
              <div className="p-2.5 rounded bg-brand-primary text-white text-center font-bold shadow-xs">
                <span className="block">4. Awaiting human review</span>
                <span className="text-[10px] text-emerald-200">Demo status</span>
              </div>
              <div className="p-2.5 rounded bg-surface border border-surface-border text-center text-text-secondary opacity-60">
                <span className="block font-bold text-text-primary">5. Executed Uploaded</span>
                <span className="text-[10px]">Pending Signatures</span>
              </div>
            </div>
          </div>

          {/* Statutory Execution Notice */}
          <div className="p-3.5 bg-accent-warm-light rounded-xl border border-accent-warm/40 text-xs text-text-secondary flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-accent-warm shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Execution Notice:</strong> A document is not legally executed merely because a PDF draft was generated on NyaayOS. In Rajasthan, statutory tenancy enforcement requires formal execution on Rajasthan stamp paper or e-stamp certificate and physical execution by both parties with attestation.
            </p>
          </div>

          {/* 2 Column View: Customizable Clauses vs Formatted Legal Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-xs">
            {/* Left Clauses (6 cols) */}
            <div className="lg:col-span-6 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Customizable Draft Clauses</h3>

              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause 1: Demised Premises</span>
                  <span className="text-brand-secondary font-bold text-[10px] uppercase">Standard</span>
                </div>
                <p className="text-text-secondary leading-relaxed">
                  Flat No. 402, 4th Floor, Royal Palms Apartments, Bhagwan Das Road, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause 2: Term of Tenancy</span>
                  <span className="text-brand-secondary font-bold text-[10px] uppercase">11 Months</span>
                </div>
                <p className="text-text-secondary leading-relaxed">
                  Effective from 01 August 2024 to 30 June 2025. Subject to 1-month written notice prior to termination.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause 3: Monthly Rent</span>
                  <span className="text-brand-secondary font-bold text-[10px] uppercase">₹28,500</span>
                </div>
                <p className="text-text-secondary leading-relaxed">
                  Payable by Lessee to Lessor on or before the 5th of each calendar month via UPI/NEFT.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause 4: Recorded Security Deposit</span>
                  <span className="text-brand-secondary font-bold text-[10px] uppercase">₹57,000</span>
                </div>
                <p className="text-text-secondary leading-relaxed">
                  Section 22F information: default deposit is one month’s rent unless the agreement says otherwise. Refund within one month after vacating. Deductions only for amounts the tenant actually owes.
                </p>
              </div>
            </div>

            {/* Right Legal Render Preview (6 cols) */}
            <div className="lg:col-span-6 bg-surface-subtle p-6 rounded-xl border border-surface-border font-serif text-xs text-text-primary space-y-4">
              <div className="text-center pb-3 border-b border-surface-border space-y-1 font-sans">
                <span className="font-bold uppercase tracking-wider text-xs block text-brand-primary">Residential Tenancy Agreement</span>
                  <span className="text-[11px] text-text-secondary italic font-serif">Demo document preview · Not reviewed</span>
              </div>

              <p className="leading-relaxed text-[11px]">
                THIS TENANCY AGREEMENT is executed at Jaipur, Rajasthan, on this 1st day of August, 2024, by and between:
              </p>

              <p className="leading-relaxed text-[11px]">
                <strong>SHRI RAMESH CHANDRA MEHTA</strong>, residing at Jaipur, Rajasthan (hereinafter called the "LESSOR");
              </p>

              <p className="leading-relaxed text-[11px]">
                AND
              </p>

              <p className="leading-relaxed text-[11px]">
                <strong>SHRI ARJUN SHARMA</strong>, residing at Jaipur, Rajasthan (hereinafter called the "LESSEE").
              </p>

              <div className="p-3 bg-brand-light rounded border border-brand-primary/20 text-[10px] font-sans text-brand-primary">
                <span className="font-bold block">Demo sample · No advocate review:</span>
                The example review text is fictional. No approval or advocate endorsement has been issued.
              </div>

              <div className="pt-4 border-t border-surface-border flex justify-between text-[10px] text-text-secondary font-sans">
                <span>Page 1 of 4</span>
                <span>Draft Version 1.2</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}



