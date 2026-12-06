import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient.js';

const toPaise = value => Number.isFinite(Number(value)) ? Math.round(Number(value) * 100) : NaN;

export default function TenancyInviteScreen({ onNavigate, currentRole, onSwitchRole }) {
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [maintenance, setMaintenance] = useState('0');
  const [periodMonths, setPeriodMonths] = useState('11');
  const [startDate, setStartDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await apiRequest('/api/properties');
      const owned = Array.isArray(rows) ? rows : [];
      setProperties(owned);
      setPropertyId(current => owned.some(item => item.id === current || item.propertyId === current) ? current : owned[0]?.id || owned[0]?.propertyId || '');
    } catch (reason) {
      setError(reason.message || 'Your properties could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProperties(); }, [loadProperties]);
  useEffect(() => {
    const property = properties.find(item => (item.id || item.propertyId) === propertyId);
    if (!property) return;
    if (Number.isSafeInteger(property.monthlyRentPaise)) setRent((property.monthlyRentPaise / 100).toFixed(2));
    if (Number.isSafeInteger(property.securityDepositPaise)) setDeposit((property.securityDepositPaise / 100).toFixed(2));
  }, [properties, propertyId]);

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setCreated(null);
    try {
      const result = await apiRequest('/api/tenancies', {
        method: 'POST',
        body: JSON.stringify({
          propertyId,
          tenantEmail: tenantEmail.trim(),
          monthlyRentPaise: toPaise(rent),
          securityDepositPaise: toPaise(deposit),
          maintenanceChargesPaise: toPaise(maintenance),
          tenancyPeriodMonths: Number(periodMonths),
          startDate: startDate || ''
        })
      });
      setCreated(result.tenancy);
      setTenantEmail('');
    } catch (reason) {
      setError(reason.message || 'The tenancy draft could not be created.');
    } finally {
      setSubmitting(false);
    }
  };

  return <div className="flex min-h-screen w-full flex-col bg-canvas md:flex-row">
    <AppSidebar currentScreen="screen-7-create-wizard" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="w-full max-w-3xl flex-1 space-y-5 p-4 sm:p-6 md:p-8">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-5-landlord-dashboard')} aria-label="Back to properties" className="rounded-lg p-2 hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-serif text-2xl font-bold">Create tenancy draft</h1><p className="text-sm text-text-secondary">Create a saved draft for an existing tenant account to review.</p></div>
        <button onClick={loadProperties} disabled={loading} aria-label="Refresh properties" className="ml-auto rounded-lg p-2 hover:bg-surface-subtle disabled:opacity-50"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {created && <section role="status" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"><h2 className="font-semibold">Draft saved for tenant review</h2><p>The draft is linked to the registered account and will appear in that account's workspace. No email was sent. Tenant acceptance does not sign an agreement.</p><p className="text-xs">Reference: {created.tenancyId || created.id}</p></section>}
      {loading ? <p role="status">Loading your properties…</p> : properties.length === 0 ? <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-semibold">No registered property is available</h2><p className="text-sm text-text-secondary">Register a property first. A manager account approved by an administrator is required for both actions.</p><button onClick={() => onNavigate('screen-6-property-details')} className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white">Register property</button></section> : <form onSubmit={submit} className="space-y-5 rounded-xl border bg-white p-5">
        <label className="block text-sm font-medium">Property<select required value={propertyId} onChange={event => setPropertyId(event.target.value)} className="mt-1 block w-full rounded-lg border p-2">{properties.map(item => <option key={item.id || item.propertyId} value={item.id || item.propertyId}>{item.name} · {item.city}</option>)}</select></label>
        <label className="block text-sm font-medium">Registered tenant account email<input required type="email" maxLength={254} autoComplete="email" value={tenantEmail} onChange={event => setTenantEmail(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /><span className="mt-1 block text-xs text-text-secondary">The tenant must already have an account. This creates an in-app review item; no email or OTP is sent.</span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Monthly rent (INR)<input required type="number" min="0.01" step="0.01" value={rent} onChange={event => setRent(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <label className="text-sm font-medium">Security deposit (INR)<input required type="number" min="0" step="0.01" value={deposit} onChange={event => setDeposit(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <label className="text-sm font-medium">Monthly maintenance (INR)<input required type="number" min="0" step="0.01" value={maintenance} onChange={event => setMaintenance(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <label className="text-sm font-medium">Tenancy period (months)<input required type="number" min="1" max="60" step="1" value={periodMonths} onChange={event => setPeriodMonths(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
          <label className="text-sm font-medium sm:col-span-2">Proposed start date (optional)<input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} className="mt-1 block w-full rounded-lg border p-2" /></label>
        </div>
        <p className="rounded-lg bg-surface-subtle p-3 text-xs text-text-secondary">Amounts are saved in integer paise. A draft is not a signed agreement or proof of payment. Account email verification is not yet configured, so this workflow remains unavailable for real-user launch.</p>
        <button type="submit" disabled={submitting || !propertyId} className="rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{submitting ? 'Saving draft…' : 'Save draft for tenant review'}</button>
      </form>}
    </main>
  </div>;
}
