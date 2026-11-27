/**
 * Central POS - Firebase Cloud Sync Engine
 * مزامنة البيانات السحابية في الوقت الفعلي مع فايربيز
 */

const FIREBASE_CONFIG_KEY = 'central_pos_firebase_config';
let firebaseApp = null;
let firestoreDb = null;
let unsubscribeFirestore = null;
let syncStatus = 'offline'; // 'offline', 'connecting', 'connected', 'syncing', 'error'

const FirebaseSync = {
  status: 'offline',
  lastSync: null,

  // Load saved config
  getConfig() {
    try {
      const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  // Save config
  saveConfig(config) {
    try {
      localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
    } catch (e) {
      console.error('Failed to save Firebase config', e);
    }
  },

  // Remove config
  removeConfig() {
    localStorage.removeItem(FIREBASE_CONFIG_KEY);
    this.disconnect();
  },

  // Update UI Status Indicators
  updateStatusUI(status, message = '') {
    this.status = status;
    const badge = document.getElementById('firebase-status-badge');
    const dot = document.getElementById('firebase-status-dot');
    const text = document.getElementById('firebase-status-text');
    const lastSyncEl = document.getElementById('firebase-last-sync');

    if (!badge) return;

    if (status === 'connected') {
      badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/20 border border-success/40 text-on-surface text-label-sm cursor-pointer hover:bg-success/30 transition-all';
      if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-success animate-pulse-sync';
      if (text) text.textContent = 'سحابة فايربيز: متصل ومزامن';
    } else if (status === 'syncing') {
      badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/40 text-on-surface text-label-sm cursor-pointer hover:bg-primary/30 transition-all';
      if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-primary animate-spin';
      if (text) text.textContent = 'جاري المزامنة مع فايربيز...';
    } else if (status === 'error') {
      badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full bg-error/20 border border-error/40 text-on-surface text-label-sm cursor-pointer hover:bg-error/30 transition-all';
      if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-error';
      if (text) text.textContent = 'خطأ في اتصال فايربيز';
    } else {
      badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant text-label-sm cursor-pointer hover:bg-surface-container-high transition-all';
      if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-slate-500';
      if (text) text.textContent = 'فايربيز: وضع محلي (اضغط للربط)';
    }

    if (lastSyncEl && this.lastSync) {
      lastSyncEl.textContent = 'آخر مزامنة: ' + new Date(this.lastSync).toLocaleTimeString('ar-EG');
    }
  },

  // Initialize Firebase connection
  async init(userConfig = null) {
    const config = userConfig || this.getConfig();
    if (!config || !config.apiKey || !config.projectId) {
      this.updateStatusUI('offline');
      return false;
    }

    try {
      this.updateStatusUI('syncing');

      // Check if Firebase SDK is loaded
      if (typeof firebase === 'undefined') {
        console.warn('Firebase SDK not loaded on window.');
        this.updateStatusUI('error', 'مكتبة فايربيز لم يتم تحميلها');
        return false;
      }

      // Initialize or get existing app
      if (!firebase.apps.length) {
        firebaseApp = firebase.initializeApp(config);
      } else {
        firebaseApp = firebase.app();
      }

      firestoreDb = firebase.firestore();

      // Enable offline persistence if possible
      try {
        await firestoreDb.enablePersistence({ synchronizeTabs: true });
      } catch (err) {
        // Persistence can fail if already enabled or multiple tabs
      }

      // Setup Realtime Listener on Central Document
      const docRef = firestoreDb.collection('central_pos').doc('main_store');

      if (unsubscribeFirestore) {
        unsubscribeFirestore();
      }

      unsubscribeFirestore = docRef.onSnapshot((doc) => {
        if (doc.exists) {
          const cloudData = doc.data();
          const localStore = window.StoreEngine.loadStore();

          // Only update if cloud has newer timestamp
          if (!localStore.lastUpdated || (cloudData.lastUpdated && cloudData.lastUpdated > localStore.lastUpdated)) {
            console.log('Received newer updates from Firebase Cloud Sync');
            window.StoreEngine.saveStore(cloudData, false); // Don't bounce back
            this.lastSync = Date.now();
            this.updateStatusUI('connected');
            window.dispatchEvent(new CustomEvent('pos-cloud-synced', { detail: cloudData }));
          }
        } else {
          // Document does not exist yet, push current local store
          this.pushToCloud(window.StoreEngine.loadStore());
        }
        this.lastSync = Date.now();
        this.updateStatusUI('connected');
      }, (err) => {
        console.error('Firestore snapshot listener error:', err);
        this.updateStatusUI('error', err.message);
      });

      this.updateStatusUI('connected');
      return true;
    } catch (err) {
      console.error('Firebase initialization error:', err);
      this.updateStatusUI('error', err.message);
      return false;
    }
  },

  // Disconnect Firebase
  disconnect() {
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }
    this.updateStatusUI('offline');
  },

  // Push Local Data to Firebase Cloud
  async pushToCloud(storeData) {
    const config = this.getConfig();
    if (!config || !firestoreDb) return;

    try {
      this.updateStatusUI('syncing');
      const docRef = firestoreDb.collection('central_pos').doc('main_store');
      
      const payload = {
        ...storeData,
        lastUpdated: Date.now()
      };

      await docRef.set(payload, { merge: true });
      this.lastSync = Date.now();
      this.updateStatusUI('connected');
    } catch (err) {
      console.error('Error pushing data to Firebase:', err);
      this.updateStatusUI('error', err.message);
    }
  },

  // Manual Pull from Cloud
  async pullFromCloud() {
    if (!firestoreDb) {
      const ok = await this.init();
      if (!ok) throw new Error('يرجى ضبط بيانات فايربيز أولاً');
    }
    this.updateStatusUI('syncing');
    const docRef = firestoreDb.collection('central_pos').doc('main_store');
    const doc = await docRef.get();
    if (doc.exists) {
      const cloudData = doc.data();
      window.StoreEngine.saveStore(cloudData, false);
      this.lastSync = Date.now();
      this.updateStatusUI('connected');
      return cloudData;
    } else {
      throw new Error('لا توجد بيانات مخزنة على السحابة بعد.');
    }
  }
};

window.FirebaseSync = FirebaseSync;

// Auto-init on load if config exists
window.addEventListener('DOMContentLoaded', () => {
  FirebaseSync.init();
});
