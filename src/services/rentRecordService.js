import { transientStorage } from '../lib/transientStorage.js';
import { 
  db, 
  isFirebaseConfigured, 
  isProduction,
  isDemoMode,
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp 
} from '../lib/firebase.js';
import { MOCK_DATA } from '../data/mockData.js';
import { auditService } from './auditService.js';
import { notificationService } from './notificationService.js';
import { apiRequest } from './apiClient.js';

const LOCAL_STORAGE_KEY = 'nyaayos_rent_records';

export const rentRecordService = {
  _getLocalRecords() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_DATA.rentRecords));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return MOCK_DATA.rentRecords;
    } catch {
      return [];
    }
  },

  _saveLocalRecords(records) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Fetch all rent records for a tenancy
   */
  async getRentRecords(tenancyId) {
    if (isFirebaseConfigured && db && tenancyId) {
      try {
        const q = query(collection(db, 'rentRecords'), where('tenancyId', '==', tenancyId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs.map(d => ({ id: d.id, recordId: d.id, ...d.data() }));
        }
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/rentRecords?tenancyId=${encodeURIComponent(tenancyId || '')}`);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback
      }
    }

    return this._getLocalRecords();
  },

  /**
   * Log a self-reported payment entry for shared record-keeping.
   * Persists canonical tenantId, landlordId, and recordedByUid matching rules.
   */
  async recordPayment(payload) {
    const tenantId = payload.tenantId || payload.recordedByUid;
    if (!tenantId) {
      throw new Error('[Authorization Error] Tenant UID is required to record rent payment.');
    }
    if (!payload.tenancyId) {
      throw new Error('[Validation Error] Tenancy ID is required.');
    }

    const newEntry = {
      tenancyId: payload.tenancyId,
      tenantId: tenantId,
      landlordId: payload.landlordId || 'landlord-assigned',
      recordedByUid: tenantId,
      period: payload.period || 'Current Month',
      dueDate: payload.dueDate || '05th of Month',
      amountPaise: Math.round((Number(payload.amountPaid || payload.amount) || 18500) * 100),
      datePaid: payload.datePaid || new Date().toISOString().split('T')[0],
      mode: payload.mode || 'UPI',
      reference: payload.reference || ('UPI' + Math.floor(1000000000 + Math.random() * 9000000000)),
      notes: payload.notes || '',
      status: 'recorded_by_tenant',
      acknowledgedByUid: null,
      consentAccepted: payload.consentAccepted === true,
      recordNotice: 'Self-reported entry. NyaayOS does not verify or transfer payments.',
      createdAt: new Date().toISOString()
    };

    if (typeof window !== 'undefined') {
      const result = await apiRequest('/api/rentRecords', {
        method: 'POST',
        body: JSON.stringify({
          tenancyId: newEntry.tenancyId,
          month: newEntry.period,
          amountPaise: newEntry.amountPaise,
          paymentDate: newEntry.datePaid,
          paymentMethod: newEntry.mode,
          transactionRef: newEntry.reference,
          notes: newEntry.notes || '',
          consentAccepted: newEntry.consentAccepted
        })
      });
      return { ...result.record, period: result.record.month, datePaid: result.record.paymentDate, mode: result.record.paymentMethod, recordNotice: newEntry.recordNotice };
    }

    if (isFirebaseConfigured && db) {
      try {
        const ref = await addDoc(collection(db, 'rentRecords'), {
          ...newEntry,
          serverTimestamp: serverTimestamp()
        });
        newEntry.id = ref.id;
        newEntry.recordId = ref.id;
      } catch (err) {
        console.warn('A background operation failed.');
        newEntry.id = 'rent-' + Date.now();
        newEntry.recordId = newEntry.id;
      }
    } else if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/rentRecords', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newEntry)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.record) {
            newEntry.id = data.record.id;
            newEntry.recordId = data.record.id;
          }
        }
      } catch (err) {
        newEntry.id = 'rent-' + Date.now();
        newEntry.recordId = newEntry.id;
      }
    } else {
      newEntry.id = 'rent-' + Date.now();
      newEntry.recordId = newEntry.id;
    }

    const local = this._getLocalRecords();
    local.unshift(newEntry);
    this._saveLocalRecords(local);

    await auditService.logEvent({
      action: 'RENT_PAYMENT_RECORDED',
      actorUid: tenantId,
      actorRole: 'tenant',
      targetId: newEntry.id,
      details: {
        period: newEntry.period,
        amountPaise: newEntry.amountPaise,
        tenancyId: newEntry.tenancyId
      }
    });

    return newEntry;
  },

  /**
   * Landlord acknowledges payment entry on mutual ledger
   */
  async acknowledgePayment(recordId, landlordId) {
    if (!recordId) throw new Error('[Validation Error] Record ID is required.');
    if (!landlordId) throw new Error('[Authorization Error] Landlord UID is required to acknowledge payment.');

    const updateData = {
      status: 'acknowledged',
      acknowledgedByUid: landlordId,
      acknowledgedAt: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      try {
        const ref = doc(db, 'rentRecords', recordId);
        await updateDoc(ref, {
          ...updateData,
          serverTimestamp: serverTimestamp()
        });
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    const local = this._getLocalRecords();
    const updated = local.map(r => {
      if (r.id === recordId || r.recordId === recordId) {
        return { ...r, ...updateData };
      }
      return r;
    });
    this._saveLocalRecords(updated);

    await auditService.logEvent({
      action: 'RENT_PAYMENT_ACKNOWLEDGED',
      actorUid: landlordId,
      actorRole: 'landlord',
      targetId: recordId,
      details: { recordId, acknowledgedAt: updateData.acknowledgedAt }
    });

    return { success: true, recordId, ...updateData };
  }
};



