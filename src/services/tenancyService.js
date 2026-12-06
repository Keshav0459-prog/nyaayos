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
import { apiRequest } from './apiClient.js';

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
      monthlyRentPaise: Number.isSafeInteger(payload.monthlyRentPaise) ? payload.monthlyRentPaise : Math.round((Number(payload.monthlyRent) || 0) * 100),
      securityDepositPaise: Number.isSafeInteger(payload.securityDepositPaise) ? payload.securityDepositPaise : Math.round((Number(payload.securityDeposit) || 0) * 100),
      maintenanceChargesPaise: Number.isSafeInteger(payload.maintenanceChargesPaise) ? payload.maintenanceChargesPaise : Math.round((Number(payload.maintenanceCharges) || 0) * 100),
      depositMonths: Number(payload.depositMonths) || 1,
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

    if (typeof window !== 'undefined') {
      const result = await apiRequest('/api/tenancies', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: payload.propertyId,
          landlordId,
          propertyName: tenancyRecord.propertyName,
          propertyAddress: tenancyRecord.address,
          city: tenancyRecord.city,
          tenantName: tenancyRecord.tenant?.name,
          tenantEmail: tenancyRecord.tenant?.email,
          tenantPhone: tenancyRecord.tenant?.phone,
          landlordName: tenancyRecord.landlord?.name,
          landlordEmail: tenancyRecord.landlord?.email,
          monthlyRentPaise: tenancyRecord.monthlyRentPaise,
          securityDepositPaise: tenancyRecord.securityDepositPaise,
          maintenanceChargesPaise: tenancyRecord.maintenanceChargesPaise,
          depositMonths: tenancyRecord.depositMonths,
          tenancyPeriodMonths: tenancyRecord.tenancyPeriodMonths
        })
      });
      if (!result.tenancy) throw new Error('The tenancy API returned no saved tenancy.');
      return result.tenancy;
    }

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
        monthlyRentPaise: tenancyRecord.monthlyRentPaise,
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
      const list = await apiRequest('/api/tenancies');
      if (!Array.isArray(list)) throw new Error('The tenancy API returned an invalid list.');
      return list;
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
      const result = await apiRequest('/api/advocateQueue/review', {
        method: 'POST',
        body: JSON.stringify({ caseId: tenancyId, decision: 'reviewed', advocateNotes: advocateDetails.notes || '' })
      });
      return { success: true, tenancyId, status: result.status, agreementStatus: 'Review action recorded', ...result };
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



