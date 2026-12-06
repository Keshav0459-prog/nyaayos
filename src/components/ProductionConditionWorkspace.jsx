import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, LogOut, Plus, RefreshCw } from 'lucide-react';
import { apiRequest } from '../services/apiClient.js';

export default function ProductionConditionWorkspace({ user, onSignOut, onBackHome }) {
  const [tenancies, setTenancies] = useState([]);
  const [tenancyId, setTenancyId] = useState('');
  const [reports, setReports] = useState([]);
  const [reportType, setReportType] = useState('move_in');
  const [activeReportId, setActiveReportId] = useState('');
  const [room, setRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [electricity, setElectricity] = useState('');
  const [water, setWater] = useState('');
  const [inventory, setInventory] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadTenancies = useCallback(async () => {
    const list = await apiRequest('/api/tenancies');
    const mine = Array.isArray(list)
      ? list.filter(item => item.tenantId === user?.uid || item.landlordId === user?.uid)
      : [];
    setTenancies(mine);
    setTenancyId(curr => curr || mine[0]?.id || mine[0]?.tenancyId || '');
  }, [user?.uid]);

  const loadReports = useCallback(async (id) => {
    if (!id) {
      setReports([]);
      return;
    }
    const data = await apiRequest(`/api/condition-reports?tenancyId=${encodeURIComponent(id)}`);
    const nextReports = Array.isArray(data?.reports) ? data.reports : [];
    setReports(nextReports);
    setActiveReportId(curr => (nextReports.some(r => r.id === curr) ? curr : (nextReports[0]?.id || '')));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    loadTenancies()
      .catch(err => { if (!cancelled) setError(err.message || 'Unable to load tenancies.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadTenancies]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadReports(tenancyId).catch(err => {
      if (!cancelled) setError(err.message || 'Unable to load condition reports.');
    });
    return () => { cancelled = true; };
  }, [tenancyId, loadReports]);

  const activeReport = reports.find(r => r.id === activeReportId) || reports[0] || null;

  const runMutation = async (fn, message) => {
    setSaving(true);
    setError('');
    setStatusMsg('');
    try {
      await fn();
      await loadReports(tenancyId);
      setStatusMsg(message);
      return true;
    } catch (err) {
      setError(err.message || 'The request could not be completed.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleCreateReport = () => runMutation(async () => {
    const res = await apiRequest('/api/condition-reports', {
      method: 'POST',
      body: JSON.stringify({ tenancyId, reportType })
    });
    if (res?.report?.id) setActiveReportId(res.report.id);
  }, 'Condition report created and saved to SQLite.');

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!activeReport) return;
    const meterReadings = Object.fromEntries(
      [['electricity', electricity], ['water', water]].filter(([, v]) => v.trim())
    );
    const inventoryList = inventory.split('\n').map(v => v.trim()).filter(Boolean);
    return runMutation(
      () => apiRequest(`/api/condition-reports/${encodeURIComponent(activeReport.id)}/items`, {
        method: 'POST',
        body: JSON.stringify({ room, notes, meterReadings, inventory: inventoryList })
      }),
      'Room inspection item saved.'
    ).then((ok) => {
      if (ok) {
        setRoom('');
        setNotes('');
        setElectricity('');
        setWater('');
        setInventory('');
      }
    });
  };

  const handleConfirm = () => runMutation(
    () => apiRequest(`/api/condition-reports/${encodeURIComponent(activeReport.id)}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ confirmed: true })
    }),
    'Authenticated in-app confirmation saved.'
  );

  const canConfirm = ['tenant', 'landlord'].includes(user?.role);
  const alreadyConfirmed = user?.role === 'tenant'
    ? Boolean(activeReport?.tenantConfirmedAt)
    : Boolean(activeReport?.landlordConfirmedAt);

  return (
    <main id="main-content" className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-surface rounded-2xl border border-surface-border shadow-card-modern p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary block">
            Closed Pilot Workspace &bull; {user?.role || 'tenant'}
          </span>
          <h1 className="font-serif text-2xl font-bold text-text-primary mt-0.5">
            Condition Report
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Signed in as <strong>{user?.displayName || user?.email}</strong>. Entries persist to the Express/SQLite backend.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="btn-tactile px-3.5 py-2 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface text-xs font-semibold text-text-primary"
          >
            Public Home
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-surface hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-text-primary"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
          {error}
        </p>
      )}
      {statusMsg && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          {statusMsg}
        </p>
      )}

      {loading ? (
        <p role="status" className="text-xs text-text-secondary p-4">Loading linked tenancies from API…</p>
      ) : tenancies.length === 0 ? (
        <section className="rounded-2xl border border-surface-border bg-surface p-6 space-y-2">
          <h2 className="font-serif text-lg font-bold text-text-primary">No linked tenancy found</h2>
          <p className="text-xs text-text-secondary">
            Only tenancies linked to this pre-provisioned account in SQLite are shown here.
          </p>
        </section>
      ) : (
        <>
          <section className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4 shadow-card-modern">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label className="flex-1 min-w-[220px] text-xs font-bold text-text-primary">
                Linked Tenancy
                <select
                  className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2.5 text-xs font-medium"
                  value={tenancyId}
                  onChange={(e) => { setTenancyId(e.target.value); setActiveReportId(''); }}
                >
                  {tenancies.map(item => (
                    <option key={item.id || item.tenancyId} value={item.id || item.tenancyId}>
                      {item.propertyName || item.city || 'Rajasthan'} ({item.status || 'active'})
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => loadReports(tenancyId).catch(err => setError(err.message))}
                aria-label="Refresh condition reports"
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-surface-border bg-surface-subtle hover:bg-surface text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-surface-border">
              <label className="text-xs font-bold text-text-primary">
                Report Type
                <select
                  className="mt-1 block rounded-lg border border-surface-border bg-surface-subtle p-2 text-xs font-medium"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <option value="move_in">Move-in</option>
                  <option value="move_out">Move-out</option>
                </select>
              </label>
              <button
                type="button"
                disabled={saving || !tenancyId}
                onClick={handleCreateReport}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-brand-primary hover:bg-brand-dark px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Report</span>
              </button>
              <label className="text-xs font-bold text-text-primary flex-1 min-w-[200px]">
                Saved Reports
                <select
                  className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 text-xs font-medium"
                  value={activeReport?.id || ''}
                  onChange={(e) => setActiveReportId(e.target.value)}
                >
                  <option value="">Select a report</option>
                  {reports.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.reportType.replace('_', ' ')} · {r.status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {activeReport && (
            <>
              <section className="rounded-2xl border border-surface-border bg-surface p-5 space-y-4 shadow-card-modern">
                <h2 className="font-serif text-lg font-bold text-text-primary">Room-by-Room Observations</h2>
                {activeReport.items?.length ? (
                  <ul className="space-y-2.5">
                    {activeReport.items.map(item => (
                      <li key={item.id} className="rounded-xl bg-surface-subtle border border-surface-border p-3.5 text-xs space-y-1">
                        <strong className="text-text-primary block">{item.room}</strong>
                        <p className="text-text-primary">{item.notes}</p>
                        <p className="text-[11px] text-text-secondary">
                          Meters: {Object.entries(item.meterReadings || {}).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'None'}
                          {' · '}
                          Inventory: {(item.inventory || []).join(', ') || 'None'}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-text-secondary">No room items have been recorded yet.</p>
                )}

                {activeReport.status !== 'locked' && (
                  <form onSubmit={handleAddItem} className="grid gap-3 sm:grid-cols-2 pt-3 border-t border-surface-border text-xs">
                    <label className="font-bold text-text-primary">
                      Room / Area
                      <input
                        required
                        maxLength={80}
                        value={room}
                        onChange={(e) => setRoom(e.target.value)}
                        placeholder="e.g. Living Room"
                        className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 font-normal"
                      />
                    </label>
                    <label className="font-bold text-text-primary">
                      Notes
                      <textarea
                        required
                        maxLength={2000}
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Wall condition, fixtures, etc."
                        className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 font-normal"
                      />
                    </label>
                    <label className="font-bold text-text-primary">
                      Electricity Meter
                      <input
                        maxLength={80}
                        value={electricity}
                        onChange={(e) => setElectricity(e.target.value)}
                        placeholder="e.g. 4120 kWh"
                        className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 font-normal numeral-tabular"
                      />
                    </label>
                    <label className="font-bold text-text-primary">
                      Water Meter
                      <input
                        maxLength={80}
                        value={water}
                        onChange={(e) => setWater(e.target.value)}
                        placeholder="e.g. 210 KL"
                        className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 font-normal numeral-tabular"
                      />
                    </label>
                    <label className="font-bold text-text-primary sm:col-span-2">
                      Inventory (one item per line)
                      <textarea
                        rows={2}
                        value={inventory}
                        onChange={(e) => setInventory(e.target.value)}
                        placeholder="Ceiling fan&#10;Geyser"
                        className="mt-1 block w-full rounded-lg border border-surface-border bg-surface-subtle p-2 font-normal"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-tactile sm:col-span-2 rounded-xl bg-brand-primary hover:bg-brand-dark text-white font-bold py-2.5 px-4 disabled:opacity-50"
                    >
                      {saving ? 'Saving…' : 'Save Room Details'}
                    </button>
                  </form>
                )}
              </section>

              <section className="rounded-2xl border border-surface-border bg-surface p-5 space-y-3 shadow-card-modern">
                <h2 className="inline-flex items-center gap-2 font-serif text-lg font-bold text-text-primary">
                  <ClipboardCheck className="w-4 h-4 text-brand-primary" aria-hidden="true" />
                  <span>Party Confirmations</span>
                </h2>
                <p className="text-xs text-text-primary">
                  Tenant: <strong>{activeReport.tenantConfirmedAt ? 'Confirmed' : 'Pending'}</strong>
                  {' · '}
                  Landlord: <strong>{activeReport.landlordConfirmedAt ? 'Confirmed' : 'Pending'}</strong>
                  {' · '}
                  Status: <strong className="uppercase">{activeReport.status}</strong>
                </p>
                {activeReport.status !== 'locked' && canConfirm && (
                  <button
                    type="button"
                    disabled={saving || alreadyConfirmed}
                    onClick={handleConfirm}
                    className="btn-tactile rounded-xl bg-brand-primary hover:bg-brand-dark px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {alreadyConfirmed ? `Confirmed as ${user.role}` : `Confirm as ${user.role}`}
                  </button>
                )}
                {activeReport.status === 'locked' && (
                  <p role="status" className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    Both parties confirmed; this condition report is locked.
                  </p>
                )}
                <p className="text-[11px] text-text-secondary">
                  Authenticated in-app confirmation records your session user&apos;s agreement to these entries. It is not an SMS/email code, e-sign, or formal identity check.
                </p>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
