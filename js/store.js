/**
 * Central POS - State Store Engine
 * إدارة الحالة المحلية وتخزين البيانات
 */

const STORE_KEY = 'central_pos_store_v1';
let memoryFallback = null;
const storeListeners = [];

function createEmptyStore() {
  const vfLines = {};
  for (let i = 1; i <= 10; i++) {
    vfLines[String(i)] = {
      number: '',
      label: 'خط ' + i,
      balance: 0,
      monthlyLimit: 0,
      transactions: []
    };
  }

  return {
    chargers: [],
    phones: [],
    headphones: [],
    speakers: [],
    transactions: [],
    vfLines: vfLines,
    shopSettings: {
      name: 'سنترال برو للموبايل والإكسسوارات',
      phone: '01000000000',
      address: 'الفرع الرئيسي',
      receiptFooter: 'شكراً لزيارتكم • البضاعة المباعة ترد وتستبدل خلال 14 يوماً وفقاً للقانون'
    },
    version: '1.0',
    lastUpdated: Date.now()
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw);
    const empty = createEmptyStore();

    // Ensure all required fields exist
    return {
      ...empty,
      ...parsed,
      vfLines: Object.assign({}, empty.vfLines, parsed.vfLines || {}),
      shopSettings: Object.assign({}, empty.shopSettings, parsed.shopSettings || {})
    };
  } catch (e) {
    console.warn('LocalStorage error, using memory fallback', e);
    return memoryFallback || createEmptyStore();
  }
}

function saveStore(data, triggerFirebase = true) {
  data.lastUpdated = Date.now();
  memoryFallback = data;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save to localStorage', e);
  }

  // Notify local in-tab subscribers
  storeListeners.forEach(cb => {
    try { cb(data); } catch (err) { console.error(err); }
  });

  // Dispatch custom event for cross-component communication
  window.dispatchEvent(new CustomEvent('pos-store-updated', { detail: data }));

  // Push to Firebase if enabled
  if (triggerFirebase && window.FirebaseSync && typeof window.FirebaseSync.pushToCloud === 'function') {
    window.FirebaseSync.pushToCloud(data);
  }
}

function subscribeToStore(cb) {
  storeListeners.push(cb);
  return () => {
    const idx = storeListeners.indexOf(cb);
    if (idx !== -1) storeListeners.splice(idx, 1);
  };
}

function resetStore() {
  const empty = createEmptyStore();
  saveStore(empty, true);
  return empty;
}

// Global Barcode Product Search across all categories
function findProductByBarcode(code) {
  if (!code) return null;
  const store = loadStore();
  const cleanCode = String(code).trim().toLowerCase();

  // Search in Chargers
  const charger = store.chargers.find(c => String(c.barcode || '').trim().toLowerCase() === cleanCode);
  if (charger) {
    return { item: charger, categoryKey: 'chargers', categoryName: 'شواحن ووصلات', price: Number(charger.price || 0), name: charger.name };
  }

  // Search in Headphones
  const hp = store.headphones.find(h => String(h.barcode || '').trim().toLowerCase() === cleanCode);
  if (hp) {
    return { item: hp, categoryKey: 'headphones', categoryName: 'سماعات', price: Number(hp.price || 0), name: hp.name };
  }

  // Search in Speakers
  const spk = store.speakers.find(s => String(s.barcode || '').trim().toLowerCase() === cleanCode);
  if (spk) {
    return { item: spk, categoryKey: 'speakers', categoryName: 'صبات', price: Number(spk.price || 0), name: spk.name };
  }

  // Search in Phones (Available only)
  const phone = store.phones.find(p => p.status !== 'sold' && String(p.barcode || '').trim().toLowerCase() === cleanCode);
  if (phone) {
    return { item: phone, categoryKey: 'phones', categoryName: 'مبيعات التليفونات', price: Number(phone.price || 0), name: phone.model };
  }

  return null;
}

// Generate Invoice Number
function generateInvoiceNumber() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${dateStr}-${rand}`;
}

// Expose globally
window.StoreEngine = {
  STORE_KEY,
  createEmptyStore,
  loadStore,
  saveStore,
  resetStore,
  subscribeToStore,
  findProductByBarcode,
  generateInvoiceNumber
};
