import React, { useState } from 'react';
import { ArrowLeft, Gavel, CheckCircle2, AlertCircle, FileText, Send, Check, ShieldCheck, Scale, Eye } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { advocateService } from '../services/advocateService';
import { useAuth } from '../context/AuthContext';

export default function AdvocateWorkspaceScreen({ 
  data = {}, 
  onNavigate, 
  currentRole, 
  onSwitchRole, 
  onOpenApproveModal,
  onOpenFilePreview
}) {
  const { currentUser } = useAuth();

  const cases = Array.isArray(data?.advocateQueue) && data.advocateQueue.length > 0
    ? data.advocateQueue
    : [
        {
          id: 'case-jpr-402',
          tenancyId: 'tenancy-demo-402',
          premises: 'Flat 402, Royal Palms, C-Scheme, Jaipur',
          title: 'Flat 402, Royal Palms, C-Scheme, Jaipur',
          lessor: 'Ramesh Chandra Mehta',
          landlordName: 'Ramesh Chandra Mehta',
          lessee: 'Arjun Sharma',
          tenantName: 'Arjun Sharma',
          term: '11 Months (01 Feb 2025 – 01 Jan 2026)',
          status: 'awaiting_review',
          reviewNotes: 'Standard 11-month residential draft under Rajasthan Rent Control Act 2001.'
        }
      ];

  const [selectedCase, setSelectedCase] = useState(cases[0]);
  const [feedback, setFeedback] = useState('');
  const [legalNotes, setLegalNotes] = useState(
    'Demo notes only. No advocate review has taken place.'
  );

  const advocateName = currentUser?.displayName || 'Adv. Rajeshwar Singh';
  const barRegNo = currentUser?.barRegistrationNo || 'R/1429/2012 (Jaipur)';

  const premisesName = selectedCase?.premises || selectedCase?.title || 'Flat 402, Royal Palms, C-Scheme, Jaipur';
  const lessorName = selectedCase?.lessor || selectedCase?.landlordName || 'Ramesh Chandra Mehta';
  const lesseeName = selectedCase?.lessee || selectedCase?.tenantName || 'Arjun Sharma';
  const leaseTerm = selectedCase?.term || '11 Months Residential Term';

  const handleRequestChanges = async () => {
    try {
      if (selectedCase?.id) {
        await advocateService.requestChanges(selectedCase.id, legalNotes);
      }
      setFeedback('Changes and legal annotations sent to draft author.');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert('Unable to request changes: ' + err.message);
    }
  };

  const handleApproveCase = async () => {
    try {
      const caseId = selectedCase?.id || selectedCase?.tenancyId || 'case-jpr-402';
      await advocateService.approveCase(caseId, {
        uid: currentUser?.uid || 'demo-advocate-rajeshwar',
        name: advocateName,
        barReg: barRegNo
      }, legalNotes);
      setFeedback('Demo only: this sample was marked reviewed in the local preview. No advocate approval was issued.');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      alert('Unable to approve: ' + err.message);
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
              <button 
                onClick={() => onNavigate('screen-4-tenant-dashboard')} 
                className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary"
                aria-label="Back to tenant dashboard"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <Gavel className="w-5 h-5 text-brand-primary" aria-hidden="true" />
                  <h1 className="font-serif text-2xl font-bold text-text-primary">Advocate Review Workspace</h1>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">Demo review queue · No advocate verification is connected</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="text-right text-xs">
                <span className="font-bold text-text-primary block">{advocateName}</span>
                <span className="text-[11px] text-brand-secondary font-semibold">Bar Reg: {barRegNo}</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-brand-light text-brand-primary flex items-center justify-center font-bold text-xs">
                {advocateName.split(' ').map(n => n[0]).slice(0, 2).join('')}
              </div>
            </div>
          </div>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Active Assigned Case Card */}
          <div className="bg-surface-subtle p-5 rounded-2xl border border-surface-border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-brand-secondary tracking-wider block">Assigned Tenancy Case</span>
              <h3 className="font-serif text-xl font-bold text-text-primary mt-0.5">{premisesName}</h3>
              <p className="text-text-secondary mt-1">Lessor: <strong className="text-text-primary">{lessorName}</strong> • Lessee: <strong className="text-text-primary">{lesseeName}</strong> • {leaseTerm}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={handleRequestChanges}
                className="px-4 py-2.5 bg-surface hover:bg-surface-subtle border border-surface-border text-text-primary rounded-xl font-semibold active:scale-[0.98] transition-all shadow-2xs"
              >
                Request Changes
              </button>
              <button
                onClick={handleApproveCase}
                className="px-4 py-2.5 bg-brand-primary hover:bg-brand-dark text-white rounded-xl font-semibold shadow-xs flex items-center gap-2 active:scale-[0.98] transition-all"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Approve for Delivery</span>
              </button>
            </div>
          </div>

          {/* Human Verification Standard Banner */}
          <div className="p-4 bg-brand-light/80 rounded-2xl border border-brand-primary/20 flex items-start gap-3 text-xs text-brand-primary">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-brand-primary" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Demo workspace:</strong> This sample queue is not reviewed by an enrolled advocate. Buttons only change local example data; no approval is issued.
            </p>
          </div>

          {/* Clause Inspection List */}
          <div className="space-y-3.5 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Clause Inspection &amp; Legal Annotation</h3>

            <div className="p-4.5 bg-surface rounded-2xl border border-surface-border shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-xs">Clause 1: Demised Premises Identification</span>
                <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 text-[10px]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Example
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Example address shown for layout preview. No property or municipal verification has taken place.
              </p>
            </div>

            <div className="p-4.5 bg-surface rounded-2xl border border-surface-border shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-xs">Clause 2: Duration, Renewal &amp; Notice</span>
                <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 text-[10px]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Example
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Duration set to exactly 11 months under the Rajasthan Rent Control Act 2001, avoiding mandatory registration requirements while establishing clear notice parameters.
              </p>
            </div>

            <div className="p-4.5 bg-surface rounded-2xl border border-surface-border shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-text-primary text-xs">Clause 3: Rent, Security Deposit &amp; Charges</span>
                <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 text-[10px]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Example
                </span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                Monthly rent recorded accurately. Security deposit non-escrow disclaimer present. Payment due 5th of each month via direct bank transfer or UPI.
              </p>
            </div>
          </div>

          {/* Counsel Notes */}
          <div className="space-y-2 text-xs">
            <label className="block font-bold text-text-primary">Advocate Review Notes &amp; Legal Endorsement</label>
            <textarea
              rows={3}
              value={legalNotes}
              onChange={(e) => setLegalNotes(e.target.value)}
              className="w-full p-3 rounded-xl border border-surface-border bg-surface-subtle focus:bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
            />
          </div>
        </div>
      </main>
    </div>
  );
}


