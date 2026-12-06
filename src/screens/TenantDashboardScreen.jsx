import React, { useEffect, useState } from 'react';
import {
  Building, Calendar, CreditCard, Wallet, FileText, CheckCircle2,
  Upload, Camera, ArrowRight, Eye, Info, Clock, AlertCircle, ShieldCheck,
  MapPin, Check, User, ShieldAlert
} from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest, formatPaise } from '../services/apiClient.js';

export default function TenantDashboardScreen({
  data = {},
  onNavigate,
  currentRole,
  onSwitchRole,
  onOpenRecordPayment,
  onOpenUploadDoc,
  onOpenFilePreview,
  onTenancyCreated
}) {
  const tenancy = data?.activeTenant?.tenancy;
  const [availableListings, setAvailableListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [cityFilter, setCityFilter] = useState('All');
  const [applyingId, setApplyingId] = useState('');
  const [applyError, setApplyError] = useState('');

  useEffect(() => {
    if (tenancy) return;
    let cancelled = false;
    setListingsLoading(true);
    apiRequest('/api/properties/available')
      .then((rows) => {
        if (!cancelled) setAvailableListings(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setAvailableListings([]);
      })
      .finally(() => {
        if (!cancelled) setListingsLoading(false);
      });
    return () => { cancelled = true; };
  }, [tenancy]);

  const handleApplyProperty = async (listingId) => {
    setApplyingId(listingId);
    setApplyError('');
    try {
      const result = await apiRequest('/api/properties/apply', {
        method: 'POST',
        body: JSON.stringify({ listingId })
      });
      if (result?.tenancy && onTenancyCreated) {
        onTenancyCreated(result.tenancy);
      }
    } catch (err) {
      setApplyError(err.message || 'Unable to submit tenancy application.');
    } finally {
      setApplyingId('');
    }
  };

  if (!tenancy) {
    const cities = ['All', ...Array.from(new Set(availableListings.map(l => l.city).filter(Boolean)))];
    const filtered = cityFilter === 'All'
      ? availableListings
      : availableListings.filter(l => l.city === cityFilter);

    return (
      <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
        <AppSidebar currentScreen="screen-4-tenant-dashboard" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-6xl w-full space-y-6">
          <div className="bg-surface rounded-[24px] border border-surface-border shadow-card-modern p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                Rent Shield Marketplace &bull; Rajasthan
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary">
                Available Properties in Rajasthan
              </h1>
              <p className="text-xs text-text-secondary max-w-xl">
                You don&apos;t have an active rented property linked yet. Browse available Rent Shield-ready flats below (1-month deposit rule u/s 22F, Schedule-D &amp; move-in condition report), or open the Dispute &amp; Deposit Clock if you are facing a deposit dispute elsewhere.
              </p>
            </div>
            <button
              onClick={() => onNavigate('screen-18-deposit-clock')}
              className="btn-tactile px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-2 shrink-0"
            >
              <ShieldAlert className="w-4 h-4 text-amber-700 relative -top-[0.5px]" />
              <span>Facing Deposit Fraud?</span>
            </button>
          </div>

          {applyError && (
            <div role="alert" className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800">
              {applyError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`btn-tactile px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${cityFilter === city
                  ? 'bg-brand-primary text-white border-brand-primary shadow-xs'
                  : 'bg-surface text-text-secondary border-surface-border hover:text-text-primary'
                  }`}
              >
                {city}
              </button>
            ))}
          </div>

          {listingsLoading ? (
            <div className="p-8 text-center text-xs text-text-secondary">Loading available Rajasthan properties...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filtered.map((prop) => (
                <div
                  key={prop.id}
                  className="bg-surface rounded-[22px] border border-surface-border shadow-card-modern p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
                          {prop.propertyType} &bull; {prop.city}
                        </span>
                        <h2 className="font-serif text-xl font-bold text-text-primary mt-0.5">{prop.name}</h2>
                        <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-secondary shrink-0" />
                          <span>{prop.address}, {prop.city} ({prop.pincode})</span>
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                        Available
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-surface-subtle p-3 rounded-[12px] border border-surface-border text-xs">
                      <div>
                        <span className="text-text-secondary block text-[11px]">Monthly Rent</span>
                        <span className="font-serif text-lg font-bold text-brand-primary numeral-tabular">
                          {formatPaise(prop.monthlyRentPaise)}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-secondary block text-[11px]">Deposit ({prop.depositRule})</span>
                        <span className="font-serif text-lg font-bold text-text-primary numeral-tabular">
                          {formatPaise(prop.securityDepositPaise)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(prop.highlights || []).map((tag) => (
                        <span key={tag} className="text-[10px] font-semibold bg-surface-subtle border border-surface-border text-text-primary px-2.5 py-1 rounded-full">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-surface-border flex items-center justify-between gap-3">
                    <span className="text-[11px] text-text-secondary">Owner: <strong className="text-text-primary">{prop.landlordName}</strong></span>
                    <button
                      type="button"
                      disabled={applyingId === prop.id}
                      onClick={() => handleApplyProperty(prop.id)}
                      className="btn-tactile px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <span>{applyingId === prop.id ? 'Creating Draft...' : 'Select & Start Sec 22B Draft'}</span>
                      <ArrowRight className="w-3.5 h-3.5 relative -top-[0.5px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  const landlordName = tenancy?.landlordName || tenancy?.landlord?.name || 'Ramesh Chandra Mehta';
  const landlordUpi = tenancy?.landlordUpi || tenancy?.landlord?.upi || 'rcmehta@sbi';
  const propertyName = tenancy?.propertyName || 'Flat 402, Royal Palms';
  const propertyAddress = tenancy?.propertyAddress || 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar, Jaipur, Rajasthan 302001';
  const pinCode = tenancy?.pinCode || tenancy?.pincode || '302001';
  const monthlyRent = Number.isSafeInteger(tenancy?.monthlyRentPaise) ? tenancy.monthlyRentPaise : 0;
  const securityDeposit = Number.isSafeInteger(tenancy?.securityDepositPaise) ? tenancy.securityDepositPaise : 0;
  const depositMonths = tenancy?.depositMonths || 1;
  const agreementStatus = tenancy?.agreementStatus || 'Demo draft · not filed';
  const advocateName = tenancy?.advocateName || 'Adv. Rajeshwar Singh';

  const vaultDocs = Array.isArray(data?.vaultDocuments) ? data.vaultDocuments : [];
  const rentRecs = Array.isArray(data?.rentRecords) ? data.rentRecords : [];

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

      <main id="main-content" className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
        {/* Rajasthan Tenancy Authority Status Banner */}
        <div className="w-full bg-emerald-50/90 border border-emerald-200/90 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-emerald-950 gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold uppercase tracking-wider text-emerald-900 text-[11px]">
                Sample tenancy record
              </span>
              <span className="text-emerald-300 hidden sm:inline">•</span>
              <span className="text-emerald-800 text-[11px]">
                Preview only. No registration, escrow, OTP, e-sign, or live advocate review is connected.
              </span>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-100/90 text-emerald-800 px-2.5 py-0.5 rounded font-bold uppercase inline-flex items-center gap-1 shrink-0 border border-emerald-300 self-start sm:self-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
            Preview Mode
          </span>
        </div>

        {/* Case Overview: Status, Next Action & Deadline */}
        <section aria-label="Case overview" className="bg-surface rounded-[22px] p-4 sm:p-5 border border-surface-border shadow-card-modern grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-surface-subtle p-3.5 rounded-xl border border-surface-border">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block">Case Status</span>
            <span className="font-bold text-sm text-text-primary mt-1 block">{agreementStatus}</span>
          </div>
          <div className="bg-surface-subtle p-3.5 rounded-xl border border-surface-border">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block">Next Action</span>
            <button
              type="button"
              onClick={() => onNavigate('screen-17-condition-report')}
              className="mt-1 text-left font-bold text-sm text-brand-primary hover:underline inline-flex items-center gap-1"
            >
              <span>Complete move-in condition log</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
          <div className="bg-surface-subtle p-3.5 rounded-xl border border-surface-border">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block">Refund Window (Info Only)</span>
            <span className="font-bold text-sm text-text-primary mt-1 block">One-month window after move-out (pending legal review)</span>
          </div>
        </section>

        {/* Welcome context header */}
        <div className="bg-surface rounded-[22px] p-5 sm:p-6 border border-surface-border shadow-card-modern flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                Tenant Workspace
              </span>
              <span className="text-xs text-text-secondary flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-brand-secondary" aria-hidden="true" />
                {currentDateString}
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary">
              Welcome back, {data?.activeTenant?.name || 'Arjun'}
            </h1>
            <p className="text-xs text-text-secondary flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-secondary shrink-0" aria-hidden="true" />
              <span>{propertyAddress}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={onOpenRecordPayment}
              className="btn-tactile px-4 py-2.5 bg-brand-primary hover:bg-brand-dark text-white rounded-xl text-xs font-bold shadow-card-modern flex items-center gap-2"
            >
              <CreditCard className="w-4 h-4 relative -top-[0.5px]" aria-hidden="true" />
              <span>Record Rent Payment</span>
            </button>
            <button
              onClick={() => onNavigate('screen-10-agreement-workspace')}
              className="btn-tactile px-4 py-2.5 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-text-secondary relative -top-[0.5px]" aria-hidden="true" />
              <span>View Agreement Draft</span>
            </button>
          </div>
        </div>

        {/* 4 Metric / Record Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Card 1 */}
          <div className="bg-surface p-5 rounded-2xl border border-surface-border shadow-2xs hover:shadow-xs transition-all space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Agreed Rent</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                {formatPaise(monthlyRent)}
              </span>
              <span className="text-text-secondary">/ mo</span>
            </div>
            <span className="text-[11px] text-brand-secondary font-semibold block">
              Due 5th of each month
            </span>
          </div>

          {/* Card 2 */}
          <div className="bg-surface p-5 rounded-2xl border border-surface-border shadow-2xs hover:shadow-xs transition-all space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Security Deposit (Record)</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                {formatPaise(securityDeposit)}
              </span>
              <span className="text-text-secondary font-medium">({depositMonths} Months)</span>
            </div>
            <span className="text-[10px] text-text-secondary block">
              Self-reported record; no money is held or transferred
            </span>
          </div>

          {/* Card 3 */}
          <div className="bg-surface p-5 rounded-2xl border border-surface-border shadow-2xs hover:shadow-xs transition-all space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Agreement Status</span>
            <div className="my-1.5">
              <span className="text-xs font-bold text-brand-primary bg-brand-light px-2.5 py-0.5 rounded-full inline-block border border-brand-primary/20">
                {agreementStatus}
              </span>
            </div>
            <span className="text-[11px] text-text-secondary block truncate font-medium">
              {advocateName}
            </span>
          </div>

          {/* Card 4 */}
          <div className="bg-surface p-5 rounded-2xl border border-surface-border shadow-2xs hover:shadow-xs transition-all space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block">Private Vault Files</span>
            <div className="flex items-baseline gap-1 my-1">
              <span className="font-serif text-2xl font-bold text-text-primary numeral-tabular">
                {vaultDocs.length}
              </span>
              <span className="text-text-secondary font-medium">Files organized</span>
            </div>
            <span className="text-[11px] text-brand-secondary font-semibold block">
              Demo document list · storage is not connected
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
                    {landlordName.split(' ').map(n => n[0]).slice(0, 2).join('')}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Landlord / Owner</span>
                    <h3 className="font-serif text-lg font-bold text-text-primary">{landlordName}</h3>
                  </div>
                </div>
                <div className="text-xs text-text-secondary sm:text-right">
                  <span className="block text-[11px]">Direct Payment Account (Self-Reported):</span>
                  <span className="font-semibold text-text-primary">{landlordUpi}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Premises Address</span>
                  <p className="font-bold text-text-primary mt-0.5">{propertyName}</p>
                  <span className="text-[11px] text-text-secondary">C-Scheme, Jaipur • PIN {pinCode}</span>
                </div>
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Lease Duration</span>
                  <p className="font-bold text-text-primary mt-0.5">11-Month Term</p>
                  <span className="text-[11px] text-text-secondary">{tenancy?.term || '11 Months Residential'}</span>
                </div>
                <div>
                  <span className="text-text-secondary uppercase text-[10px] font-bold block">Renewal Notice</span>
                  <p className="font-bold text-text-primary mt-0.5">1 Month Prior</p>
                  <span className="text-[11px] text-text-secondary">{tenancy?.noticePeriodDays || 30} Days Written Notice</span>
                </div>
              </div>
            </div>

            {/* Pending Tenancy Obligations */}
            <div className="bg-surface rounded-xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-surface-border">
                <h3 className="font-bold text-sm text-text-primary flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-brand-primary" aria-hidden="true" />
                  <span>Pending Tenancy Obligations</span>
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
                    className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload File</span>
                  </button>
                </div>

                <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="font-bold text-text-primary block">Acknowledge Electricity Baseline Reading</span>
                    <p className="text-[11px] text-text-secondary">
                      Initial baseline recorded at move-in: 4,120 kWh. Confirm initial meter reading.
                    </p>
                  </div>
                  <button
                    onClick={() => onNavigate('screen-17-condition-report')}
                    className="px-3.5 py-1.5 bg-surface hover:bg-surface-subtle border border-surface-border text-brand-secondary rounded font-medium text-xs self-start sm:self-auto shrink-0 flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Condition Report</span>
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
                  className="text-xs text-brand-secondary font-bold hover:underline self-start sm:self-auto flex items-center gap-1"
                >
                  <span>View Full Ledger</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {rentRecs.slice(0, 3).map((record) => {
                      const amountPaise = Number.isSafeInteger(record.amountPaise) ? record.amountPaise : 0;
                      const period = record.period || record.month || 'Current Month';
                      const dueDate = record.dueDate || '05th of Month';
                      const datePaid = record.datePaid || record.paymentDate || 'User-recorded';
                      const mode = record.mode || record.paymentMethod || 'UPI';
                      const ref = record.reference || record.transactionRef || 'Direct Transfer';

                      return (
                        <tr key={record.id} className="hover:bg-surface-subtle/50 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-text-primary">{period}</td>
                          <td className="py-2.5 px-3 text-text-secondary">{dueDate}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-text-primary numeral-tabular">
                            {formatPaise(amountPaise)}
                          </td>
                          <td className="py-2.5 px-3 text-text-secondary">{datePaid}</td>
                          <td className="py-2.5 px-3 text-text-secondary">{mode} • {ref}</td>
                        </tr>
                      );
                    })}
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
                  {vaultDocs.length} Files
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {vaultDocs.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => onOpenFilePreview(doc)}
                    className="p-2.5 rounded-lg bg-surface-subtle hover:bg-brand-light/30 transition-colors flex items-center justify-between cursor-pointer border border-surface-border"
                  >
                    <div className="overflow-hidden pr-2">
                      <span className="font-semibold text-text-primary block truncate">{doc.name}</span>
                      <span className="text-[10px] text-text-secondary block">{doc.category || 'Documentation'}</span>
                    </div>
                    <Eye className="w-3.5 h-3.5 text-brand-secondary shrink-0" aria-hidden="true" />
                  </div>
                ))}
              </div>
              <button
                onClick={() => onNavigate('screen-9-document-vault')}
                className="w-full py-2 text-center text-xs font-semibold text-brand-primary bg-surface-subtle hover:bg-brand-light rounded-lg transition-colors flex items-center justify-center gap-1"
              >
                <span>Open Full Vault</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
                    <span className="text-[11px] text-text-secondary">January 2025 rent payment recorded (₹18,500).</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-brand-secondary mt-1 shrink-0"></span>
                  <div>
                    <span className="font-bold text-text-primary block">Demo review example</span>
                    <span className="text-[11px] text-text-secondary">Sample data only; no reviewer is assigned.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-gray-400 mt-1 shrink-0"></span>
                  <div>
                    <span className="font-bold text-text-primary block">Document Uploaded</span>
                    <span className="text-[11px] text-text-secondary">JVVNL Electricity verification added to vault.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Advocate Support Prompt */}
            <div className="bg-surface-subtle rounded-xl p-5 border border-surface-border space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase text-brand-secondary block tracking-wider">Independent Legal Network</span>
              <h4 className="font-bold text-text-primary text-sm">Need Legal Agreement Support?</h4>
              <p className="text-text-secondary text-[11px] leading-relaxed">
                Advocate registry integration is not connected yet. You can prepare notice drafts and mediation logs in the preview workspace.
              </p>
              <button
                onClick={() => onNavigate('screen-20-legal-mediation')}
                className="w-full mt-1 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg font-semibold text-xs transition-colors"
              >
                Open Notice &amp; Mediation Preview
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


