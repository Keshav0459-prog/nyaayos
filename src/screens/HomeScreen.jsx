import React from 'react';
import { 
  ShieldCheck, ArrowRight, Check, Clock, Home, FolderOpen, 
  Receipt, Camera, Bell, Users, Lock, Info, MapPin, Key, Building2,
  FileText
} from 'lucide-react';
import { PublicHeader } from '../components/Navigation';

export default function HomeScreen({ onNavigate }) {
  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col">
      <PublicHeader onNavigate={onNavigate} />

      {/* Hero Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-brand-light text-brand-primary px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="w-4 h-4 text-brand-primary" />
              <span>Digital Rental Documentation &amp; Tenancy Workspace</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-text-primary font-normal leading-[1.12] tracking-tight">
              Rental paperwork, <br className="hidden sm:inline" />
              <span className="italic text-brand-primary font-medium">without the usual confusion.</span>
            </h1>

            <p className="text-sm sm:base md:text-lg text-text-secondary max-w-2xl leading-relaxed">
              Organise tenancy details, manage important rental documents and keep accurate rental records together with NyaayOS. An independent digital workspace designed for tenants, landlords, and property managers in Rajasthan.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
              <button
                onClick={() => onNavigate('screen-4-tenant-dashboard')}
                className="px-6 py-3.5 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-semibold text-xs sm:text-sm transition-all shadow-sm hover:shadow active:scale-[0.98] inline-flex items-center gap-2"
              >
                <span>Explore Tenancy Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('screen-2-signin')}
                className="px-6 py-3.5 rounded-xl bg-surface hover:bg-surface-subtle text-brand-primary font-semibold text-xs sm:text-sm border border-surface-border transition-all active:scale-[0.98]"
              >
                <span>Sign In to Workspace</span>
              </button>
            </div>

            {/* Trust points */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-surface-border text-left">
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Territory</span>
                <span className="text-xs text-text-secondary">Rajasthan Exclusively</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Zero Escrow</span>
                <span className="text-xs text-text-secondary">Self-Reported Records</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Privacy</span>
                <span className="text-xs text-text-secondary">Document storage · Demo</span>
              </div>
              <div>
                <span className="text-[10px] sm:text-xs uppercase font-bold text-brand-secondary block tracking-wider">Human Review</span>
                <span className="text-xs text-text-secondary">Advocate review · Demo</span>
              </div>
            </div>
          </div>

          {/* Right Product Preview Card (Sample Record) */}
          <div className="lg:col-span-5">
            <div className="bg-surface rounded-2xl shadow-xl border border-surface-border p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 bg-surface-subtle p-3 rounded-lg border border-surface-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center">
                    <Home className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary block">NYAAYOS DOSSIER PREVIEW</span>
                    <h3 className="font-serif text-base font-bold text-text-primary">Flat 402, Royal Palms</h3>
                  </div>
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-light text-brand-primary rounded-full">
                  Sample Record
                </span>
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-surface-border flex justify-between items-center text-xs">
                <div>
                  <span className="text-text-secondary block">Monthly Rent (Recorded)</span>
                  <span className="font-serif text-xl font-bold text-brand-primary numeral-tabular">₹28,500</span>
                </div>
                <div className="text-right">
                  <span className="text-text-secondary block">Security Deposit (Record)</span>
                  <span className="font-serif text-base font-semibold text-text-primary numeral-tabular">₹57,000</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-surface-subtle">
                  <span className="flex items-center gap-1.5 text-text-primary font-medium">
                    <Check className="w-3.5 h-3.5 text-brand-secondary" />
                    Agreement Draft Prepared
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
                  </span>
                  <span className="text-brand-secondary font-bold text-[10px]">ORGANIZED</span>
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

      {/* Section 2: Four NyaayOS Modules (Bento Grid) */}
      <section id="modules" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto w-full border-t border-surface-border">
        <div className="mb-10 text-left max-w-3xl space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-secondary block">NyaayOS Suite</span>
          <h2 className="font-serif text-3xl sm:text-4xl text-text-primary font-medium">
            Workspaces Built for Everyday Clarity
          </h2>
          <p className="text-text-secondary text-xs sm:text-sm">
            Independent digital workspaces created to simplify personal documentation, record management, and agreement drafting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: NyaayOS Tenancy (ACTIVE) */}
          <div className="bg-surface rounded-2xl p-6 border-2 border-brand-primary shadow-md flex flex-col justify-between relative overflow-hidden group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-brand-primary text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-1 rounded-full">
                  AVAILABLE IN RAJASTHAN
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-text-primary">Tenancy Workspace</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                A preview of tools for organising rental documents and tenancy information. All records shown here are examples.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-primary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary" /> Agreement drafting templates</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary" /> Payment &amp; receipt tracker</li>
                <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-brand-secondary" /> Advocate review workspace · Demo</li>
              </ul>
            </div>
            <div className="pt-6">
              <button
                onClick={() => onNavigate('screen-4-tenant-dashboard')}
                className="w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-semibold transition-all shadow-xs active:scale-[0.98] flex items-center justify-center gap-1.5"
              >
                <span>Explore Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Card 2: Inheritance Vault (Coming Soon) */}
          <div className="bg-surface rounded-2xl p-6 border border-surface-border opacity-75 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-surface-subtle text-text-secondary flex items-center justify-center">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-surface-subtle text-text-secondary px-2.5 py-1 rounded-full">
                  COMING SOON
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Inheritance Vault</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  Organise information and documents for future will-preparation workflows.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-secondary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Asset register cataloging</li>
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Nominee document directories</li>
              </ul>
            </div>
            <div className="pt-6">
              <button disabled className="w-full py-2.5 px-4 rounded-lg bg-surface-subtle text-text-secondary text-xs font-medium cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>

          {/* Card 3: Gig Passport (Coming Soon) */}
          <div className="bg-surface rounded-2xl p-6 border border-surface-border opacity-75 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-surface-subtle text-text-secondary flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-surface-subtle text-text-secondary px-2.5 py-1 rounded-full">
                  COMING SOON
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Gig Passport</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  An upcoming income-profile and financial identity workspace for gig workers.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-secondary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Earnings profile aggregation</li>
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Structured landlord summaries</li>
              </ul>
            </div>
            <div className="pt-6">
              <button disabled className="w-full py-2.5 px-4 rounded-lg bg-surface-subtle text-text-secondary text-xs font-medium cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>

          {/* Card 4: Justice Filing (Coming Soon) */}
          <div className="bg-surface rounded-2xl p-6 border border-surface-border opacity-75 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-surface-subtle text-text-secondary flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-surface-subtle text-text-secondary px-2.5 py-1 rounded-full">
                  COMING SOON
                </span>
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-text-primary">Justice Filing</h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  An upcoming guided workspace for organising consumer complaint documentation.
                </p>
              </div>
              <ul className="text-xs space-y-1.5 text-text-secondary pt-2 border-t border-surface-border">
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Chronological grievance records</li>
                <li className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> Personal dossier assembly</li>
              </ul>
            </div>
            <div className="pt-6">
              <button disabled className="w-full py-2.5 px-4 rounded-lg bg-surface-subtle text-text-secondary text-xs font-medium cursor-not-allowed">
                Coming Soon
              </button>
            </div>
          </div>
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
              <p className="text-text-secondary leading-relaxed">Store lease drafts, KYC files, move-in condition photos, and meter reading notes in one vault.</p>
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
              <p className="text-text-secondary leading-relaxed">Structured clause templates for drafting clear rental agreements with standardized notice, deposit, and maintenance provisions.</p>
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

      {/* Institutional Disclaimer */}
      <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="bg-surface p-6 rounded-2xl border border-surface-border flex items-start gap-4">
          <Info className="w-6 h-6 text-brand-secondary shrink-0 mt-0.5" />
          <div className="text-xs text-text-secondary space-y-1.5 leading-relaxed">
            <h5 className="font-bold text-text-primary text-sm">Regulatory Notice &amp; Disclaimer</h5>
            <p>
              NyaayOS is an independent private technology platform for document preparation and information. It is not a law firm, escrow agent, or banking intermediary, and is not affiliated with any government department, court, or rent tribunal. Documents shown in this demo are examples and have not been reviewed by an advocate.
            </p>
            <p className="text-brand-secondary font-medium">Currently serving Rajasthan only. Security deposits and rent amounts displayed are strictly user-recorded values.</p>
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



