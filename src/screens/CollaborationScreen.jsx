import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Users } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient.js';

export default function CollaborationScreen({ onNavigate, currentRole, onSwitchRole }) {
  const [tenancies, setTenancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvitations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiRequest('/api/tenancies');
      setTenancies(Array.isArray(rows) ? rows : []);
    } catch (reason) {
      setError(reason.message || 'Tenancy invitations could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadInvitations(); }, [loadInvitations]);

  return <div className="flex min-h-screen w-full flex-col bg-canvas md:flex-row">
    <AppSidebar currentScreen="screen-13-collaboration" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="w-full max-w-5xl flex-1 space-y-5 p-4 sm:p-6 md:p-8">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-5-landlord-dashboard')} aria-label="Back to properties" className="rounded-lg p-2 hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Tenancy invitations</h1><p className="text-sm text-text-secondary">Review the status of drafts linked to registered tenant accounts.</p></div>
        <button onClick={loadInvitations} disabled={loading} aria-label="Refresh invitations" className="ml-auto rounded-lg p-2 hover:bg-surface-subtle disabled:opacity-50"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <section className="space-y-4 rounded-xl border bg-white p-5">
        <div className="flex items-start gap-3"><Users className="mt-0.5 h-5 w-5 text-brand-primary" /><p className="text-sm text-text-secondary">Drafts are delivered in the tenant's in-app workspace. The service does not send email or OTP. The tenant must already have an account matching the email entered when the draft was created.</p></div>
        {loading ? <p role="status">Loading tenancy records…</p> : tenancies.length === 0 ? <div className="space-y-3 py-5 text-center"><p className="font-medium">No tenancy drafts yet</p><p className="text-sm text-text-secondary">Create a draft from a property you manage and assign it to a registered tenant account.</p><button onClick={() => onNavigate('screen-7-create-wizard')} className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white">Create tenancy draft</button></div> : <div className="space-y-3">{tenancies.map(item => <article key={item.id || item.tenancyId} className="flex flex-wrap items-center gap-4 rounded-lg border p-4"><div className="min-w-[14rem] flex-1"><h2 className="font-semibold">{item.propertyName || item.city || 'Tenancy'}</h2><p className="text-sm text-text-secondary">{item.tenantEmail || 'Tenant account'} · {item.city || 'Location not recorded'}</p><p className="mt-1 text-xs text-text-secondary">{item.status === 'awaiting_tenant' ? 'Waiting for tenant confirmation' : item.status || 'Status not recorded'} · {item.tenancyId || item.id}</p></div><button onClick={() => onNavigate('screen-8-tenancy-overview')} className="rounded-lg border px-3 py-2 text-sm">View tenancy</button></article>)}</div>}
        {tenancies.length > 0 && <button onClick={() => onNavigate('screen-7-create-wizard')} className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white">Create tenancy draft</button>}
      </section>
    </main>
  </div>;
}
