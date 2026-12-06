import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest, formatPaise } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function DepositClockScreen({ onNavigate, currentRole, onSwitchRole }) {
  const { currentUser } = useAuth();
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState('');
  const [clockData, setClockData] = useState(null);
  const [moveOutDate, setMoveOutDate] = useState('');
  const [description, setDescription] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const response = await apiRequest('/api/tenancies');
    const mine = Array.isArray(response) ? response.filter(item => item.tenantId === currentUser?.uid || item.landlordId === currentUser?.uid) : [];
    setTenancies(mine);
    setTenancyId(current => current || mine[0]?.id || mine[0]?.tenancyId || '');
  }, [currentUser?.uid]);

  const loadClock = useCallback(async id => {
    if (!id) { setClockData(null); return; }
    try { setClockData(await apiRequest(`/api/deposit-clock?tenancyId=${encodeURIComponent(id)}`)); }
    catch (reason) { if (reason.status === 404) setClockData(null); else throw reason; }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    load().catch(reason => { if (!cancelled) setError(reason.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadClock(tenancyId).catch(reason => { if (!cancelled) setError(reason.message); });
    return () => { cancelled = true; };
  }, [tenancyId, loadClock]);

  const mutate = async (action, message) => {
    setSaving(true); setError(''); setNotice('');
    try { await action(); await loadClock(tenancyId); setNotice(message); return true; }
    catch (reason) { setError(reason.message || 'The request could not be completed.'); return false; }
    finally { setSaving(false); }
  };

  const createClock = event => {
    event.preventDefault();
    return mutate(() => apiRequest('/api/deposit-clock', { method: 'POST', body: JSON.stringify({ tenancyId, moveOutDate }) }), 'Reminder saved to the tenancy record.');
  };

  const propose = event => {
    event.preventDefault();
    const rupees = Number(amountRupees);
    if (!Number.isFinite(rupees) || rupees <= 0 || !Number.isSafeInteger(Math.round(rupees * 100))) { setError('Enter a positive amount with at most two decimal places.'); return; }
    const amountPaise = Math.round(rupees * 100);
    return mutate(() => apiRequest(`/api/deposit-clock/${encodeURIComponent(clockData.clock.id)}/deductions`, {
      method: 'POST', body: JSON.stringify({ description, amountPaise })
    }), 'Proposed deduction recorded; no money was transferred.').then(saved => { if (saved) { setDescription(''); setAmountRupees(''); } });
  };

  const respond = (deductionId, decision) => mutate(() => apiRequest(`/api/deposit-clock/${encodeURIComponent(clockData.clock.id)}/deductions/${encodeURIComponent(deductionId)}/respond`, {
    method: 'POST', body: JSON.stringify({ decision })
  }), `Response recorded: ${decision}. No money was transferred.`);

  const isManager = currentRole === 'landlord';
  const canRespond = currentRole === 'tenant';
  return <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-18-deposit-clock" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-5xl w-full space-y-5">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="btn-tactile p-2 -m-1 rounded-full hover:bg-surface-subtle"><ArrowLeft className="w-5 h-5" /></button>
        <div>
          <h1 className="font-serif text-2xl font-bold">Security Deposit Clock &amp; Fair Guide</h1>
          <p className="text-sm text-text-secondary">Section 22F Rajasthan Rent Control Act: 1-month refund window &amp; itemised deduction review.</p>
        </div>
        <button onClick={() => loadClock(tenancyId).catch(reason => setError(reason.message))} aria-label="Refresh deposit reminder" className="btn-tactile ml-auto p-2 -m-1 rounded-full hover:bg-surface-subtle"><RefreshCw className="w-4 h-4" /></button>
      </header>
      <section className="rounded-[20px] border border-amber-200 bg-amber-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-card-modern">
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">Dispute &amp; Fraud Relief Route (Rent Shield)</span>
          <p className="text-xs text-amber-950">Deposit withheld past 30 days or unfair deductions claimed? Escalate to an advocate-reviewed ₹299 notice or 48h mediation.</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button onClick={() => onNavigate('screen-20-legal-mediation')} className="btn-tactile px-3.5 py-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold">Draft ₹299 Notice &amp; Mediate</button>
          <button onClick={() => onNavigate('screen-17-condition-report')} className="btn-tactile px-3.5 py-2 rounded-xl bg-white hover:bg-surface-subtle border border-amber-300 text-amber-950 text-xs font-bold">Compare Move-In Photos</button>
        </div>
      </section>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {loading ? <p role="status">Loading tenancy records…</p> : tenancies.length === 0 ? (
        <section className="rounded-[22px] border border-surface-border bg-white p-6 shadow-card-modern space-y-3">
          <h2 className="font-serif text-lg font-semibold">No active tenancy linked yet</h2>
          <p className="text-sm text-text-secondary">If your landlord withheld your deposit without a digital tenancy record, you can still draft a <strong>₹299 Legal Notice</strong> or start <strong>48-Hour Advocate Mediation</strong> right away, or browse available properties.</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={() => onNavigate('screen-20-legal-mediation')} className="btn-tactile rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white">Open Legal Notice &amp; Mediation</button>
            <button onClick={() => onNavigate('screen-4-tenant-dashboard')} className="btn-tactile rounded-xl border border-surface-border px-4 py-2 text-xs font-bold text-text-primary">Browse Available Properties</button>
          </div>
        </section>
      ) : <>
        <label className="block text-sm font-medium">Tenancy<select className="mt-1 block w-full rounded-lg border p-2" value={tenancyId} onChange={event => setTenancyId(event.target.value)}>{tenancies.map(item => <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>{item.type || 'Tenancy'} · {item.city || 'Rajasthan'} · {item.status || 'active'}</option>)}</select></label>
        {!clockData && <form onSubmit={createClock} className="rounded-xl border bg-white p-5 space-y-3">
          <h2 className="font-semibold">Start a reminder</h2><p className="text-sm text-text-secondary">The target is one calendar month after the move-out date. It is not a legal determination.</p>
          <label className="block text-sm">Move-out date<input required type="date" className="mt-1 block rounded-lg border p-2" value={moveOutDate} onChange={event => setMoveOutDate(event.target.value)} /></label>
          <button disabled={saving || !tenancyId} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">Save reminder</button>
        </form>}
        {clockData && <>
          <section className="rounded-xl border bg-white p-5 space-y-2"><h2 className="font-semibold">Reminder details</h2><dl className="grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-text-secondary">Move-out</dt><dd>{clockData.clock.moveOutDate}</dd></div><div><dt className="text-text-secondary">Target date</dt><dd>{clockData.clock.dueDate}</dd></div><div><dt className="text-text-secondary">Recorded deposit</dt><dd>{formatPaise(clockData.depositAmountPaise)}</dd></div></dl>
            <p className="pt-2 text-sm">Section 22-F information: default deposit is one month’s rent unless the agreement says otherwise. Refund is due within one month after vacating, less the tenant’s actual dues. This is information, not legal advice; no money is transferred.</p>
          </section>
          <section className="rounded-xl border bg-white p-5 space-y-4"><h2 className="font-semibold">Proposed deductions</h2>
            {clockData.deductions?.length ? <ul className="space-y-3">{clockData.deductions.map(item => <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-subtle p-3"><span className="min-w-[12rem] flex-1"><strong>{item.description}</strong><span className="block text-xs text-text-secondary">{formatPaise(item.amountPaise)} · {item.status}</span></span>{item.status === 'proposed' && canRespond && <><button disabled={saving} onClick={() => respond(item.id, 'accept')} className="rounded border px-3 py-1.5">Accept</button><button disabled={saving} onClick={() => respond(item.id, 'dispute')} className="rounded border px-3 py-1.5">Contest</button></>}</li>)}</ul> : <p className="text-sm text-text-secondary">No proposed deductions.</p>}
            {isManager && <form onSubmit={propose} className="grid gap-3 border-t pt-4 sm:grid-cols-2"><label className="text-sm">Reason<textarea required maxLength="500" className="mt-1 block w-full rounded-lg border p-2" value={description} onChange={event => setDescription(event.target.value)} /></label><label className="text-sm">Amount (₹)<input required inputMode="decimal" type="number" min="0.01" step="0.01" className="mt-1 block w-full rounded-lg border p-2" value={amountRupees} onChange={event => setAmountRupees(event.target.value)} /></label><button disabled={saving} className="rounded-lg border px-4 py-2 sm:col-span-2 disabled:opacity-50">Propose deduction</button><p className="text-xs text-text-secondary sm:col-span-2">Only record amounts the tenant actually owes. The amount is sent and stored as integer paise.</p></form>}
          </section>
        </>}

        {/* Year 1 Fair Deduction Guide (Advocate-Built Reference Table) */}
        <section className="rounded-[22px] border border-surface-border bg-white p-5 space-y-3 shadow-card-modern">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-base">Fair Deduction Guide (Rajasthan Reference Table)</h2>
              <p className="text-xs text-text-secondary">Advocate-built reference separating normal wear &amp; tear (e.g. Ritas Heritage v. Sangita Gupta) from proven damage or unpaid dues.</p>
            </div>
            <span className="text-[11px] font-semibold bg-brand-light text-brand-primary px-2.5 py-1 rounded-full">Escrow Status: Mutual Release Tracking</span>
          </div>
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-text-secondary uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Item / Category</th>
                  <th className="py-2.5 px-3">Normal Wear &amp; Tear (Not Deductible)</th>
                  <th className="py-2.5 px-3">Recoverable Damage / Dues (With Evidence)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr><td className="py-2.5 px-3 font-semibold">Wall Paint &amp; Nail Holes</td><td className="py-2.5 px-3">Natural fading, minor scuff marks, small picture hooks</td><td className="py-2.5 px-3">Unapproved dark/structural paint, large plaster holes, stains</td></tr>
                <tr><td className="py-2.5 px-3 font-semibold">Fixtures &amp; Appliances</td><td className="py-2.5 px-3">Aging switches, worn tap washers, minor hinge loosening</td><td className="py-2.5 px-3">Broken sanitaryware, missing keys/remotes, damaged AC/geyser</td></tr>
                <tr><td className="py-2.5 px-3 font-semibold">Utilities &amp; Maintenance</td><td className="py-2.5 px-3">Paid bills matching move-out meter reading</td><td className="py-2.5 px-3">Unpaid JVVNL electricity, PHED water, or society arrears</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </>}
    </main>
  </div>;
}
