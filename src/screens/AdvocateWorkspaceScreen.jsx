import React, { useState } from 'react';
import { ArrowLeft, Gavel, CheckCircle2, AlertCircle, FileText, Send, Check } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { advocateService } from '../services/advocateService';
import { useAuth } from '../context/AuthContext';

export default function AdvocateWorkspaceScreen({ 
  data, 
  onNavigate, 
  currentRole, 
  onSwitchRole, 
  onOpenApproveModal,
  onOpenFilePreview
}) {
  const { currentUser, isAdvocateVerified } = useAuth();
  const [selectedCase, setSelectedCase] = useState(data.advocateQueue[0]);
  const [feedback, setFeedback] = useState('');
  const [legalNotes, setLegalNotes] = useState(
    'Draft clauses 1 through 12 reviewed. Standard Rajasthan tenancy format followed. Rent amount and security deposit accurately documented. Approved for delivery.'
  );

  const advocateName = currentUser?.displayName || 'Adv. Rajeshwar Singh';
  const barRegNo = 'R/1429/2012 (Jaipur)';

  const handleRequestChanges = async () => {
    try {
      await advocateService.requestChanges(selectedCase.id, legalNotes);
      setFeedback('Changes and annotations sent to draft author.');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert('Unable to request changes: ' + err.message);
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-11-advocate-workspace" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <Gavel className="w-5 h-5 text-brand-primary" />
                  <h1 className="font-serif text-2xl font-bold text-text-primary">Advocate Review Workspace</h1>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">Independent Rajasthan Bar Council Verified Review Queue</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="text-right text-xs">
                <span className="font-bold text-text-primary block">{advocateName}</span>
                <span className="text-[11px] text-brand-secondary">Bar Reg: {barRegNo}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-brand-light text-brand-primary flex items-center justify-center font-bold text-xs">
                {advocateName.split(' ').map(n => n[0]).slice(0, 2).join('')}
              </div>
            </div>
          </div>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Active Assigned Case Card */}
          <div className="bg-surface-subtle p-4 rounded-xl border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Assigned Tenancy Case</span>
              <h3 className="font-serif text-lg font-bold text-text-primary">{selectedCase.premises}</h3>
              <p className="text-text-secondary mt-0.5">Lessor: {selectedCase.lessor} • Lessee: {selectedCase.lessee} • {selectedCase.term}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRequestChanges}
                className="px-3.5 py-2 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-lg font-semibold"
              >
                Request Changes
              </button>
              <button
                onClick={onOpenApproveModal}
                className="px-4 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg font-semibold shadow-xs"
              >
                Approve for Delivery
              </button>
            </div>
          </div>

          {/* Human Verification Standard Banner */}
          <div className="p-3 bg-brand-light rounded-xl border border-brand-primary/20 flex items-start gap-2.5 text-xs text-brand-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Human Verification Standard:</strong> Approvals in this workspace are verified by licensed advocates and are never generated automatically by algorithms. Review each clause carefully before signing off.
            </p>
          </div>

          {/* Clause Inspection List */}
          <div className="space-y-3 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Clause Inspection &amp; Annotation</h3>

            <div className="p-4 bg-surface rounded-xl border border-surface-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary">Clause 1: Demised Premises Identification</span>
                <span className="text-brand-secondary font-bold flex items-center gap-1 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Premises clearly specified as Flat 402, 4th Floor, Royal Palms Apartments, Bhagwan Das Road, C-Scheme, Jaipur (PIN 302001). Municipal boundaries verified.
              </p>
            </div>

            <div className="p-4 bg-surface rounded-xl border border-surface-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary">Clause 2: Duration, Renewal &amp; Notice</span>
                <span className="text-brand-secondary font-bold flex items-center gap-1 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Standard 11-month lease (01 Aug 2024 to 30 Jun 2025). 1-month written notice period before vacating. Compliant with Rajasthan residential norms.
              </p>
            </div>

            <div className="p-4 bg-surface rounded-xl border border-surface-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary">Clause 4: Security Deposit Refund &amp; Deduction Boundaries</span>
                <span className="text-brand-secondary font-bold flex items-center gap-1 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Security deposit recorded as ₹57,000 (2 months rent equivalent). Specific clause excludes ordinary wear-and-tear from deductions, requiring refund within 15 days of handover.
              </p>
            </div>

            <div className="p-4 bg-surface rounded-xl border border-surface-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary">Clause 8: Rajasthan Stamp Duty Notice</span>
                <span className="text-brand-secondary font-bold flex items-center gap-1 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Includes explicit statutory disclosure that the draft requires formal execution on Rajasthan non-judicial stamp paper or e-stamp certificate prior to legal validity.
              </p>
            </div>
          </div>

          {/* Legal notes */}
          <div className="space-y-2 text-xs">
            <label className="block font-bold text-text-primary">Advocate Legal Notes / Endorsement</label>
            <textarea
              rows="3"
              value={legalNotes}
              onChange={(e) => setLegalNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-surface-border text-xs">
            <span className="text-text-secondary">Assigned via Rajasthan Bar Advocate Network</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRequestChanges}
                className="px-4 py-2 border border-surface-border rounded-lg text-text-primary font-semibold hover:bg-surface-subtle"
              >
                Request Changes
              </button>
              <button
                onClick={onOpenApproveModal}
                className="px-5 py-2 bg-brand-primary text-white rounded-lg font-semibold hover:bg-brand-dark shadow-xs"
              >
                Sign &amp; Approve Draft
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
