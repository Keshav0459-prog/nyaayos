import React, { useState, useEffect } from 'react';
import { ArrowLeft, ShieldAlert, CheckCircle2, XCircle, FileText, Users, Activity } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { advocateService } from '../services/advocateService';
import { auditService } from '../services/auditService';
import { useAuth } from '../context/AuthContext';

export default function AdminScreen({ onNavigate, currentRole, onSwitchRole }) {
  const { currentUser } = useAuth();
  const [advocateApplicants, setAdvocateApplicants] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    async function loadData() {
      const apps = await advocateService.getApplicants();
      setAdvocateApplicants(apps);
      const logs = auditService.getRecentLocalLogs();
      setAuditLogs(logs.slice(0, 5));
    }
    loadData();
  }, []);

  const handleApprove = async (id, name) => {
    const updated = await advocateService.approveApplicant(id, currentUser?.uid || 'admin-default');
    setAdvocateApplicants(updated);
    setAuditLogs(auditService.getRecentLocalLogs().slice(0, 5));
    setFeedback(`Demo only: the sample application for ${name} was marked for review. No account role was changed.`);
    setTimeout(() => setFeedback(''), 4000);
  };

  const handleReject = async (id, name) => {
    const updated = await advocateService.rejectApplicant(id, currentUser?.uid || 'admin-default');
    setAdvocateApplicants(updated);
    setAuditLogs(auditService.getRecentLocalLogs().slice(0, 5));
    setFeedback(`Application for ${name} rejected.`);
    setTimeout(() => setFeedback(''), 4000);
  };

  return (
    <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
      <AppSidebar 
        currentScreen="screen-15-admin" 
        onNavigate={onNavigate} 
        currentRole={currentRole} 
        onSwitchRole={onSwitchRole} 
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 max-w-5xl w-full">
        <div className="bg-surface rounded-2xl shadow-sm border border-surface-border p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="p-1.5 rounded-lg hover:bg-surface-subtle text-text-secondary">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-700" />
                  <h1 className="font-serif text-2xl font-bold text-text-primary">Platform Administration</h1>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">Rajasthan Advocate Vetting, Template Governance &amp; Security Audits</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase px-3 py-1 bg-red-100 text-red-800 rounded-full self-start sm:self-auto">
              Demo Administration · No roles are changed
            </span>
          </div>

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Metric cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 bg-surface-subtle rounded-xl border border-surface-border">
              <span className="text-[10px] uppercase font-bold text-text-secondary block">Pending Vetting</span>
              <span className="font-serif text-2xl font-bold text-brand-primary block mt-0.5">
                {advocateApplicants.length}
              </span>
              <span className="text-[10px] text-brand-secondary">Bar Council submissions</span>
            </div>
            <div className="p-3.5 bg-surface-subtle rounded-xl border border-surface-border">
              <span className="text-[10px] uppercase font-bold text-text-secondary block">Active Tenancies</span>
              <span className="font-serif text-2xl font-bold text-text-primary block mt-0.5">128</span>
              <span className="text-[10px] text-text-secondary">Jaipur, Jodhpur, Udaipur</span>
            </div>
            <div className="p-3.5 bg-surface-subtle rounded-xl border border-surface-border">
              <span className="text-[10px] uppercase font-bold text-text-secondary block">Registered Users</span>
              <span className="font-serif text-2xl font-bold text-text-primary block mt-0.5">312</span>
              <span className="text-[10px] text-text-secondary">Tenants &amp; Landlords</span>
            </div>
            <div className="p-3.5 bg-surface-subtle rounded-xl border border-surface-border">
              <span className="text-[10px] uppercase font-bold text-text-secondary block">Standard Clauses</span>
              <span className="font-serif text-2xl font-bold text-text-primary block mt-0.5">24</span>
              <span className="text-[10px] text-brand-secondary">Demo panel · No legal validation</span>
            </div>
          </div>

          {/* Advocate Verification Queue */}
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Rajasthan Advocate Verification Queue</h3>
              <span className="text-[11px] text-brand-secondary font-semibold">{advocateApplicants.length} Pending</span>
            </div>

            <div className="overflow-x-auto border border-surface-border rounded-xl">
              <table className="w-full text-left min-w-[500px]">
                <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Applicant Advocate</th>
                    <th className="py-2.5 px-3">Bar Council Reg No</th>
                    <th className="py-2.5 px-3">Jurisdiction</th>
                    <th className="py-2.5 px-3">Submission Date</th>
                    <th className="py-2.5 px-3 text-right">Verification Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {(advocateApplicants || []).length > 0 ? (
                    advocateApplicants.map((app) => {
                      const appId = app.id || app.advocateId;
                      return (
                        <tr key={appId} className="hover:bg-surface-subtle/40 transition-colors">
                          <td className="py-2.5 px-3 font-bold text-text-primary">{app.name}</td>
                          <td className="py-2.5 px-3 text-text-secondary">{app.regNo || app.barRegNo || 'Bar Council RJ'}</td>
                          <td className="py-2.5 px-3 text-text-secondary">{app.court || app.practiceCity || 'Rajasthan'}</td>
                          <td className="py-2.5 px-3 text-text-secondary">
                            {app.date || (app.submittedAt ? new Date(app.submittedAt).toLocaleDateString('en-IN') : 'Pending')}
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-2">
                            <button
                              onClick={() => handleApprove(appId, app.name)}
                              className="px-2.5 py-1 bg-brand-primary hover:bg-brand-dark text-white rounded text-[11px] font-bold"
                            >
                              Mark demo reviewed
                            </button>
                            <button
                              onClick={() => handleReject(appId, app.name)}
                              className="px-2.5 py-1 border border-surface-border text-red-600 rounded text-[11px] hover:bg-red-50"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-text-secondary">
                        All advocate credential applications have been vetted.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Logs Preview */}
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-brand-secondary" />
                <span>Recent Platform Audit Logs (Immutable Ledger)</span>
              </h3>
              <span className="text-[11px] text-text-secondary">Rajasthan Jurisdiction</span>
            </div>
            <div className="bg-surface-subtle rounded-xl border border-surface-border p-3 space-y-2">
              {auditLogs.length > 0 ? (
                auditLogs.map((log, idx) => (
                  <div key={log.id || idx} className="flex items-center justify-between py-1.5 border-b border-surface-border last:border-b-0 text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-primary">{log.action}</span>
                      <span className="text-text-secondary">by {log.actorRole} ({log.actorUid})</span>
                    </div>
                    <span className="text-[10px] text-text-secondary">{log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Recent'}</span>
                  </div>
                ))
              ) : (
                <div className="text-text-secondary text-[11px] py-2">
                  Audit events will appear here as users interact with the system.
                </div>
              )}
            </div>
          </div>

          {/* Rajasthan Template Clause Management */}
          <div className="space-y-3 pt-2 text-xs">
            <h3 className="font-bold text-xs uppercase tracking-wider text-text-primary">Rajasthan Tenancy Clause Repository</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause RJ-11M-04: Security Deposit Retention</span>
                  <span className="text-brand-secondary font-bold text-[10px]">Active Template</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  Draft information only: Section 22F says the default deposit is one month’s rent unless the agreement says otherwise, with refund within one month after vacating. Deductions are limited to amounts the tenant actually owes.
                </p>
              </div>

              <div className="p-4 bg-surface-subtle rounded-xl border border-surface-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">Clause RJ-STAMP-01: Stamp Duty Disclaimer</span>
                  <span className="text-brand-secondary font-bold text-[10px]">Active Template</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  Statutory disclosure regarding payment of requisite Rajasthan non-judicial stamp duty prior to binding execution.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


