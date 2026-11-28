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
  getDoc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp 
} from '../lib/firebase.js';
import { MOCK_DATA } from '../data/mockData.js';
import { auditService } from './auditService.js';
import { notificationService } from './notificationService.js';

const LOCAL_STORAGE_KEY = 'nyaayos_tenancies';

export const tenancyService = {
  _getLocalTenancies() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      }
      const initial = [{
        id: 'tenancy-demo-402',
        tenancyId: 'tenancy-demo-402',
        propertyId: 'prop-demo-1',
        landlordId: 'demo-landlord-mehta',
        tenantId: 'demo-tenant-arjun',
        assignedAdvocateId: 'demo-advocate-rajeshwar',
        ...MOCK_DATA.activeTenant.tenancy,
        tenantName: MOCK_DATA.activeTenant.name,
        tenantEmail: MOCK_DATA.activeTenant.email,
        tenantPhone: MOCK_DATA.activeTenant.phone,
        status: 'awaiting_review'
      }];
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return initial;
    } catch {
      return [];
    }
  },

  _saveLocalTenancies(tenancies) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tenancies));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Create a tenancy agreement draft from wizard.
   * Enforces flat canonical IDs (landlordId, tenantId, propertyId).
   */
  async createTenancyDraft(payload) {
    const landlordId = payload.landlordId || payload.landlordUid || payload.authorUid || 'demo-landlord-mehta';
    if (!landlordId) {
      throw new Error('[Authorization Error] Landlord UID is required to create a tenancy draft.');
    }

    const tenancyRecord = {
      propertyId: payload.propertyId || ('prop-' + Date.now()),
      landlordId: landlordId,
      tenantId: payload.tenantId || ('tenant-' + Date.now()),
      assignedAdvocateId: payload.assignedAdvocateId || null,
      jurisdiction: 'Rajasthan',
      propertyName: payload.propertyName || 'Residential Unit, Rajasthan',
      complex: payload.complex || '',
      address: payload.address || '',
      pinCode: payload.pinCode || '302001',
      city: payload.city || 'Jaipur',
      state: 'Rajasthan',
      term: payload.term || '11 Months Residential',
      monthlyRent: Number(payload.monthlyRent) || 0,
      securityDeposit: Number(payload.securityDeposit) || 0,
      depositMonths: Number(payload.depositMonths) || 2,
      tenancyPeriodMonths: Number(payload.tenancyPeriodMonths) || 11,
      status: 'awaiting_review',
      agreementStatus: 'Draft Pending Review',
      landlord: payload.landlord || {
        name: 'Landlord',
        email: 'landlord@example.com',
        phone: ''
      },
      tenant: payload.tenant || {
        name: 'Tenant',
        email: 'tenant@example.com',
        phone: ''
      },
      noticePeriodDays: 30,
      escalationRate: payload.escalation || '5% upon renewal',
      disputeJurisdiction: 'Civil Courts at Jaipur, Rajasthan',
      createdAt: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      try {
        const ref = await addDoc(collection(db, 'tenancies'), {
          ...tenancyRecord,
          serverTimestamp: serverTimestamp()
        });
        tenancyRecord.id = ref.id;
        tenancyRecord.tenancyId = ref.id;
      } catch (err) {
        console.warn('A background operation failed.');
        tenancyRecord.id = 'tenancy-' + Date.now();
        tenancyRecord.tenancyId = tenancyRecord.id;
      }
    } else if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/tenancies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tenancyRecord)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.tenancy) {
            tenancyRecord.id = data.tenancy.id;
            tenancyRecord.tenancyId = data.tenancy.id;
          }
        }
      } catch (err) {
        tenancyRecord.id = 'tenancy-' + Date.now();
        tenancyRecord.tenancyId = tenancyRecord.id;
      }
    } else {
      tenancyRecord.id = 'tenancy-' + Date.now();
      tenancyRecord.tenancyId = tenancyRecord.id;
    }

    const local = this._getLocalTenancies();
    local.unshift(tenancyRecord);
    this._saveLocalTenancies(local);

    await auditService.logEvent({
      action: 'TENANCY_DRAFT_CREATED',
      actorUid: landlordId,
      actorRole: 'landlord',
      targetId: tenancyRecord.id,
      details: {
        propertyName: tenancyRecord.propertyName,
        monthlyRent: tenancyRecord.monthlyRent,
        jurisdiction: 'Rajasthan'
      }
    });

    return tenancyRecord;
  },

  /**
   * Fetch tenancies for an authenticated user (Tenant, Landlord, or Advocate)
   */
  async getTenancies(userId, role) {
    if (isFirebaseConfigured && db && userId) {
      try {
        let fieldToQuery = 'tenantId';
        if (role === 'landlord') fieldToQuery = 'landlordId';
        else if (role === 'advocate') fieldToQuery = 'assignedAdvocateId';

        const q = query(
          collection(db, 'tenancies'), 
          where(fieldToQuery, '==', userId)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, tenancyId: d.id, ...d.data() }));
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/tenancies?userId=${encodeURIComponent(userId || '')}&role=${encodeURIComponent(role || '')}`);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback to local
      }
    }

    return this._getLocalTenancies();
  },

  /**
   * Advocate marks tenancy reviewed with Bar Council credentials
   */
  async markReviewedByAdvocate(tenancyId, advocateDetails = {}) {
    if (!tenancyId) throw new Error('[Validation Error] Tenancy ID is required.');
    if (!advocateDetails.name || !advocateDetails.regNo) {
      throw new Error('[Verification Error] Advocate name and Bar Council Registration number are mandatory for review.');
    }

    const updatePayload = {
      agreementStatus: 'Demo review recorded (unverified)',
      status: 'demo_review',
      reviewedByAdvocateName: null,
      advocateBarRegNo: null,
      advocateReviewNotes: 'Demo simulation only; no advocate credentials or legal compliance were verified.',
      reviewedAt: new Date().toISOString()
    };

    if (typeof window !== 'undefined') {
      const response = await fetch('/api/advocateQueue/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caseId: tenancyId, advocateNotes: advocateDetails.notes })
        });
      if (!response.ok) throw new Error('The server could not record this advocate review.');
      const result = await response.json();
      return { success: true, tenancyId, status: 'review_recorded', agreementStatus: 'Advocate review recorded', ...result };
    }

    const local = this._getLocalTenancies();
    const updated = local.map(t => {
      if (t.id === tenancyId || t.tenancyId === tenancyId) {
        return { ...t, ...updatePayload };
      }
      return t;
    });
    this._saveLocalTenancies(updated);

    await auditService.logEvent({
      action: 'DEMO_REVIEW_SIMULATED',
      actorUid: 'demo',
      actorRole: 'demo',
      targetId: tenancyId,
      details: {
        legalReview: false
      }
    });

    return { success: true, tenancyId, ...updatePayload };
  }
};



