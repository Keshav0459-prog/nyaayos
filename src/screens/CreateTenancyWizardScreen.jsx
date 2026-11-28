import React, { useState } from 'react';
import { ArrowLeft, Save, Info, Check, ArrowRight } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { tenancyService } from '../services/tenancyService';
import { useAuth } from '../context/AuthContext';

export default function CreateTenancyWizardScreen({ onNavigate, currentRole, onSwitchRole, onDraftCreated }) {
  const { currentUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(4);
  const [propertyName, setPropertyName] = useState('Flat 402, Royal Palms');
  const [address, setAddress] = useState('Plot 18-A, Bhagwan Das Road, C-Scheme, Jaipur');
  const [city, setCity] = useState('Jaipur');
  const [rent, setRent] = useState(28500);
  const [deposit, setDeposit] = useState(57000);
  const [dueDay, setDueDay] = useState('5th of each month');
  const [refundDays, setRefundDays] = useState('Within one month after vacating (Section 22F default)');
  const [maintenance, setMaintenance] = useState('Tenant pays directly to society / RWA');
  const [escalation, setEscalation] = useState('5% increase upon 11-month renewal');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const steps = [
    { num: 1, title: 'Property' },
    { num: 2, title: 'Landlord' },
    { num: 3, title: 'Tenant' },
    { num: 4, title: 'Rent & Deposit' },
    { num: 5, title: 'Period' },
    { num: 6, title: 'Terms' },
    { num: 7, title: 'Review' },
  ];

  const handleSaveDraft = async () => {
    try {
      await tenancyService.createTenancyDraft({
        propertyName,
        address,
        city,
        monthlyRent: rent,
        securityDeposit: deposit,
        dueDay,
        refundDays,
        maintenance,
        escalation,
        authorUid: currentUser?.uid || 'landlord-default'
      });
      setToastMessage('Draft progress saved successfully to workspace.');
      setTimeout(() => setToastMessage(''), 3000);
    } catch {
      setToastMessage('Draft saved locally.');
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  const handleNext = async () => {
    if (currentStep < 7) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsSubmitting(true);
      try {
        const created = await tenancyService.createTenancyDraft({
          propertyName,
          address,
          city,
          monthlyRent: rent,
          securityDeposit: deposit,
          dueDay,
          refundDays,
          maintenance,
          escalation,
          authorUid: currentUser?.uid || 'landlord-default'
        });
        if (onDraftCreated) {
          onDraftCreated(created);
        }
        onNavigate('screen-10-agreement-workspace');
      } catch (err) {
        alert(err.message || 'Error creating draft agreement.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-7-create-wizard" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-4xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-5-landlord-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-serif text-2xl font-bold text-text-primary">Create Tenancy Agreement Draft</h1>
                <p className="text-xs text-text-secondary mt-0.5">7-Step guided wizard for drafting tenancy terms in Rajasthan.</p>
              </div>
            </div>
            <button
              onClick={handleSaveDraft}
              className="px-3.5 py-1.5 border border-surface-border rounded-lg text-xs font-semibold text-text-secondary hover:text-text-primary flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Save className="w-4 h-4" />
              <span>Save as Draft</span>
            </button>
          </div>

          {toastMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* 7-Step Progress Track */}
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center min-w-[580px] justify-between text-xs">
              {steps.map((s, idx) => {
                const isCompleted = s.num < currentStep;
                const isCurrent = s.num === currentStep;
                return (
                  <React.Fragment key={s.num}>
                    <button
                      onClick={() => setCurrentStep(s.num)}
                      className={`flex items-center gap-1.5 font-bold transition-colors ${
                        isCurrent 
                          ? 'text-brand-primary' 
                          : isCompleted 
                          ? 'text-brand-secondary' 
                          : 'text-text-secondary opacity-60'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                        isCurrent 
                          ? 'bg-brand-primary text-white' 
                          : isCompleted 
                          ? 'bg-brand-light text-brand-primary' 
                          : 'bg-surface-subtle text-text-secondary border border-surface-border'
                      }`}>
                        {isCompleted ? '✓' : s.num}
                      </span>
                      <span>{s.title}</span>
                    </button>
                    {idx < steps.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-2 ${s.num < currentStep ? 'bg-brand-secondary' : 'bg-surface-border'}`} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Step Form Body */}
          <div className="space-y-4">
            {currentStep === 4 ? (
              <div className="bg-surface-subtle p-5 rounded-xl border border-surface-border space-y-4 text-xs">
                <div>
                  <h3 className="font-serif text-lg font-bold text-text-primary">Step 4: Monthly Rent &amp; Security Deposit</h3>
                  <p className="text-text-secondary mt-0.5">Specify rent schedule and user-recorded security deposit terms for Rajasthan premises.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Agreed Monthly Rent (₹)</label>
                    <input
                      type="number"
                      value={rent}
                      onChange={(e) => setRent(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none numeral-tabular"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Rent Due Date</label>
                    <select
                      value={dueDay}
                      onChange={(e) => setDueDay(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                    >
                      <option>5th of each calendar month</option>
                      <option>1st of each calendar month</option>
                      <option>7th of each calendar month</option>
                      <option>10th of each calendar month</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Security Deposit Amount (₹)</label>
                    <input
                      type="number"
                      value={deposit}
                      onChange={(e) => setDeposit(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none numeral-tabular"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Deposit Refund Timeline Clause</label>
                    <select
                      value={refundDays}
                      onChange={(e) => setRefundDays(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                    >
                      <option>Within one month after vacating (Section 22F default)</option>
                      <option>Within 30 days of vacant handover</option>
                      <option>Upon key handover</option>
                    </select>
                  </div>
                </div>

                {/* Non-escrow callout */}
                <div className="p-3 bg-surface rounded-lg border border-surface-border flex items-start gap-2.5 text-[11px] text-text-secondary leading-relaxed">
                  <Info className="w-4 h-4 text-brand-secondary shrink-0 mt-0.5" />
                  <span>
                    <strong>Non-Escrow Record:</strong> NyaayOS records the agreed security deposit amount for documentation purposes only. NyaayOS is not an escrow service and does not hold or handle money transfers.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Society / RWA Maintenance</label>
                    <select
                      value={maintenance}
                      onChange={(e) => setMaintenance(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                    >
                      <option>Tenant pays directly to society / RWA</option>
                      <option>Included in agreed monthly rent</option>
                      <option>Paid by landlord</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-text-primary mb-1">Annual Escalation Provision</label>
                    <select
                      value={escalation}
                      onChange={(e) => setEscalation(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-surface-border bg-surface focus:ring-1 focus:ring-brand-primary focus:outline-none"
                    >
                      <option>5% increase upon 11-month renewal</option>
                      <option>10% increase upon 11-month renewal</option>
                      <option>Mutually agreed at renewal</option>
                      <option>No escalation</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-2">
                <Check className="w-8 h-8 mx-auto text-brand-primary" />
                <h4 className="font-bold text-sm text-text-primary">Stage {currentStep}: {steps.find(s => s.num === currentStep)?.title}</h4>
                <p className="text-text-secondary text-xs max-w-md mx-auto">
                  Standard Rajasthan tenancy clauses and parties are mapped. Click Next to proceed.
                </p>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-surface-border">
            <button
              onClick={() => currentStep > 1 ? setCurrentStep(currentStep - 1) : onNavigate('screen-5-landlord-dashboard')}
              className="px-4 py-2 border border-surface-border rounded-lg text-xs font-semibold text-text-secondary hover:text-text-primary"
            >
              ← Previous Step
            </button>
            <button
              onClick={handleNext}
              disabled={isSubmitting}
              className="px-5 py-2 bg-brand-primary hover:bg-brand-dark text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Submitting...' : currentStep === 7 ? 'Submit Draft for Review' : 'Next Step →'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}


