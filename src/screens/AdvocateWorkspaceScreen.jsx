import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Gavel, RefreshCw, ShieldCheck } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function AdvocateWorkspaceScreen({ onNavigate, currentRole, onSwitchRole }) {
  const { currentUser } = useAuth();
  const [cases, setCases] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadQueue = useCallback(async () => {
    const queue = await apiRequest('/api/advocateQueue');
    setCases(Array.isArray(queue) ? queue : []);
    setSelectedId(current => current || queue?.[0]?.id || '');
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    loadQueue().catch(reason => { if (!cancelled) setError(reason.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadQueue]);

  const selected = cases.find(item => item.id === selectedId) || cases[0];
  const submitReview = async decision => {
    if (!selected) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const result = await apiRequest('/api/advocateQueue/review', {
        method: 'POST',
        body: JSON.stringify({ caseId: selected.id, decision, advocateNotes: notes.trim() })
      });
      setNotice(result.message);
      setNotes('');
      await loadQueue();
    } catch (reason) { setError(reason.message || 'The review could not be recorded.'); }
    finally { setSaving(false); }
  };

  const tenancy = selected?.tenancy || {};
  return <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-11-advocate-workspace" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-5 max-w-5xl w-full">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="p-2 rounded-lg hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="inline-flex items-center gap-2 font-serif text-2xl font-bold"><Gavel className="h-5 w-5" />Assigned advocate reviews</h1><p className="text-sm text-text-secondary">Cases are visible only to the verified advocate assigned to them.</p></div>
        <button onClick={() => loadQueue().catch(reason => setError(reason.message))} aria-label="Refresh review queue" className="ml-auto p-2 rounded-lg hover:bg-surface-subtle"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {loading ? <p role="status">Loading assigned cases…</p> : cases.length === 0 ? <section className="rounded-xl border bg-white p-6"><h2 className="font-semibold">No assigned cases</h2><p className="mt-2 text-sm text-text-secondary">Cases appear here only after an administrator verifies your advocate account and assigns a tenancy.</p></section> : <div className="grid gap-5 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.3fr)]">
        <nav aria-label="Assigned cases" className="space-y-2">{cases.map(item => <button key={item.id} onClick={() => { setSelectedId(item.id); setNotes(''); }} className={`w-full rounded-xl border p-3 text-left ${selected?.id === item.id ? 'border-brand-primary bg-brand-light/40' : 'bg-white'}`}><strong className="block text-sm">{item.title || item.tenancy?.propertyName || 'Tenancy case'}</strong><span className="text-xs text-text-secondary">{item.tenancy?.city || item.tenancyId} · {item.status}</span></button>)}</nav>
        <section className="rounded-xl border bg-white p-5 space-y-4">
          <div><h2 className="font-serif text-xl font-bold">{tenancy.propertyName || selected.title || 'Assigned tenancy'}</h2><p className="text-sm text-text-secondary">{tenancy.propertyAddress || 'Address not recorded'} · {tenancy.city || 'City not recorded'}</p></div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-text-secondary">Landlord</dt><dd>{tenancy.landlordName || selected.landlordName || 'Not provided'}</dd><dd>{tenancy.landlordEmail || 'Email not provided'}</dd></div><div><dt className="text-text-secondary">Tenant</dt><dd>{tenancy.tenantName || selected.tenantName || 'Not provided'}</dd><dd>{tenancy.tenantEmail || 'Email not provided'}</dd></div><div><dt className="text-text-secondary">Monthly rent, recorded</dt><dd>{Number.isSafeInteger(tenancy.monthlyRentPaise) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(tenancy.monthlyRentPaise / 100) : 'Not recorded'}</dd></div><div><dt className="text-text-secondary">Tenancy status</dt><dd>{tenancy.status || 'Not recorded'}</dd></div></dl>
          <label className="block text-sm font-medium">Review notes<textarea maxLength={4000} rows={6} className="mt-1 block w-full rounded-lg border p-3" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Record factual review notes or the changes requested." /></label>
          <div className="flex flex-wrap gap-2"><button disabled={saving || selected.status === 'review_recorded' || selected.status === 'changes_requested'} onClick={() => submitReview('reviewed')} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">Record review</button><button disabled={saving || !notes.trim()} onClick={() => submitReview('changes_requested')} className="rounded-lg border px-4 py-2 disabled:opacity-50">Request changes</button></div>
          <p className="flex items-start gap-2 rounded-lg bg-surface-subtle p-3 text-xs text-text-secondary"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />This records a review action and note. It does not verify identity, certify legal validity, or determine enforceability.</p>
          <p className="text-xs text-text-secondary">Signed in as {currentUser?.displayName || 'verified advocate'}.</p>
        </section>
      </div>}
    </main>
  </div>;
}
