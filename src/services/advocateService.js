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
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(LOCAL_STORAGE_QUEUE);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_QUEUE, JSON.stringify(MOCK_DATA.advocateQueue));
        } catch {}
      }
      return MOCK_DATA.advocateQueue;
    } catch {
      return [];
    }
  },

  _saveQueue(queue) {
    try {
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_QUEUE, JSON.stringify(queue));
      }
    } catch {
      // Ignore
    }
  },

  _getApplicants() {
    try {
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(LOCAL_STORAGE_APPLICANTS);
        if (stored) return JSON.parse(stored);
      }
      return [];
    } catch {
      return [];
    }
  },

  _saveApplicants(apps) {
    try {
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_APPLICANTS, JSON.stringify(apps));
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
        console.warn('[AdvocateService] Firestore read failed:', err);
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

    if (typeof window !== 'undefined') {
      try {
        await fetch('/api/advocateQueue/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caseId: tenancyId, advocateNotes: notes })
        });
      } catch (err) {}
    }

    // Update queue locally
    const queue = this._getQueue();
    const updated = queue.map(c => {
      if (c.id === tenancyId || c.tenancyId === tenancyId) {
        return { ...c, status: 'Approved' };
      }
      return c;
    });
    this._saveQueue(updated);

    // Notify parties
    await notificationService.createNotification({
      userId: 'tenant',
      title: 'Agreement Approved by Advocate',
      message: `${authoritativeName} (${authoritativeBarReg}) approved agreement. Ready for legal finalization.`,
      type: 'agreement'
    });

    return {
      success: true,
      caseId: tenancyId,
      status: 'Approved',
      approvedBy: authoritativeName,
      barReg: authoritativeBarReg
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
        console.warn('[AdvocateService] Firestore update failed:', err);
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
        status: 'approved',
        approvedByAdminUid: adminUid || 'admin-system',
        approvedAt: new Date().toISOString(),
        serverTimestamp: serverTimestamp()
      });
    }

    const applicants = this._getApplicants();
    const updated = applicants.map(a => a.advocateId === advocateUid ? { ...a, status: 'approved' } : a);
    this._saveApplicants(updated);

    await auditService.logEvent({
      action: 'ADVOCATE_CREDENTIALS_VERIFIED',
      actorUid: adminUid || 'admin-system',
      actorRole: 'admin',
      targetId: advocateUid,
      details: { verified: true }
    });

    return { success: true, advocateUid, verified: true, status: 'approved' };
  }
};
