import { transientStorage } from '../lib/transientStorage.js';
import { 
  db, 
  isFirebaseConfigured, 
  isProduction,
  isDemoMode,
  collection, 
  addDoc, 
  doc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp 
} from '../lib/firebase.js';
import { MOCK_DATA } from '../data/mockData.js';
import { auditService } from './auditService.js';

const LOCAL_STORAGE_KEY = 'nyaayos_properties';

export const VALID_RAJASTHAN_CITIES = [
  'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Bhilwara', 'Alwar', 'Sikar'
];

export const propertyService = {
  _getLocalProperties() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_DATA.landlordProperties));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return MOCK_DATA.landlordProperties;
    } catch {
      return [];
    }
  },

  _saveLocalProperties(properties) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(properties));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Register a new property in Rajasthan.
   * Enforces Rajasthan jurisdiction and city allowlist.
   */
  async createProperty(arg1, arg2) {
    let landlordUid, propertyData;
    if (typeof arg1 === 'string') {
      landlordUid = arg1;
      propertyData = arg2 || {};
    } else {
      propertyData = arg1 || {};
      landlordUid = arg2 || propertyData.ownerId || propertyData.landlordUid;
    }

    if (!landlordUid) {
      throw new Error('[Authorization Error] Landlord UID is required to register a property.');
    }

    const city = propertyData.city || 'Jaipur';
    if (!VALID_RAJASTHAN_CITIES.includes(city)) {
      throw new Error(`[Jurisdiction Constraint] City '${city}' is not in the approved Rajasthan Municipal Corporation allowlist.`);
    }

    const record = {
      ownerId: landlordUid,
      landlordUid: landlordUid,
      name: propertyData.name || 'Residential Property',
      address: propertyData.address || '',
      city: city,
      state: 'Rajasthan',
      pincode: propertyData.pincode || propertyData.pin || '302001',
      propertyType: propertyData.propertyType || propertyData.type || 'Apartment',
      bhk: propertyData.bhk || '2 BHK',
      furnishing: propertyData.furnishing || 'Semi-Furnished',
      capacity: propertyData.capacity || 'Sole Owner',
      electricityKNumber: propertyData.kNumber || '',
      rent: Number(propertyData.rent) || 25000,
      deposit: Number(propertyData.deposit) || 50000,
      status: 'Vacant',
      createdAt: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      try {
        const docRef = await addDoc(collection(db, 'properties'), {
          ...record,
          serverTimestamp: serverTimestamp()
        });
        record.id = docRef.id;
        record.propertyId = docRef.id;
      } catch (err) {
        console.warn('A background operation failed.');
        record.id = 'prop-' + Date.now();
        record.propertyId = record.id;
      }
    } else if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/properties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.property) {
            record.id = data.property.id;
            record.propertyId = data.property.id;
          }
        }
      } catch (err) {
        record.id = 'prop-' + Date.now();
        record.propertyId = record.id;
      }
    } else {
      record.id = 'prop-' + Date.now();
      record.propertyId = record.id;
    }

    const local = this._getLocalProperties();
    local.unshift(record);
    this._saveLocalProperties(local);

    await auditService.logEvent({
      action: 'PROPERTY_REGISTERED',
      actorUid: landlordUid,
      actorRole: 'landlord',
      targetId: record.id,
      details: { name: record.name, city: record.city, state: 'Rajasthan' }
    });

    return record;
  },

  async addProperty(arg1, arg2) {
    return this.createProperty(arg1, arg2);
  },

  /**
   * Fetch properties owned by landlord
   */
  async getProperties(landlordUid) {
    if (isFirebaseConfigured && db && landlordUid) {
      try {
        const q = query(
          collection(db, 'properties'), 
          where('ownerId', '==', landlordUid)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, propertyId: d.id, ...d.data() }));
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/properties?ownerId=${encodeURIComponent(landlordUid || '')}`);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback
      }
    }

    return this._getLocalProperties();
  }
};



