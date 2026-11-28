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
import { tenancyService } from './tenancyService.js';
import { auditService } from './auditService.js';
import { notificationService } from './notificationService.js';

const LOCAL_STORAGE_QUEUE = 'nyaayos_advocate_queue';
const LOCAL_STORAGE_APPLICANTS = 'nyaayos_advocate_applicants';

export const advocateService = {
  _getQueue() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_QUEUE);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_QUEUE, JSON.stringify(MOCK_DATA.advocateQueue));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return MOCK_DATA.advocateQueue;
    } catch {
      return [];
    }
  },

  _saveQueue(queue) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_QUEUE, JSON.stringify(queue));
      }
    } catch {
      // Ignore
    }
  },

  _getApplicants() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_APPLICANTS);
        if (stored) return JSON.parse(stored);
      }
      const initial = [
        {
          id: 'adv-app-101',
          advocateId: 'adv-app-101',
          name: 'Adv. Suresh Mathur',
          email: 'suresh.mathur@barcouncil-rj.org',
          barRegNo: 'R/894/2015 (Rajasthan High Court)',
          regNo: 'R/894/2015',
          court: 'Rajasthan High Court (Jaipur Bench)',
          practiceCity: 'Jaipur',
          status: 'pending',
          date: '2026-11-10',
          submittedAt: '2026-11-10T10:00:00.000Z'
        },
        {
          id: 'adv-app-102',
          advocateId: 'adv-app-102',
          name: 'Adv. Meenakshi Purohit',
          email: 'm.purohit@lawchambers-rj.in',
          barRegNo: 'R/1102/2018 (Jodhpur Bench)',
          regNo: 'R/1102/2018',
          court: 'District & Sessions Court, Jodhpur',
          practiceCity: 'Jodhpur',
          status: 'pending',
          date: '2026-11-14',
          submittedAt: '2026-11-14T14:30:00.000Z'
        }
      ];
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_APPLICANTS, JSON.stringify(initial));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return initial;
    } catch {
      return [];
    }
  },

  async getApplicants() {
    return this._getApplicants();
  },

  async approveApplicant(advocateUid, adminUid) {
    const applicants = this._getApplicants();
    const updated = applicants.filter(a => a.id !== advocateUid && a.advocateId !== advocateUid);
    this._saveApplicants(updated);
    await auditService.logEvent({
      action: 'DEMO_ADVOCATE_APPLICATION_REVIEWED',
      actorUid: adminUid || 'admin-system',
      actorRole: 'admin',
      targetId: advocateUid,
      details: { credentialVerification: false, jurisdiction: 'Rajasthan' }
    });
    return updated;
  },

  async rejectApplicant(advocateUid, adminUid) {
    const applicants = this._getApplicants();
    const updated = applicants.filter(a => a.id !== advocateUid && a.advocateId !== advocateUid);
    this._saveApplicants(updated);
    await auditService.logEvent({
      action: 'ADVOCATE_CREDENTIALS_REJECTED',
      actorUid: adminUid || 'admin-system',
      actorRole: 'admin',
      targetId: advocateUid,
      details: { rejected: true }
    });
    return updated;
  },

  _saveApplicants(apps) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_APPLICANTS, JSON.stringify(apps));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Fetch live review queue for verified Rajasthan advocates.
   * Loads tenancies with status 'awaiting_review' or assigned to advocate.
   */
  async getQueue(advocateUid) {
    if (isFirebaseConfigured && db) {
      try {
        const q = query(
          collection(db, 'tenancies'),
          where('status', 'in', ['awaiting_review', 'reviewed_by_advocate'])
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs.map(d => {
            const data = d.data();
            return {
              id: d.id,
              tenancyId: d.id,
              property: data.propertyName || 'Rajasthan Tenancy Dossier',
              landlord: data.landlord?.name || 'Landlord',
              tenant: data.tenant?.name || 'Tenant',
              monthlyRent: data.monthlyRent || 0,
              securityDeposit: data.securityDeposit || 0,
              status: data.agreementStatus || data.status,
              rawStatus: data.status,
              assignedAdvocateId: data.assignedAdvocateId
            };
          });
        }
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/advocateQueue');
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback
      }
    }

    return this._getQueue();
  },

  /**
   * Advocate formally approves tenancy draft.
   * Updates the actual tenancy ID dynamically, never using a hardcoded ID.
   */
  async approveCase(tenancyId, advocateDetails, notes) {
    if (!tenancyId) {
      throw new Error('[Validation Error] Tenancy ID is required to execute approval.');
    }

    let authoritativeName = advocateDetails?.name || 'Adv. Rajeshwar Singh';
    let authoritativeBarReg = advocateDetails?.barReg || 'R/1429/2012 (Jaipur)';

    // Retrieve authoritative advocate profile from Firestore to prevent client-side credential spoofing
    if (isFirebaseConfigured && db && advocateDetails?.uid) {
      const userSnap = await getDoc(doc(db, 'users', advocateDetails.uid));
      if (!userSnap.exists() || !userSnap.data().verifiedAdvocate) {
        throw new Error('[Authorization Error] Only a verified advocate can approve a tenancy agreement.');
      }
      authoritativeName = userSnap.data().displayName || authoritativeName;

      const verifSnap = await getDoc(doc(db, 'advocateVerifications', advocateDetails.uid));
      if (verifSnap.exists() && verifSnap.data().barRegNo) {
        authoritativeBarReg = verifSnap.data().barRegNo;
      }
    }

    if (!authoritativeName || !authoritativeBarReg) {
      throw new Error('[Compliance Error] Advocate full name and Bar Council Registration number are legally required.');
    }

    // Update actual assigned tenancy
    await tenancyService.markReviewedByAdvocate(tenancyId, {
      uid: advocateDetails?.uid || 'advocate-user',
      name: authoritativeName,
      regNo: authoritativeBarReg,
      notes: notes
    });

    // Browser review is recorded by tenancyService through the trusted API.

    // Update queue locally
    const queue = this._getQueue();
    const updated = queue.map(c => {
      if (c.id === tenancyId || c.tenancyId === tenancyId) {
        return { ...c, status: 'Demo review recorded (unverified)' };
      }
      return c;
    });
    this._saveQueue(updated);

    // Notify parties
    await notificationService.createNotification({
      userId: 'tenant',
      title: 'Demo review status changed',
      message: 'Sample workspace data only. No advocate approval was issued.',
      type: 'agreement'
    });

    return {
      success: true,
      caseId: tenancyId,
      status: 'Demo review recorded (unverified)',
      approvedBy: null,
      barReg: null
    };
  },

  /**
   * Request changes on a draft
   */
  async requestChanges(caseId, notes) {
    if (!caseId) throw new Error('[Validation Error] Case ID is required.');
    if (!notes) throw new Error('[Validation Error] Review notes explaining required changes are mandatory.');

    if (isFirebaseConfigured && db) {
      try {
        const ref = doc(db, 'tenancies', caseId);
        await updateDoc(ref, {
          status: 'changes_requested',
          agreementStatus: 'Changes Requested by Counsel',
          advocateReviewNotes: notes,
          serverTimestamp: serverTimestamp()
        });
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    const queue = this._getQueue();
    const updated = queue.map(c => {
      if (c.id === caseId || c.tenancyId === caseId) {
        return { ...c, status: 'Changes Requested', notes };
      }
      return c;
    });
    this._saveQueue(updated);

    await auditService.logEvent({
      action: 'ADVOCATE_CHANGES_REQUESTED',
      actorUid: 'advocate-user',
      actorRole: 'advocate',
      targetId: caseId,
      details: { notes }
    });

    return { success: true, caseId, status: 'Changes Requested' };
  },

  /**
   * Submit Bar Council verification application
   */
  async submitVerificationApplication(applicantData) {
    const { uid, name, email, barRegNo, enrollmentYear, practiceCity } = applicantData;
    if (!uid || !barRegNo || !name) {
      throw new Error('[Validation Error] Incomplete advocate verification application.');
    }

    const dossier = {
      advocateId: uid,
      name,
      email,
      barRegNo,
      enrollmentYear: enrollmentYear || new Date().getFullYear(),
      practiceCity: practiceCity || 'Jaipur',
      status: 'pending',
      submittedAt: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'advocateVerifications', uid), {
        ...dossier,
        serverTimestamp: serverTimestamp()
      });
    }

    const applicants = this._getApplicants();
    applicants.push(dossier);
    this._saveApplicants(applicants);

    await auditService.logEvent({
      action: 'ADVOCATE_VERIFICATION_SUBMITTED',
      actorUid: uid,
      actorRole: 'advocate',
      targetId: uid,
      details: { barRegNo, practiceCity }
    });

    return { success: true, status: 'pending' };
  },

  /**
   * Admin approves advocate credentials
   */
  async adminApproveAdvocate(advocateUid, adminUid) {
    if (!advocateUid) throw new Error('[Validation Error] Advocate UID required for approval.');

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', advocateUid), {
        verifiedAdvocate: true,
        serverTimestamp: serverTimestamp()
      });

      await updateDoc(doc(db, 'advocateVerifications', advocateUid), {
        status: 'demo_reviewed',
        approvedByAdminUid: adminUid || 'admin-system',
        approvedAt: new Date().toISOString(),
        serverTimestamp: serverTimestamp()
      });
    }

    const applicants = this._getApplicants();
    const updated = applicants.map(a => a.advocateId === advocateUid ? { ...a, status: 'demo_reviewed' } : a);
    this._saveApplicants(updated);

    await auditService.logEvent({
      action: 'DEMO_ADVOCATE_APPLICATION_REVIEWED',
      actorUid: adminUid || 'admin-system',
      actorRole: 'admin',
      targetId: advocateUid,
      details: { credentialVerification: false }
    });

    return { success: true, advocateUid, verified: false, status: 'demo_reviewed' };
  }
};



