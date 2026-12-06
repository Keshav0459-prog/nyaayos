import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, Plus, Receipt, RefreshCw } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatPaise } from '../services/apiClient';

const safeCsv = value => {
  const text = String(value ?? '');
  const safe = /^[\s]*[=+@\-\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export default function RentRecordsScreen({ onNavigate, currentRole, onSwitchRole, onOpenRecordPayment }) {
  const { currentUser } = useAuth();
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState('');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTenancies = useCallback(async () => {
    const result = await apiRequest('/api/tenancies');
    const own = Array.isArray(result) ? result.filter(item => item.tenantId === currentUser?.uid || item.landlordId === currentUser?.uid) : [];
    setTenancies(own);
    setTenancyId(current => current || own[0]?.id || own[0]?.tenancyId || '');
  }, [currentUser?.uid]);

  const loadRecords = useCallback(async id => {
    if (!id) { setRecords([]); return; }
    const result = await apiRequest(`/api/rentRecords?tenancyId=${encodeURIComponent(id)}`);
    setRecords(Array.isArray(result) ? result : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    loadTenancies().catch(reason => { if (!cancelled) setError(reason.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTenancies]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadRecords(tenancyId).catch(reason => { if (!cancelled) setError(reason.message); });
    return () => { cancelled = true; };
  }, [tenancyId, loadRecords]);

  useEffect(() => {
    const handleSaved = event => {
      if (event.detail?.tenancyId === tenancyId) setRecords(current => [event.detail, ...current]);
    };
    window.addEventListener('nyaayos:rent-record-saved', handleSaved);
    return () => window.removeEventListener('nyaayos:rent-record-saved', handleSaved);
  }, [tenancyId]);

  const tenancy = tenancies.find(item => (item.id || item.tenancyId) === tenancyId) || tenancies[0];
  const totalPaise = records.reduce((sum, record) => sum + (Number.isSafeInteger(record.amountPaise) ? record.amountPaise : 0), 0);
  const exportLedger = () => {
    const header = ['Period', 'Payment date', 'Amount (paise)', 'Method', 'Reference', 'Record status'];
    const rows = records.map(record => [record.month || 'Current period', record.paymentDate || '', record.amountPaise, record.paymentMethod || '', record.transactionRef || '', record.status || 'recorded_by_tenant']);
    const csv = [header, ...rows].map(row => row.map(safeCsv).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nyaayos-rent-records.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return <div className="w-full bg-canvas min-h-screen flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-12-rent-records" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-5 max-w-5xl w-full">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="p-2 rounded-lg hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Rent records</h1><p className="text-sm text-text-secondary">Party-submitted ledger entries stored with the tenancy.</p></div>
        <button onClick={() => loadRecords(tenancyId).catch(reason => setError(reason.message))} aria-label="Refresh rent records" className="ml-auto p-2 rounded-lg hover:bg-surface-subtle"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading ? <p role="status">Loading rent records…</p> : tenancies.length === 0 ? <section className="rounded-xl border bg-white p-6"><h2 className="font-semibold">No tenancy is available</h2><p className="mt-2 text-sm text-text-secondary">A rent ledger is available after a tenancy is linked to your account.</p></section> : <>
        {tenancies.length > 1 && <label className="block text-sm font-medium">Tenancy<select className="mt-1 block w-full rounded-lg border p-2" value={tenancyId} onChange={event => setTenancyId(event.target.value)}>{tenancies.map(item => <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>{item.propertyName || item.city || 'Tenancy'} · {item.status || 'status not recorded'}</option>)}</select></label>}
        <section className="rounded-xl border bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{tenancy?.propertyName || 'Tenancy ledger'}</h2><p className="text-sm text-text-secondary">{tenancy?.city || 'Rajasthan'} · Monthly rent recorded: {formatPaise(tenancy?.monthlyRentPaise)}</p></div><div className="flex gap-2"><button disabled={!records.length} onClick={exportLedger} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"><Download className="h-4 w-4" />Export CSV</button>{currentRole === 'tenant' && <button onClick={onOpenRecordPayment} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-3 py-2 text-sm text-white"><Plus className="h-4 w-4" />Record entry</button>}</div></div>
          <p className="rounded-lg bg-surface-subtle p-3 text-xs text-text-secondary">Entries are self-reported and do not verify payment. NyaayOS does not transfer money. Creating an entry shares it with the other tenancy party and records your consent.</p>
          {records.length === 0 ? <div className="py-10 text-center"><Receipt className="mx-auto h-8 w-8 text-text-secondary" /><p className="mt-3 text-sm font-medium">No rent entries yet</p><p className="mt-1 text-xs text-text-secondary">A tenant can add an entry with explicit sharing consent.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="border-b text-xs uppercase text-text-secondary"><tr><th className="py-3 pr-3">Period</th><th className="py-3 pr-3">Payment date</th><th className="py-3 pr-3 text-right">Amount</th><th className="py-3 pr-3">Method</th><th className="py-3 pr-3">Reference</th><th className="py-3">Status</th></tr></thead><tbody>{records.map(record => <tr key={record.id} className="border-b last:border-0"><td className="py-3 pr-3">{record.month || 'Current period'}</td><td className="py-3 pr-3">{record.paymentDate || 'Not recorded'}</td><td className="py-3 pr-3 text-right">{formatPaise(record.amountPaise)}</td><td className="py-3 pr-3">{record.paymentMethod || 'Not recorded'}</td><td className="py-3 pr-3">{record.transactionRef || 'Not provided'}</td><td className="py-3">Self-reported</td></tr>)}</tbody></table></div>}
          <div className="border-t pt-4 text-sm"><span className="text-text-secondary">Total of self-reported entries: </span><strong>{formatPaise(totalPaise)}</strong></div>
        </section>
      </>}
    </main>
  </div>;
}
