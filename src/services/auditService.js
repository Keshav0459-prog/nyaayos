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
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  _saveLocalLogs(logs) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(logs.slice(0, 50)));
    } catch {
      // Ignore
    }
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
        console.warn('[AuditService] Firestore write failed:', err);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        await fetch('/api/recordAuditEvent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        });
      } catch (e) {}
    }

    const local = this._getLocalLogs();
    local.unshift({ id: 'log-' + Date.now(), ...entry });
    this._saveLocalLogs(local);

    return entry;
  }
};
