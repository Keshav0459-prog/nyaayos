import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';
import { AppSidebar } from '../components/Navigation';
import { apiRequest } from '../services/apiClient.js';

const formatDate = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export default function AdminScreen({ onNavigate, currentRole, onSwitchRole }) {
  const [managerRequests, setManagerRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [audit, setAudit] = useState({ integrity: null, events: [] });
  const [dbOverview, setDbOverview] = useState({ engine: '', dbFile: '', tables: [] });
  const [selectedTable, setSelectedTable] = useState('users');
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [requests, userRows, auditData, dbData] = await Promise.all([
        apiRequest('/api/admin/manager-requests'),
        apiRequest('/api/admin/users'),
        apiRequest('/api/admin/audit'),
        apiRequest('/api/admin/database').catch(() => ({ engine: '', dbFile: '', tables: [] }))
      ]);
      setManagerRequests(Array.isArray(requests) ? requests : []);
      setUsers(Array.isArray(userRows) ? userRows : []);
      setAudit(auditData || { integrity: null, events: [] });
      setDbOverview(dbData || { engine: '', dbFile: '', tables: [] });
    } catch (reason) {
      setError(reason.message || 'Administration data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const decide = async (uid, decision) => {
    setBusyUid(uid);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest(`/api/admin/manager-requests/${encodeURIComponent(uid)}/decision`, {
        method: 'POST', body: JSON.stringify({ decision })
      });
      setMessage(decision === 'approve' ? `${result.user.displayName} is now an approved manager. They must sign in again.` : 'The manager role request was rejected.');
      await loadData();
    } catch (reason) {
      setError(reason.message || 'The role request could not be updated.');
    } finally {
      setBusyUid('');
    }
  };

  const integrity = audit.integrity;
  const activeTable = (dbOverview.tables || []).find(t => t.name === selectedTable) || (dbOverview.tables || [])[0];

  return <div className="flex min-h-screen w-full flex-col bg-canvas md:flex-row">
    <AppSidebar currentScreen="screen-15-admin" onNavigate={onNavigate} currentRole={currentRole} onSwitchRole={onSwitchRole} />
    <main className="w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6 md:p-8">
      <header className="flex items-center gap-3">
        <button onClick={() => onNavigate('screen-4-tenant-dashboard')} aria-label="Back to workspace" className="rounded-lg p-2 hover:bg-surface-subtle"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-red-700" /><div><h1 className="font-serif text-2xl font-bold">Platform administration</h1><p className="text-sm text-text-secondary">Account requests, manager approval, and audit integrity.</p></div></div>
        <button onClick={loadData} disabled={loading} aria-label="Refresh administration data" className="ml-auto rounded-lg p-2 hover:bg-surface-subtle disabled:opacity-50"><RefreshCw className="h-4 w-4" /></button>
      </header>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      {loading && <p role="status">Loading administration records…</p>}

      <section className="space-y-3 rounded-xl border bg-white p-5">
        <div><h2 className="font-semibold">Manager role requests</h2><p className="text-sm text-text-secondary">Approval changes the account role, invalidates existing sessions, and records an audit event. Advocate verification remains an offline operator process.</p></div>
        {managerRequests.length === 0 && !loading ? <p className="py-4 text-sm text-text-secondary">No pending manager requests.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b text-xs uppercase text-text-secondary"><tr><th className="py-2 pr-3">Applicant</th><th className="py-2 pr-3">Registered email</th><th className="py-2 pr-3">Registered</th><th className="py-2 text-right">Decision</th></tr></thead><tbody>{managerRequests.map(user => <tr key={user.uid} className="border-b last:border-0"><td className="py-3 pr-3">{user.displayName || 'Name not recorded'}</td><td className="py-3 pr-3">{user.email}</td><td className="py-3 pr-3">{formatDate(user.createdAt)}</td><td className="py-3 text-right"><div className="inline-flex gap-2"><button disabled={busyUid === user.uid} onClick={() => decide(user.uid, 'approve')} className="rounded bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Approve</button><button disabled={busyUid === user.uid} onClick={() => decide(user.uid, 'reject')} className="rounded border px-3 py-1.5 text-xs disabled:opacity-50">Reject</button></div></td></tr>)}</tbody></table></div>}
      </section>

      <section className="space-y-3 rounded-xl border bg-white p-5">
        <div><h2 className="font-semibold">User list</h2><p className="text-sm text-text-secondary">Minimal account identifiers and role status only.</p></div>
        {users.length === 0 && !loading ? <p className="py-4 text-sm text-text-secondary">No user accounts found.</p> : <div className="max-h-80 overflow-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="sticky top-0 border-b bg-white text-xs uppercase text-text-secondary"><tr><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Email</th><th className="py-2 pr-3">Role</th><th className="py-2">Manager status</th></tr></thead><tbody>{users.map(user => <tr key={user.uid} className="border-b last:border-0"><td className="py-2.5 pr-3">{user.displayName || 'Name not recorded'}</td><td className="py-2.5 pr-3">{user.email}</td><td className="py-2.5 pr-3">{user.role}</td><td className="py-2.5">{user.agentStatus}</td></tr>)}</tbody></table></div>}
      </section>

      <section className="space-y-3 rounded-xl border bg-white p-5">
        <div><h2 className="font-semibold">Audit chain</h2><p className="text-sm text-text-secondary">Hash verification detects changed entries; it cannot prevent a database administrator from rewriting the full chain.</p></div>
        {integrity && <p role="status" className={`rounded-lg p-3 text-sm ${integrity.validHashes ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>{integrity.validHashes ? `${integrity.checked} hashed entries verified` : `Hash verification failed at ${integrity.firstInvalidId || 'an unknown entry'}`}. {integrity.legacyRows ? `${integrity.legacyRows} legacy entries lack hashes; the chain is incomplete.` : integrity.chainComplete ? 'No legacy hash gap was found.' : 'Chain completeness could not be established.'}</p>}
        {audit.events?.length ? <ol className="max-h-72 divide-y overflow-auto">{audit.events.map(event => <li key={event.id} className="flex flex-wrap gap-2 py-2 text-xs"><span className="font-semibold">{event.action}</span><span className="text-text-secondary">actor {event.actorUid || 'system'} · target {event.targetId || '—'} · {formatDate(event.timestamp)}</span></li>)}</ol> : !loading && <p className="py-3 text-sm text-text-secondary">No audit events are available.</p>}
      </section>

      <section className="space-y-3 rounded-xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Oracle VM SQLite Database Explorer</h2>
            <p className="text-xs text-text-secondary">{dbOverview.engine || 'SQLite'} · {dbOverview.dbFile || '/opt/nyaayos/server/data/nyaayos.sqlite3'}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(dbOverview.tables || []).map(tbl => (
              <button
                key={tbl.name}
                onClick={() => setSelectedTable(tbl.name)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${selectedTable === tbl.name ? 'bg-brand-primary text-white border-brand-primary' : 'bg-surface-subtle text-text-primary border-surface-border'}`}
              >
                {tbl.name} ({tbl.count})
              </button>
            ))}
          </div>
        </div>
        {activeTable && (
          <div className="overflow-x-auto max-h-96 border rounded-lg">
            {activeTable.rows?.length ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-subtle border-b sticky top-0 text-[10px] uppercase text-text-secondary">
                  <tr>
                    {Object.keys(activeTable.rows[0]).map(col => (
                      <th key={col} className="py-2 px-3 whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {activeTable.rows.map((row, idx) => (
                    <tr key={row.id || row.uid || idx} className="hover:bg-surface-subtle/40">
                      {Object.keys(activeTable.rows[0]).map(col => (
                        <td key={col} className="py-2 px-3 max-w-[220px] truncate" title={String(row[col] ?? '')}>
                          {row[col] === null || row[col] === undefined ? '—' : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-4 text-xs text-text-secondary">Table "{activeTable.name}" has 0 rows.</p>
            )}
          </div>
        )}
      </section>
    </main>
  </div>;
}
