import React from 'react';
import { 
  Building, Plus, FileText, Send, CheckCircle2, 
  ArrowRight, Users, Calendar, AlertCircle
} from 'lucide-react';
import { AppSidebar } from '../components/Navigation';

export default function LandlordDashboardScreen({ 
  data, 
  onNavigate, 
  currentRole, 
  onSwitchRole 
}) {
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
              <span className="text-xs text-text-secondary">Rajasthan Multi-Property Registry</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-text-primary">
              Property &amp; Tenancy Overview
            </h1>
            <p className="text-xs text-text-secondary">
              3 Units Registered • 2 Active Tenancies • 1 Draft Pending Review
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => onNavigate('screen-7-create-wizard')}
              className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>New Tenancy Draft</span>
            </button>
            <button
              onClick={() => onNavigate('screen-6-property-details')}
              className="px-3.5 py-2 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Building className="w-3.5 h-3.5" />
              <span>Add Property</span>
            </button>
          </div>
        </div>

        {/* 3 Properties Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {data.landlordProperties.map((prop) => (
            <div key={prop.id} className="bg-surface p-5 rounded-xl border border-surface-border shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    prop.status === 'Occupied' 
                      ? 'bg-brand-light text-brand-primary' 
                      : 'bg-accent-warm-light text-accent-warm'
                  }`}>
                    {prop.status}
                  </span>
                  <span className="font-serif text-sm font-bold text-brand-primary numeral-tabular">
                    ₹{prop.rent.toLocaleString('en-IN')}/mo
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary">{prop.name}</h3>
                  <p className="text-[11px] text-text-secondary">{prop.locality}, {prop.city} • PIN {prop.pin}</p>
                </div>
                <div className="pt-2 border-t border-surface-border text-[11px] space-y-1 text-text-secondary">
                  <div className="flex justify-between">
                    <span>Tenant:</span>
                    <span className="font-semibold text-text-primary">{prop.tenantName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Agreement:</span>
                    <span className="text-brand-secondary font-medium">{prop.agreementStatus}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  onClick={() => onNavigate('screen-8-tenancy-overview')}
                  className="w-full py-1.5 bg-surface-subtle hover:bg-brand-light hover:text-brand-primary rounded text-xs font-semibold text-text-primary transition-colors flex items-center justify-center gap-1"
                >
                  <span>Manage Tenancy</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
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
                className="text-xs text-brand-secondary font-bold hover:underline"
              >
                View Full Ledger →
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
                  <p className="text-[11px] text-text-secondary mt-0.5">December 2024 • ₹28,500 (UPI Ref: 4341908291)</p>
                </div>
                <button
                  onClick={() => alert('Payment acknowledged.')}
                  className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs"
                >
                  Acknowledge Receipt
                </button>
              </div>

              <div className="p-3 bg-surface-subtle rounded-lg border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text-primary">Plot 12, Mansarovar Villa</span>
                    <span className="text-[10px] bg-brand-light text-brand-primary px-1.5 py-0.5 rounded font-bold">
                      Priya Singhal
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary mt-0.5">December 2024 • ₹34,000 (NEFT Ref: SBIN902181)</p>
                </div>
                <button
                  onClick={() => alert('Payment acknowledged.')}
                  className="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-dark text-white rounded font-medium text-xs self-start sm:self-auto shrink-0 shadow-2xs"
                >
                  Acknowledge Receipt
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
              <Send className="w-3.5 h-3.5" />
              <span>Send Document Request</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

