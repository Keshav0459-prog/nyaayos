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

const LOCAL_STORAGE_KEY = 'nyaayos_notifications';

export const notificationService = {
  _getLocalNotifications() {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        const stored = transientStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      }
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        try {
          transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_DATA.notifications));
        } catch { /* Best-effort demo operation; the caller handles the failure. */ }
      }
      return MOCK_DATA.notifications;
    } catch {
      return [];
    }
  },

  _saveLocalNotifications(notifs) {
    try {
      if (typeof window !== 'undefined' || typeof transientStorage !== 'undefined') {
        transientStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notifs));
      }
    } catch {
      // Ignore
    }
  },

  /**
   * Fetch private notifications for an authenticated user
   */
  async getNotifications(userId) {
    if (isFirebaseConfigured && db && userId) {
      try {
        const notifRef = collection(db, 'notifications');
        const q = query(notifRef, where('userId', '==', userId));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          return snapshot.docs.map(d => ({ id: d.id, notificationId: d.id, ...d.data() }));
        }
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/notifications?userId=${encodeURIComponent(userId || '')}`);
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) return list;
        }
      } catch (err) {
        // Fallback
      }
    }

    return this._getLocalNotifications();
  },

  /**
   * Push a notification to a specific user
   * Canonical schema: userId, title, message, type, read, createdAt
   */
  async createNotification({ userId, title, message, type = 'system' }) {
    if (!userId) {
      throw new Error('[Validation Error] Recipient userId is required for notification dispatch.');
    }

    const newNotif = {
      userId: userId,
      title: title || 'Notification',
      message: message || '',
      type: type,
      read: false,
      time: 'Just now',
      createdAt: new Date().toISOString()
    };

    if (isFirebaseConfigured && db) {
      try {
        const ref = await addDoc(collection(db, 'notifications'), {
          ...newNotif,
          serverTimestamp: serverTimestamp()
        });
        return { id: ref.id, notificationId: ref.id, ...newNotif };
      } catch (err) {
        console.warn('A background operation failed.');
        newNotif.id = 'notif-' + Date.now();
        newNotif.notificationId = newNotif.id;
      }
    } else if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/dispatchNotification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenancyId: 'tenancy-demo-402',
            recipientUid: userId,
            title,
            message,
            type
          })
        });
        if (res.ok) {
          const data = await res.json();
          newNotif.id = data.notificationId || ('notif-' + Date.now());
          newNotif.notificationId = newNotif.id;
        }
      } catch (err) {
        newNotif.id = 'notif-' + Date.now();
        newNotif.notificationId = newNotif.id;
      }
    } else {
      newNotif.id = 'notif-' + Date.now();
      newNotif.notificationId = newNotif.id;
    }

    const local = this._getLocalNotifications();
    local.unshift(newNotif);
    this._saveLocalNotifications(local);

    return newNotif;
  },

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId) {
    if (!notificationId) return;

    if (isFirebaseConfigured && db) {
      try {
        const ref = doc(db, 'notifications', notificationId);
        await updateDoc(ref, {
          read: true,
          serverTimestamp: serverTimestamp()
        });
      } catch (err) {
        console.warn('A background operation failed.');
      }
    }

    const local = this._getLocalNotifications();
    const updated = local.map(n => {
      if (n.id === notificationId || n.notificationId === notificationId) {
        return { ...n, read: true };
      }
      return n;
    });
    this._saveLocalNotifications(updated);
  }
};



