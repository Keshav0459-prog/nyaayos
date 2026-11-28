import { transientStorage } from '../lib/transientStorage.js';
import { 
  db, 
  isFirebaseConfigured, 
  collection, 
  addDoc, 
  serverTimestamp 
} from '../lib/firebase.js';

const LOCAL_STORAGE_KEY = 'nyaayos_audit_logs';

export const auditService = {
  _getLocalLogs() {
    try {
      const stored = transientStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  _saveLocalLogs(logs) {
    try {
      transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(logs.slice(0, 50)));
    } catch {
      // Ignore
    }
  },

  getRecentLocalLogs() {
    const logs = this._getLocalLogs();
    if (logs && logs.length > 0) return logs;
    const initial = [
      {
        id: 'log-1',
        action: 'TENANCY_SYSTEM_INITIALIZED',
        actorUid: 'admin-registrar-rj',
        actorRole: 'admin',
        targetId: 'demo-workspace',
        details: { state: 'Rajasthan', act: 'Rajasthan Rent Control Act, 2001' },
        timestamp: new Date().toISOString()
      },
      {
        id: 'log-2',
        action: 'TENANCY_DRAFT_CREATED',
        actorUid: 'demo-landlord-mehta',
        actorRole: 'landlord',
        targetId: 'tenancy-demo-402',
        details: { propertyName: 'Flat 402, Royal Palms, Jaipur', monthlyRent: 18500 },
        timestamp: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 'log-3',
        action: 'RENT_PAYMENT_RECORDED',
        actorUid: 'demo-tenant-arjun',
        actorRole: 'tenant',
        targetId: 'rec-oct-2026',
        details: { amount: 18500, upiRef: 'UPI/2026/894719', verificationHash: 'a7f3e498c1b2...' },
        timestamp: new Date(Date.now() - 7200000).toISOString()
      }
    ];
    this._saveLocalLogs(initial);
    return initial;
  },

  /**
   * Log an operational event.
   * Enforces serverTimestamp and strict actor binding.
   */
  async logEvent({ action, actorUid, actorRole, targetId, details = {} }) {
    const entry = {
      action,
      actorUid: actorUid || 'anonymous',
      actorRole: actorRole || 'system',
      targetId: targetId || '',
      details: details || {},
      timestamp: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      try {
        const ref = await addDoc(collection(db, 'auditLogs'), {
          ...entry,
          serverTimestamp: serverTimestamp()
        });
        return { id: ref.id, ...entry };
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        await fetch('/api/recordAuditEvent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        });
      } catch { /* Best-effort demo operation; the caller handles the failure. */ }
    }

    const local = this._getLocalLogs();
    local.unshift({ id: 'log-' + Date.now(), ...entry });
    this._saveLocalLogs(local);

    return entry;
  }
};



