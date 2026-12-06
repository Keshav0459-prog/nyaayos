import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Camera, ClipboardCheck, Plus, RefreshCw } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

function ErrorMessage({ error }) {
  return error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p> : null;
}

export default function ConditionReportScreen({ onNavigate, currentRole, onSwitchRole }) {
  const { currentUser } = useAuth();
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState('');
  const [reports, setReports] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [reportType, setReportType] = useState('move_in');
  const [activeReportId, setActiveReportId] = useState('');
  const [room, setRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [electricity, setElectricity] = useState('');
  const [water, setWater] = useState('');
  const [inventory, setInventory] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadTenancies = useCallback(async () => {
    const result = await apiRequest('/api/tenancies');
    const partyRecords = Array.isArray(result) ? result.filter(item => item.tenantId === currentUser?.uid || item.landlordId === currentUser?.uid) : [];
    setTenancies(partyRecords);
    setTenancyId(current => current || partyRecords[0]?.id || partyRecords[0]?.tenancyId || '');
  }, [currentUser?.uid]);

  const loadTenancyData = useCallback(async (id) => {
    if (!id) { setReports([]); setDocuments([]); return; }
    const [reportData, documentData] = await Promise.all([
      apiRequest(`/api/condition-reports?tenancyId=${encodeURIComponent(id)}`),
      apiRequest(`/api/documents?tenancyId=${encodeURIComponent(id)}`)
    ]);
    setReports(reportData.reports || []);
    setDocuments(Array.isArray(documentData) ? documentData : []);
    setActiveReportId(current => current || reportData.reports?.[0]?.id || '');
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    loadTenancies().catch(reason => { if (!cancelled) setError(reason.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTenancies]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadTenancyData(tenancyId).catch(reason => { if (!cancelled) setError(reason.message); });
    return () => { cancelled = true; };
  }, [tenancyId, loadTenancyData]);

  const activeReport = reports.find(report => report.id === activeReportId) || reports[0];
  const mutate = async (action, successText) => {
    setSaving(true); setError(''); setNotice('');
    try { await action(); await loadTenancyData(tenancyId); setNotice(successText); return true; }
    catch (reason) { setError(reason.message || 'The request could not be completed.'); return false; }
    finally { setSaving(false); }
  };

  const createReport = () => mutate(async () => {
    const result = await apiRequest('/api/condition-reports', { method: 'POST', body: JSON.stringify({ tenancyId, reportType }) });
    setActiveReportId(result.report.id);
  }, 'Condition report created and saved.');

  const addItem = event => {
    event.preventDefault();
    if (!activeReport) return;
    const meterReadings = Object.fromEntries([['electricity', electricity], ['water', water]].filter(([, value]) => value.trim()));
    const itemInventory = inventory.split('\n').map(value => value.trim()).filter(Boolean);
    return mutate(() => apiRequest(`/api/condition-reports/${encodeURIComponent(activeReport.id)}/items`, {
      method: 'POST', body: JSON.stringify({ room, notes, meterReadings, inventory: itemInventory })
  }), 'Room details saved.').then(saved => { if (saved) { setRoom(''); setNotes(''); setElectricity(''); setWater(''); setInventory(''); } });
  };

  const attachEvidence = () => mutate(() => apiRequest(`/api/condition-reports/${encodeURIComponent(activeReport.id)}/evidence`, {
    method: 'POST', body: JSON.stringify({ documentId, consentAccepted: shareConsent })
  }), 'Evidence linked to the report.').then(saved => { if (saved) setShareConsent(false); });

  const confirmReport = () => mutate(() => apiRequest(`/api/condition-reports/${encodeURIComponent(activeReport.id)}/confirm`, {
    method: 'POST', body: JSON.stringify({ confirmed: true })
  }), 'Your confirmation was recorded. The report locks after both parties confirm.');

  const tenancyLabel = item => `${item.type || 'Tenancy'} · ${item.city || 'Rajasthan'} · ${item.status || 'active'}`;

  return <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-17-condition-report" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-5xl w-full space-y-5">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="p-2 rounded-lg hover:bg-surface-subtle"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Condition report</h1><p className="text-sm text-text-secondary">Room notes, meter readings and linked evidence are saved to the tenancy record.</p></div>
        <button onClick={() => loadTenancyData(tenancyId).catch(reason => setError(reason.message))} aria-label="Refresh reports" className="ml-auto p-2 rounded-lg hover:bg-surface-subtle"><RefreshCw className="w-4 h-4" /></button>
      </header>
      {error && <ErrorMessage error={error} />}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {loading ? <p role="status">Loading tenancy records…</p> : tenancies.length === 0 ? <section className="rounded-xl bg-white p-6"><h2 className="font-semibold">No tenancy is available</h2><p className="mt-2 text-sm text-text-secondary">Sign in with a tenant or landlord account linked to a tenancy.</p></section> : <>
        <label className="block text-sm font-medium">Tenancy<select className="mt-1 block w-full rounded-lg border p-2" value={tenancyId} onChange={event => { setTenancyId(event.target.value); setActiveReportId(''); }}>
          {tenancies.map(item => <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>{tenancyLabel(item)}</option>)}
        </select></label>
        <section className="rounded-xl border bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">Report type<select className="mt-1 block rounded-lg border p-2" value={reportType} onChange={event => setReportType(event.target.value)}><option value="move_in">Move-in</option><option value="move_out">Move-out</option></select></label>
            <button disabled={saving || !tenancyId} onClick={createReport} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50"><Plus className="h-4 w-4" />Create report</button>
            <label className="text-sm font-medium">Saved report<select className="mt-1 block rounded-lg border p-2" value={activeReport?.id || ''} onChange={event => setActiveReportId(event.target.value)}><option value="">Select</option>{reports.map(report => <option key={report.id} value={report.id}>{report.reportType.replace('_', ' ')} · {report.status}</option>)}</select></label>
          </div>
          {!reports.length && <p className="text-sm text-text-secondary">No reports saved for this tenancy yet.</p>}
        </section>
        {activeReport && <>
          <section className="rounded-xl border bg-white p-5 space-y-4">
            <h2 className="font-semibold">Room-by-room observations</h2>
            {activeReport.items?.length ? <ul className="space-y-3">{activeReport.items.map(item => <li key={item.id} className="rounded-lg bg-surface-subtle p-3"><strong>{item.room}</strong><p className="text-sm">{item.notes}</p><p className="text-xs text-text-secondary">Meters: {Object.entries(item.meterReadings || {}).map(([key, value]) => `${key}: ${value}`).join(' · ') || 'None'} · Inventory: {(item.inventory || []).join(', ') || 'None'}</p></li>)}</ul> : <p className="text-sm text-text-secondary">No room items have been recorded yet.</p>}
            {activeReport.status !== 'locked' && <form onSubmit={addItem} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Room / area<input required maxLength="80" className="mt-1 block w-full rounded-lg border p-2" value={room} onChange={event => setRoom(event.target.value)} /></label>
              <label className="text-sm">Notes<textarea required maxLength="2000" className="mt-1 block w-full rounded-lg border p-2" value={notes} onChange={event => setNotes(event.target.value)} /></label>
              <label className="text-sm">Electricity meter<input maxLength="80" className="mt-1 block w-full rounded-lg border p-2" value={electricity} onChange={event => setElectricity(event.target.value)} /></label>
              <label className="text-sm">Water meter<input maxLength="80" className="mt-1 block w-full rounded-lg border p-2" value={water} onChange={event => setWater(event.target.value)} /></label>
              <label className="text-sm sm:col-span-2">Inventory (one item per line)<textarea className="mt-1 block w-full rounded-lg border p-2" value={inventory} onChange={event => setInventory(event.target.value)} /></label>
              <button disabled={saving} className="rounded-lg border px-4 py-2 sm:col-span-2 disabled:opacity-50">Save room details</button>
            </form>}
          </section>
          <section className="rounded-xl border bg-white p-5 space-y-3">
            <h2 className="inline-flex items-center gap-2 font-semibold"><Camera className="h-4 w-4" />Evidence</h2>
            {activeReport.evidence?.length ? <ul className="list-disc pl-5 text-sm">{activeReport.evidence.map(item => <li key={item.id}>Document {item.documentId} · SHA-256 {item.fileHash || 'unavailable'}</li>)}</ul> : <p className="text-sm text-text-secondary">No evidence linked. Upload photos in Document Vault first, then attach them here.</p>}
            {activeReport.status !== 'locked' && <div className="space-y-3"><div className="flex flex-wrap gap-2"><select aria-label="Evidence document" className="rounded-lg border p-2" value={documentId} onChange={event => setDocumentId(event.target.value)}><option value="">Select a tenancy document</option>{documents.filter(doc => doc.accessScope === 'mutual').map(doc => <option key={doc.documentId || doc.id} value={doc.documentId || doc.id}>{doc.name}</option>)}</select><button disabled={saving || !documentId || !shareConsent} onClick={attachEvidence} className="rounded-lg border px-3 py-2 disabled:opacity-50">Attach evidence</button><button onClick={() => onNavigate('screen-9-document-vault')} className="rounded-lg border px-3 py-2">Open Document Vault</button></div><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={shareConsent} onChange={event => setShareConsent(event.target.checked)} /><span>I consent to link this mutually shared document to the condition report so both tenancy parties can view it.</span></label></div>}
          </section>
          <section className="rounded-xl border bg-white p-5 space-y-3">
            <h2 className="inline-flex items-center gap-2 font-semibold"><ClipboardCheck className="h-4 w-4" />Party confirmations</h2>
            <p className="text-sm">Tenant: {activeReport.tenantConfirmedAt ? 'Confirmed' : 'Pending'} · Landlord: {activeReport.landlordConfirmedAt ? 'Confirmed' : 'Pending'}</p>
            {activeReport.status !== 'locked' && ['tenant', 'landlord'].includes(currentRole) && <button disabled={saving || (currentRole === 'tenant' ? Boolean(activeReport.tenantConfirmedAt) : Boolean(activeReport.landlordConfirmedAt))} onClick={confirmReport} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">Confirm as {currentRole}</button>}
            {activeReport.status === 'locked' && <p role="status" className="text-sm">Both parties confirmed; this report is locked.</p>}
            <p className="text-xs text-text-secondary">Confirmation records agreement to this information. It does not verify identity or decide a dispute.</p>
          </section>
        </>}
      </>}
    </main>
  </div>;
}
