import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, FileText, RefreshCw } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { formatPaise } from '../services/apiClient.js';
import { apiRequest } from '../services/apiClient';

const formatDate = value => value && !Number.isNaN(Date.parse(value))
  ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value))
  : 'Not recorded';

export default function TenancyOverviewScreen({ onNavigate, currentRole, onSwitchRole, onOpenFilePreview }) {
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState(false);

  const loadTenancy = useCallback(async () => {
    const records = await apiRequest('/api/tenancies');
    const ownRecords = Array.isArray(records) ? records : [];
    setTenancies(ownRecords);
    setTenancyId(current => current || ownRecords[0]?.id || ownRecords[0]?.tenancyId || '');
  }, []);

  const loadDocuments = useCallback(async id => {
    if (!id) { setDocuments([]); return; }
    const records = await apiRequest(`/api/documents?tenancyId=${encodeURIComponent(id)}`);
    setDocuments(Array.isArray(records) ? records : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    loadTenancy().catch(reason => { if (!cancelled) setError(reason.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTenancy]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadDocuments(tenancyId).catch(reason => { if (!cancelled) setError(reason.message); });
    return () => { cancelled = true; };
  }, [tenancyId, loadDocuments]);

  const tenancy = tenancies.find(item => (item.id || item.tenancyId) === tenancyId) || tenancies[0];
  const displayName = name => name || 'Not provided';

  const acceptDraft = async () => {
    setAccepting(true);
    setError('');
    try {
      await apiRequest(`/api/tenancies/${encodeURIComponent(tenancy.id || tenancy.tenancyId)}/accept`, { method: 'POST', body: '{}' });
      await loadTenancy();
    } catch (reason) {
      setError(reason.message || 'The tenancy draft could not be confirmed.');
    } finally {
      setAccepting(false);
    }
  };

  return <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-8-tenancy-overview" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-5 max-w-5xl w-full">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="p-2 rounded-lg hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Tenancy record</h1><p className="text-sm text-text-secondary">Details and documents saved for your tenancy.</p></div>
        <button onClick={() => { loadTenancy().then(() => loadDocuments(tenancyId)).catch(reason => setError(reason.message)); }} aria-label="Refresh tenancy" className="ml-auto p-2 rounded-lg hover:bg-surface-subtle"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading ? <p role="status">Loading tenancy record…</p> : tenancies.length === 0 ? <section className="rounded-xl border bg-white p-6"><h2 className="font-semibold">No tenancy record is available</h2><p className="mt-2 text-sm text-text-secondary">A tenancy appears here after it is created and shared with your account.</p></section> : tenancy && <>
        {tenancies.length > 1 && <label className="block text-sm font-medium">Tenancy<select className="mt-1 block w-full rounded-lg border p-2" value={tenancyId} onChange={event => setTenancyId(event.target.value)}>{tenancies.map(item => <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>{item.propertyName || item.city || 'Tenancy'} · {item.status || 'status not recorded'}</option>)}</select></label>}
        <section className="rounded-xl border bg-white p-5 space-y-4">
          <div><h2 className="font-serif text-xl font-bold">{displayName(tenancy.propertyName)}</h2><p className="text-sm text-text-secondary">{displayName(tenancy.propertyAddress)} · {displayName(tenancy.city)}</p></div>
          {currentRole === 'tenant' && tenancy.status === 'awaiting_tenant' && <div className="rounded-lg border border-amber-200 bg-amber-50 p-4"><p className="text-sm">A manager created this draft for your account. Review the terms above; confirming records your review and does not sign an agreement.</p><button disabled={accepting} onClick={acceptDraft} className="mt-3 rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{accepting ? 'Confirming…' : 'Confirm draft details'}</button></div>}
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-text-secondary">Tenant</dt><dd>{displayName(tenancy.tenantName)}</dd><dd>{displayName(tenancy.tenantEmail)}</dd><dd>{displayName(tenancy.tenantPhone)}</dd></div>
            <div><dt className="text-text-secondary">Landlord</dt><dd>{displayName(tenancy.landlordName)}</dd><dd>{displayName(tenancy.landlordEmail)}</dd><dd>{displayName(tenancy.landlordPhone)}</dd></div>
            <div><dt className="text-text-secondary">Monthly rent (recorded amount)</dt><dd>{formatPaise(tenancy.monthlyRentPaise)}</dd></div>
            <div><dt className="text-text-secondary">Security deposit (recorded amount)</dt><dd>{formatPaise(tenancy.securityDepositPaise)}</dd></div>
            <div><dt className="text-text-secondary">Start date</dt><dd>{formatDate(tenancy.startDate)}</dd></div>
            <div><dt className="text-text-secondary">End date</dt><dd>{formatDate(tenancy.endDate)}</dd></div>
            <div><dt className="text-text-secondary">Status</dt><dd>{displayName(tenancy.status)}</dd></div>
            <div><dt className="text-text-secondary">Advocate review</dt><dd>{tenancy.assignedAdvocateId ? 'Assigned advocate review status is recorded separately.' : 'No advocate is assigned.'}</dd></div>
          </dl>
          <p className="rounded-lg bg-surface-subtle p-3 text-xs text-text-secondary">NyaayOS records the agreed amount for documentation. It does not hold, manage, or transfer rent or deposit money.</p>
        </section>
        <section className="rounded-xl border bg-white p-5 space-y-3">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Tenancy documents</h2><button onClick={() => onNavigate('screen-9-document-vault')} className="rounded-lg border px-3 py-2 text-sm">Open Document Vault</button></div>
          {documents.length === 0 ? <p className="text-sm text-text-secondary">No documents are available for this tenancy.</p> : <ul className="divide-y">{documents.map(document => <li key={document.documentId || document.id} className="flex items-center gap-3 py-3"><FileText className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{document.name}</strong><span className="text-xs text-text-secondary">{document.category || 'Document'} · {document.accessScope || 'scope not recorded'} · {formatDate(document.createdAt)}</span></span><button onClick={() => onOpenFilePreview(document)} className="rounded border px-3 py-1.5 text-sm">Open</button></li>)}</ul>}
        </section>
      </>}
    </main>
  </div>;
}
