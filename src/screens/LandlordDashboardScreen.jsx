import React from 'react';
import { 
  Building, Plus, FileText, Send, CheckCircle2, 
  ArrowRight, Users, Calendar, AlertCircle, MapPin, ShieldCheck 
} from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function LandlordDashboardScreen({ 
  data = {}, 
  onNavigate, 
  currentRole, 
  onSwitchRole 
}) {
  const properties = Array.isArray(data?.landlordProperties) && data.landlordProperties.length > 0 
    ? data.landlordProperties 
    : [
        {
          id: 'prop-demo-1',
          name: 'Flat 402, Royal Palms',
          address: 'Flat 402, Royal Palms, C-Scheme, Ashok Nagar',
          city: 'Jaipur',
          pincode: '302001',
          monthlyRent: 18500,
          status: 'Occupied',
          currentTenantName: 'Arjun Sharma',
          agreementStatus: 'Under Advocate Review'
        },
        {
          id: 'prop-demo-2',
          name: 'Villa 12, Malviya Nagar',
          address: 'Villa 12, Sector 4, Malviya Nagar',
          city: 'Jaipur',
          pincode: '302017',
          monthlyRent: 32000,
          status: 'Vacant',
          currentTenantName: 'None',
          agreementStatus: 'Available for Lease'
        }
      ];

  const currentDateString = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-5-landlord-dashboard" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl w-full">
        {/* Top Header */}
        <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-surface-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full">
                Owner Workspace
              </span>
              <span className="text-xs text-text-secondary flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Rajasthan Property Registry • {currentDateString}</span>
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary">
              Property &amp; Tenancy Overview
            </h1>
            <p className="text-xs text-text-secondary">
              {properties.length} Example units • Not registered or legally verified
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => onNavigate('screen-7-create-wizard')}
              className="px-4 py-2 bg-brand-primary hover:bg-brand-dark active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Tenancy Draft</span>
            </button>
            <button
              onClick={() => onNavigate('screen-6-property-details')}
              className="px-3.5 py-2 bg-surface hover:bg-surface-subtle active:scale-[0.98] border border-surface-border text-text-primary rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <Building className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Property</span>
            </button>
          </div>
        </div>

        {/* Properties Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {properties.map((prop) => {
            const rent = Number(prop.monthlyRent || prop.rent || 18500);
            const address = prop.address || prop.locality || `${prop.city || 'Jaipur'}, Rajasthan`;
            const pincode = prop.pincode || prop.pin || '302001';
            const tenant = prop.currentTenantName || prop.tenantName || 'Arjun Sharma';
            const status = prop.status || 'Occupied';
            const agreement = prop.agreementStatus || (prop.activeTenancyId ? 'Active Tenancy' : 'Under Review');

            return (
              <div 
                key={prop.id || prop.propertyId} 
                className="bg-surface p-5 rounded-2xl border border-surface-border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between group"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full tracking-wider ${
                      status === 'Occupied' 
                        ? 'bg-brand-light text-brand-primary border border-brand-primary/20' 
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {status}
                    </span>
                    <span className="font-serif text-base font-bold text-brand-primary numeral-tabular">
                      ₹{rent.toLocaleString('en-IN')}<span className="text-xs font-normal text-text-secondary">/mo</span>
                    </span>
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base text-text-primary group-hover:text-brand-primary transition-colors">
                      {prop.name}
                    </h3>
                    <p className="text-[11px] text-text-secondary flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-secondary shrink-0" aria-hidden="true" />
                      <span className="truncate">{address} • PIN {pincode}</span>
                    </p>
                  </div>
                  <div className="pt-3 border-t border-surface-border text-[11px] space-y-1.5 text-text-secondary">
                    <div className="flex justify-between items-center">
                      <span>Assigned Tenant:</span>
                      <span className="font-semibold text-text-primary">{tenant}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Status:</span>
                      <span className="text-brand-secondary font-semibold">{agreement}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-surface-border/60">
                  <button
                    onClick={() => onNavigate('screen-8-tenancy-overview')}
                    className="w-full py-2 bg-surface-subtle hover:bg-brand-light hover:text-brand-primary rounded-xl text-xs font-semibold text-text-primary transition-all flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <span>Manage Tenancy</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Items & Payment Confirmations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-surface rounded-xl p-5 sm:p-6 border border-surface-border shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-surface-border">
              <div>
                <h3 className="font-serif text-lg font-bold text-text-primary">Tenancy Rent Record Confirmations</h3>
                <p className="text-xs text-text-secondary">Acknowledge monthly payment slips logged by your tenants.</p>
              </div>
              <button
                onClick={() => onNavigate('screen-12-rent-records')}
                className="text-xs text-brand-secondary font-bold hover:underline flex items-center gap-1"
              >
                <span>View Full Ledger</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text-primary">Flat 402, Royal Palms</span>
                    <span className="text-[10px] bg-brand-light text-brand-primary px-1.5 py-0.5 rounded font-bold">
                      Arjun Sharma
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary mt-0.5">January 2025 • ₹18,500 (UPI Ref: UPI/500412891024/HDFC)</p>
                </div>
                <button
                  onClick={() => alert('Demo record only. No payment was verified or confirmed.')}
                  className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Demo record</span>
                </button>
              </div>

              <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text-primary">Flat 402, Royal Palms</span>
                    <span className="text-[10px] bg-brand-light text-brand-primary px-1.5 py-0.5 rounded font-bold">
                      Arjun Sharma
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary mt-0.5">December 2024 • ₹18,500 (NEFT Ref: NEFT/N12058190248/SBI)</p>
                </div>
                <button
                  onClick={() => alert('Demo record only. No payment was verified or confirmed.')}
                  className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Demo record</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-surface rounded-xl p-5 border border-surface-border shadow-xs space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Document Requests</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Request tenant identification documents, police verification receipts, or utility meter readings directly.
            </p>
            <button
              onClick={() => alert('Opening Document Request Form...')}
              className="w-full py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send Document Request</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}


