import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Download, RefreshCw, Shield } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient.js';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

export default function PrivacyDataScreen({ onNavigate, currentRole, onSwitchRole, onAccountDeleted }) {
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPurpose, setSavingPurpose] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadConsents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiRequest('/api/me/consents');
      setConsents(Array.isArray(rows) ? rows : []);
    } catch (reason) {
      setError(reason.message || 'Consent history could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConsents(); }, [loadConsents]);

  const withdraw = async purpose => {
    setSavingPurpose(purpose);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/api/me/consents/withdraw', { method: 'POST', body: JSON.stringify({ purpose }) });
      setMessage(result.withdrawn ? 'Consent withdrawn. This does not undo sharing or access that already occurred.' : 'No active consent was found for that purpose.');
      await loadConsents();
    } catch (reason) {
      setError(reason.message || 'Consent could not be withdrawn.');
    } finally {
      setSavingPurpose('');
    }
  };

  const exportData = async () => {
    setExporting(true);
    setError('');
    setMessage('');
    try {
      const payload = await apiRequest('/api/me/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'nyaayos-account-export.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage('Your account export has been downloaded. Store it securely.');
    } catch (reason) {
      setError(reason.message || 'Account export could not be created.');
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async event => {
    event.preventDefault();
    if (confirmation !== 'DELETE') return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest('/api/me/delete', { method: 'POST', body: JSON.stringify({ password, confirmation }) });
      setPassword('');
      setConfirmation('');
      await onAccountDeleted?.();
      onNavigate('screen-2-signin');
    } catch (reason) {
      setError(reason.message || 'Account deletion could not be completed.');
    } finally {
      setDeleting(false);
    }
  };

  return <div className="w-full min-h-screen bg-canvas flex flex-col md:flex-row">
    <AppSidebar currentScreen="screen-19-privacy-data" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="w-full max-w-4xl flex-1 space-y-5 p-4 sm:p-6 md:p-8">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="rounded-lg p-2 hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Privacy and account data</h1><p className="text-sm text-text-secondary">Review consent, export your account data, or request account deletion.</p></div>
        <button onClick={loadConsents} disabled={loading} aria-label="Refresh consent history" className="ml-auto rounded-lg p-2 hover:bg-surface-subtle disabled:opacity-50"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      <section className="space-y-4 rounded-xl border bg-white p-5">
        <div className="flex items-start gap-3"><Shield className="mt-0.5 h-5 w-5 text-brand-primary" /><div><h2 className="font-semibold">Consent history</h2><p className="mt-1 text-sm text-text-secondary">Withdrawing consent does not undo sharing or access that already occurred. Some tenancy, audit, or condition-report evidence may be retained with identity removed.</p></div></div>
        {loading ? <p role="status" className="text-sm">Loading consent history…</p> : consents.length === 0 ? <p className="text-sm text-text-secondary">No consent records were found.</p> : <ul className="divide-y">{consents.map(row => <li key={row.id} className="flex flex-wrap items-center gap-3 py-3"><div className="min-w-[12rem] flex-1"><strong className="block text-sm">{row.purpose}</strong><span className="text-xs text-text-secondary">Accepted {formatDate(row.acceptedAt)} · policy {row.policyVersion || 'not recorded'}{row.withdrawnAt ? ` · withdrawn ${formatDate(row.withdrawnAt)}` : ''}</span></div>{!row.withdrawnAt && <button disabled={savingPurpose === row.purpose} onClick={() => withdraw(row.purpose)} className="rounded border px-3 py-1.5 text-sm disabled:opacity-50">{savingPurpose === row.purpose ? 'Withdrawing…' : 'Withdraw'}</button>}</li>)}</ul>}
      </section>
      <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-white p-5"><div className="min-w-[14rem] flex-1"><h2 className="font-semibold">Export your account data</h2><p className="mt-1 text-sm text-text-secondary">Downloads the data currently available to your account as JSON.</p></div><button onClick={exportData} disabled={exporting} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Download className="h-4 w-4" />{exporting ? 'Preparing…' : 'Download export'}</button></section>
      <section className="space-y-4 rounded-xl border border-red-200 bg-white p-5">
        <div><h2 className="font-semibold text-red-800">Delete account</h2><p className="mt-1 text-sm text-text-secondary">This is permanent. Private account data and non-evidence uploads are removed. Shared tenancy records, audit events, and condition-report evidence may be retained as described above.</p></div>
        <form onSubmit={deleteAccount} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Current password<input type="password" autoComplete="current-password" required maxLength={200} value={password} onChange={event => setPassword(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <label className="text-sm">Type DELETE to confirm<input required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <button type="submit" disabled={deleting || confirmation !== 'DELETE' || !password} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{deleting ? 'Deleting account…' : 'Permanently delete account'}</button>
        </form>
      </section>
    </main>
  </div>;
}
