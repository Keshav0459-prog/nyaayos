import React from 'react';
import { 
  Building, Calendar, CreditCard, Wallet, FileText, CheckCircle2, 
  Upload, Camera, ArrowRight, Eye, Info, Clock, AlertCircle, ShieldCheck
} from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function TenantDashboardScreen({ 
  data, 
  onNavigate, 
  currentRole, 
  onSwitchRole, 
  onOpenRecordPayment, 
  onOpenUploadDoc,
  onOpenFilePreview
}) {
  const tenancy = data?.activeTenant?.tenancy || {
    propertyName: 'Flat 402, Royal Palms',
    propertyAddress: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001',
    monthlyRent: 18500,
    securityDeposit: 37000,
    depositMonths: 2,
    agreementStatus: 'Verified & Active',
    advocateName: 'Adv. Rajeshwar Singh (R/1429/2012)'
  };

  const currentDateString = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-4-tenant-dashboard" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
        {/* Rajasthan Tenancy Portal Authority Banner */}
        <div className="w-full bg-emerald-50/90 border border-emerald-200/90 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-emerald-950 gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase tracking-wider text-emerald-900 text-[11px]">
                Registered Tenancy #RJ-JPR-2025-402
              </span>
              <span className="text-emerald-300 hidden sm:inline">•</span>
              <span className="text-emerald-800 text-[11px]">
                Protected under Rajasthan Rent Control Act, 2001 (Section 22). Cryptographically sealed audit log.
              </span>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-100/90 text-emerald-800 px-2.5 py-0.5 rounded font-bold uppercase inline-flex items-center gap-1 shrink-0 border border-emerald-300 self-start sm:self-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
            Enforceable Status
          </span>
        </div>

        {/* Welcome context header */}
        <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-surface-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                Tenant Workspace
              </span>
              <span className="text-xs text-text-secondary flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-brand-secondary" />
                {currentDateString}
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary">
              Welcome back, {data?.activeTenant?.name || 'Arjun'}
            </h1>
            <p className="text-xs text-text-secondary">
              {tenancy.propertyAddress || 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={onOpenRecordPayment}
              className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Record Rent Payment</span>
            </button>
            <button
              onClick={() => onNavigate('screen-10-agreement-workspace')}
              className="px-3.5 py-2 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Agreement Draft</span>
            </button>
          </div>
        </div>

        {/* 4 Metric / Record Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Card 1 */}
          <div className="bg-surface p-4 sm:p-5 rounded-xl border border-surface-border shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Agreed Rent</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                ₹{(tenancy.monthlyRent || 18500).toLocaleString('en-IN')}
              </span>
              <span className="text-text-secondary">/ mo</span>
            </div>
            <span className="text-[11px] text-brand-secondary font-semibold block">
              Due 5th of each month
            </span>
          </div>

          {/* Card 2 */}
          <div className="bg-surface p-4 sm:p-5 rounded-xl border border-surface-border shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Security Deposit (Record)</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                ₹{(tenancy.securityDeposit || 37000).toLocaleString('en-IN')}
              </span>
              <span className="text-text-secondary font-medium">({tenancy.depositMonths || 2} Months)</span>
            </div>
            <span className="text-[10px] text-text-secondary block">
              Direct Tenant-to-Owner • Zero escrow custody
            </span>
          </div>

          {/* Card 3 */}
          <div className="bg-surface p-4 sm:p-5 rounded-xl border border-surface-border shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Agreement Status</span>
            <div className="my-1.5">
              <span className="text-xs font-bold text-brand-primary bg-brand-light px-2.5 py-0.5 rounded-full inline-block">
                {tenancy.agreementStatus || 'Active & Registered'}
              </span>
            </div>
            <span className="text-[11px] text-text-secondary block truncate">
              {tenancy.advocateName || 'Adv. Rajeshwar Singh'}
            </span>
          </div>

          {/* Card 4 */}
          <div className="bg-surface p-4 sm:p-5 rounded-xl border border-surface-border shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Private Vault Files</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                {data?.vaultDocuments?.length || 3}
              </span>
              <span className="text-text-secondary">Files organized</span>
            </div>
            <span className="text-[11px] text-brand-secondary font-semibold block">
              Encrypted cloud storage
            </span>
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Premises & Lessor details */}
            <div className="bg-surface rounded-xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-surface-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-light text-brand-primary flex items-center justify-center font-serif font-bold text-sm">
                    RM
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Landlord / Owner</span>
                    <h3 className="font-serif text-lg font-bold text-text-primary">{tenancy.landlord.name}</h3>
                  </div>
                </div>
                <div className="text-xs text-text-secondary sm:text-right">
                  <span className="block text-[11px]">Direct Payment Account (Self-Reported):</span>
                  <span className="font-semibold text-text-primary">{tenancy.landlord.upi}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Premises Address</span>
                  <p className="font-bold text-text-primary mt-0.5">{tenancy.propertyName}</p>
                  <span className="text-[11px] text-text-secondary">C-Scheme, Jaipur • PIN {tenancy.pinCode}</span>
                </div>
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Lease Duration</span>
                  <p className="font-bold text-text-primary mt-0.5">11-Month Term</p>
                  <span className="text-[11px] text-text-secondary">{tenancy.term}</span>
                </div>
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Renewal Notice</span>
                  <p className="font-bold text-text-primary mt-0.5">1 Month Prior</p>
                  <span className="text-[11px] text-text-secondary">Written communication</span>
                </div>
              </div>
            </div>

            {/* Pending Tenancy Obligations */}
            <div className="bg-surface rounded-xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-surface-border">
                <h3 className="font-bold text-sm text-text-primary flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-brand-primary" />
                  Pending Tenancy Obligations
                </h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-accent-warm-light text-accent-warm rounded-full">
                  2 Action Items
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="font-bold text-text-primary block">Upload Move-in Handover Photos</span>
                    <p className="text-[11px] text-text-secondary">
                      Capture baseline visual condition of the premises to safeguard your security deposit at move-out.
                    </p>
                  </div>
                  <button
                    onClick={onOpenUploadDoc}
                    className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs"
                  >
                    Upload File
                  </button>
                </div>

                <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="font-bold text-text-primary block">Acknowledge Electricity Baseline Reading</span>
                    <p className="text-[11px] text-text-secondary">
                      Initial baseline recorded at move-in: 4,120 kWh on 01 Aug 2024. Confirm initial reading.
                    </p>
                  </div>
                  <button
                    onClick={() => alert('Electricity baseline reading acknowledged.')}
                    className="px-3.5 py-1.5 bg-surface hover:bg-surface-subtle border border-surface-border text-brand-secondary rounded font-medium text-xs self-start sm:self-auto shrink-0"
                  >
                    Acknowledge
                  </button>
                </div>
              </div>
            </div>

            {/* Rent Records Ledger Preview */}
            <div className="bg-surface rounded-xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-surface-border">
                <div>
                  <h3 className="font-serif text-lg font-bold text-text-primary">User-Recorded Rent Ledger</h3>
                  <p className="text-xs text-text-secondary">Self-reported entries for personal record-keeping. Not a banking gateway.</p>
                </div>
                <button
                  onClick={() => onNavigate('screen-12-rent-records')}
                  className="text-xs text-brand-secondary font-bold hover:underline self-start sm:self-auto"
                >
                  View Full Ledger →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px] tracking-wider border-y border-surface-border">
                    <tr>
                      <th className="py-2.5 px-3">Billing Period</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3 text-right">Amount (Recorded)</th>
                      <th className="py-2.5 px-3">Date Paid</th>
                      <th className="py-2.5 px-3">Mode &amp; Ref</th>
                      <th className="py-2.5 px-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {data.rentRecords.slice(0, 3).map((record) => (
                      <tr key={record.id} className="hover:bg-surface-subtle/50 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-text-primary">{record.period}</td>
                        <td className="py-2.5 px-3 text-text-secondary">{record.dueDate}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-text-primary numeral-tabular">
                          ₹{record.amountPaid.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-text-secondary">{record.datePaid}</td>
                        <td className="py-2.5 px-3 text-text-secondary">{record.mode} • {record.reference}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => onOpenFilePreview({ name: record.receiptFile, category: 'Rent Receipt' })}
                            className="text-brand-secondary font-bold hover:underline"
                          >
                            View Slip
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Document Vault quick view */}
            <div className="bg-surface rounded-xl p-5 border border-surface-border shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-surface-border">
                <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Document Vault</h3>
                <span className="text-[10px] bg-brand-light text-brand-primary font-bold px-2 py-0.5 rounded-full">
                  {data.vaultDocuments.length} Files
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {data.vaultDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => onOpenFilePreview(doc)}
                    className="p-2.5 rounded-lg bg-surface-subtle hover:bg-brand-light/30 transition-colors flex items-center justify-between cursor-pointer border border-surface-border"
                  >
                    <div className="overflow-hidden pr-2">
                      <span className="font-semibold text-text-primary block truncate">{doc.name}</span>
                      <span className="text-[10px] text-text-secondary block">{doc.category}</span>
                    </div>
                    <Eye className="w-3.5 h-3.5 text-brand-secondary shrink-0" />
                  </div>
                ))}
              </div>
              <button
                onClick={() => onNavigate('screen-9-document-vault')}
                className="w-full py-2 text-center text-xs font-semibold text-brand-primary bg-surface-subtle hover:bg-brand-light rounded-lg transition-colors"
              >
                Open Full Vault →
              </button>
            </div>

            {/* Activity Stream */}
            <div className="bg-surface rounded-xl p-5 border border-surface-border shadow-xs space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Recent Tenancy Activity</h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-brand-primary mt-1 shrink-0"></span>
                  <div>
                    <span className="font-bold text-text-primary block">Payment Logged</span>
                    <span className="text-[11px] text-text-secondary">December 2024 payment note recorded (₹28,500).</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-brand-secondary mt-1 shrink-0"></span>
                  <div>
                    <span className="font-bold text-text-primary block">Advocate Review Completed</span>
                    <span className="text-[11px] text-text-secondary">Draft approved by Adv. Rajeshwar Singh (Jaipur).</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-gray-400 mt-1 shrink-0"></span>
                  <div>
                    <span className="font-bold text-text-primary block">Document Uploaded</span>
                    <span className="text-[11px] text-text-secondary">Electricity Baseline Note added to private vault.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Advocate Support Prompt */}
            <div className="bg-surface-subtle rounded-xl p-5 border border-surface-border space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase text-brand-secondary block tracking-wider">Independent Legal Network</span>
              <h4 className="font-bold text-text-primary text-sm">Need Legal Agreement Support?</h4>
              <p className="text-text-secondary text-[11px] leading-relaxed">
                Connect directly with independent advocates in Rajasthan for customized tenancy review and consultation.
              </p>
              <button
                onClick={() => alert('Connecting to Rajasthan Advocate Registry...')}
                className="w-full mt-1 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg font-semibold text-xs transition-colors"
              >
                Find an Advocate in Jaipur
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

