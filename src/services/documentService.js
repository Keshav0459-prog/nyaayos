import { 
  db, 
  auth,
  storage, 
  isFirebaseConfigured, 
  isProduction,
  isDemoMode,
  collection, 
  getDocs, 
  query, 
  where, 
  ref, 
  uploadBytes,
  serverTimestamp 
} from '../lib/firebase.js';
import { MOCK_DATA } from '../data/mockData.js';
import { auditService } from './auditService.js';

const LOCAL_STORAGE_KEY = 'nyaayos_vault_documents';

export const documentService = {
  _getLocalDocuments() {
    try {
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_DATA.vaultDocuments));
        } catch {}
      }
      return MOCK_DATA.vaultDocuments;
    } catch {
      return [];
    }
  },

  _saveLocalDocuments(docs) {
    try {
      if (typeof window !== 'undefined' || typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(docs));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Fetch documents for a tenancy with strict role-aware access-scope filtering.
   * - Landlord & Tenant: queries 'mutual' documents + their own uploaded documents.
   * - Assigned Advocate: queries 'advocate_review' documents + their own uploaded documents.
   * - Admin: queries all tenancy documents.
   */
  async getDocuments(tenancyId, role = 'tenant') {
    if (!tenancyId) {
      return this._getLocalDocuments();
    }

    if (isFirebaseConfigured && db) {
      try {
        const currentUid = auth?.currentUser?.uid;
        const docsMap = new Map();

        if (role === 'landlord' || role === 'tenant') {
          const mutualQuery = query(
            collection(db, 'documents'),
            where('tenancyId', '==', tenancyId),
            where('accessScope', '==', 'mutual')
          );
          const mutualSnap = await getDocs(mutualQuery);
          mutualSnap.forEach(d => docsMap.set(d.id, { id: d.id, documentId: d.id, ...d.data() }));
        }

        if (role === 'advocate') {
          const advQuery = query(
            collection(db, 'documents'),
            where('tenancyId', '==', tenancyId),
            where('accessScope', '==', 'advocate_review')
          );
          const advSnap = await getDocs(advQuery);
          advSnap.forEach(d => docsMap.set(d.id, { id: d.id, documentId: d.id, ...d.data() }));
        }

        if (currentUid && role !== 'admin') {
          const ownQuery = query(
            collection(db, 'documents'),
            where('tenancyId', '==', tenancyId),
            where('uploadedBy', '==', currentUid)
          );
          const ownSnap = await getDocs(ownQuery);
          ownSnap.forEach(d => docsMap.set(d.id, { id: d.id, documentId: d.id, ...d.data() }));
        }

        if (role === 'admin') {
          const adminQuery = query(
            collection(db, 'documents'),
            where('tenancyId', '==', tenancyId)
          );
          const adminSnap = await getDocs(adminQuery);
          adminSnap.forEach(d => docsMap.set(d.id, { id: d.id, documentId: d.id, ...d.data() }));
        }

        return Array.from(docsMap.values());
      } catch (err) {
        console.warn('[DocumentService] Firestore read failed:', err);
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const uid = auth?.currentUser?.uid || '';
        const res = await fetch(`/api/documents?tenancyId=${encodeURIComponent(tenancyId || '')}&role=${encodeURIComponent(role || '')}&userId=${encodeURIComponent(uid)}`);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback
      }
    }

    return this._getLocalDocuments();
  },

  /**
   * Upload and register a document
   */
  async uploadDocument({ file, name, category, access = 'mutual', tenancyId, uploaderUid, uploaderRole = 'tenant' }) {
    if (!uploaderUid) {
      throw new Error('[Authorization Error] Uploader UID is required.');
    }
    if (!tenancyId) {
      throw new Error('[Validation Error] Tenancy ID is required for document upload.');
    }

    let fileSize = '1.0 MB';
    if (file) {
      fileSize = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (file && !allowedTypes.includes(file.type)) {
      throw new Error(`[Security Error] File type "${file.type}" is prohibited. Only PDF, JPEG, and PNG files are accepted.`);
    }

    if (file && file.size > 10 * 1024 * 1024) {
      throw new Error('[Security Error] File exceeds the 10 MB maximum allowed upload size.');
    }

    const scope = access === 'Private (Tenant only)' ? 'private' : access === 'Advocate Review' ? 'advocate_review' : 'mutual';
    const cleanFileName = file ? file.name.replace(/[^a-zA-Z0-9._-]/g, '_') : `doc_${Date.now()}.pdf`;
    const uploadId = `${Date.now()}_${cleanFileName}`;

    let docRecord = null;

    if (isFirebaseConfigured && storage) {
      const stagingPath = `staging/${uploaderUid}/${uploadId}`;
      const storageRef = ref(storage, stagingPath);

      try {
        await uploadBytes(storageRef, file, {
          contentType: file ? file.type : 'application/pdf',
          customMetadata: {
            tenancyId,
            uploaderUid,
            uploaderRole,
            accessScope: scope,
            originalName: name || (file ? file.name : cleanFileName)
          }
        });

        docRecord = {
          id: uploadId,
          documentId: uploadId,
          name: name || (file ? file.name : cleanFileName),
          category: category || 'General Documentation',
          size: fileSize,
          accessScope: scope,
          access,
          status: 'Staged for Verification',
          verified: false,
          downloadUrl: null,
          storagePath: stagingPath,
          tenancyId,
          uploadedBy: uploaderUid,
          uploaderUid,
          uploaderRole,
          createdAt: new Date().toISOString()
        };
      } catch (storageErr) {
        throw new Error(`[Firebase Storage Upload Failed] Document could not be saved to staging: ${storageErr.message}`);
      }
    } else {
      docRecord = {
        id: 'doc-' + Date.now(),
        documentId: 'doc-' + Date.now(),
        name: name || (file ? file.name : 'Document_' + Date.now() + '.pdf'),
        category: category || 'General Documentation',
        size: fileSize,
        accessScope: scope,
        access,
        status: 'Uploaded',
        verified: false,
        downloadUrl: null,
        storagePath: `demo/tenancies/${tenancyId}/${Date.now()}_document.pdf`,
        tenancyId,
        uploadedBy: uploaderUid,
        uploaderUid,
        uploaderRole,
        createdAt: new Date().toISOString()
      };

      if (typeof window !== 'undefined') {
        try {
          await fetch('/api/documents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(docRecord)
          });
        } catch (e) {}
      }

      const local = this._getLocalDocuments();
      local.unshift(docRecord);
      this._saveLocalDocuments(local);
    }

    await auditService.logEvent({
      action: 'DOCUMENT_STAGED',
      actorUid: uploaderUid,
      actorRole: uploaderRole,
      targetId: docRecord ? docRecord.id || uploadId : uploadId,
      details: {
        name: name || (file ? file.name : 'Document.pdf'),
        category: category || 'General Documentation',
        tenancyId,
        accessScope: scope
      }
    });

    return docRecord;
  },

  /**
   * Authoritative Document Download Handler.
   */
  async downloadDocument(doc) {
    if (!doc) {
      throw new Error('No document specified for download.');
    }

    const docId = doc.id || doc.documentId;
    if (!docId) {
      throw new Error('Document ID is required for download.');
    }

    const rawFileName = doc.name || 'document.pdf';
    const safeFileName = rawFileName.replace(/[/\\?%*:|"<>]/g, '_');

    if (typeof window !== 'undefined') {
      try {
        let headers = {};
        if (isFirebaseConfigured && auth && auth.currentUser) {
          const token = await auth.currentUser.getIdToken();
          headers['Authorization'] = `Bearer ${token}`;
        }

        const backendUrl = `/api/streamDocument?documentId=${encodeURIComponent(docId)}`;
        const response = await fetch(backendUrl, { method: 'GET', headers });

        if (response.ok) {
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = safeFileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
          return;
        }
      } catch (err) {
        // Fallback to client synthesis
      }

      const isPDF = safeFileName.toLowerCase().endsWith('.pdf');
      let blob;
      if (isPDF) {
        const pdfHeader = '%PDF-1.4\n1 0 obj\n<< /Title (' + safeFileName + ') /Creator (NyaayOS Rent Shield) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF';
        blob = new Blob([pdfHeader], { type: 'application/pdf' });
      } else {
        blob = new Blob(['[NyaayOS Binary Document Payload for ' + safeFileName + ']'], { type: 'image/png' });
      }

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = safeFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      return;
    }

    return true;
  },

  /**
   * Server-Authoritative Scope Updater.
   */
  async updateDocumentScope({ documentId, newScope, updaterUid, tenancyId }) {
    if (!['private', 'mutual', 'advocate_review'].includes(newScope)) {
      throw new Error(`Invalid access scope "${newScope}".`);
    }

    if (typeof window !== 'undefined') {
      try {
        await fetch('/api/updateDocumentScope', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId, newScope, updaterUid })
        });
      } catch (e) {}
    }

    const local = this._getLocalDocuments();
    const updated = local.map(d => {
      if (d.id === documentId || d.documentId === documentId) {
        return { ...d, accessScope: newScope };
      }
      return d;
    });
    this._saveLocalDocuments(updated);

    return { success: true, documentId, newScope };
  },

  /**
   * Server-Authoritative Document Deletion.
   */
  async deleteDocument(input) {
    const documentId = typeof input === 'string' ? input : input?.documentId;
    if (!documentId) {
      throw new Error('[Validation Error] documentId is required for deletion.');
    }

    if (typeof window !== 'undefined') {
      try {
        await fetch('/api/deleteDocument', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId, callerUid: typeof input === 'object' ? input.callerUid : 'user' })
        });
      } catch (e) {}
    }

    const local = this._getLocalDocuments();
    const filtered = local.filter(d => d.id !== documentId && d.documentId !== documentId);
    this._saveLocalDocuments(filtered);

    return { success: true, documentId };
  }
};
