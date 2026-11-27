/**
 * Central POS - Main Application Controller
 * المتحكم الرئيسي للشاشات والمبيعات والعمليات
 */

// Global State
let currentPage = 'dashboard';
let currentVfLine = 1;
let currentSubcatFilter = 'all';
let currentPhoneFilter = 'all';
let activeCart = [];
let pendingConfirmAction = null;

// ==========================================
// Navigation & Routing
// ==========================================

function navigateTo(page, param = null) {
  currentPage = page;
  if (page === 'vf-cash' && param) {
    currentVfLine = Number(param) || 1;
  }
  
  // Update URL hash
  if (page === 'vf-cash') {
    window.location.hash = `#vf-cash?line=${currentVfLine}`;
  } else {
    window.location.hash = `#${page}`;
  }

  updateSidebarActiveState();
  renderActivePage();

  // Close mobile sidebar if open
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar && !sidebar.classList.contains('hidden') && window.innerWidth < 1024) {
    sidebar.classList.add('hidden');
  }

  // Scroll to top of main workspace
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleHashChange() {
  const hash = window.location.hash.replace('#', '') || 'dashboard';
  if (hash.startsWith('vf-cash')) {
    const parts = hash.split('?line=');
    const line = parts[1] ? Number(parts[1]) : 1;
    currentPage = 'vf-cash';
    currentVfLine = line;
  } else {
    currentPage = hash.split('?')[0] || 'dashboard';
  }
  updateSidebarActiveState();
  renderActivePage();
}

window.addEventListener('hashchange', handleHashChange);

function updateSidebarActiveState() {
  const links = document.querySelectorAll('[data-nav-target]');
  links.forEach(link => {
    const target = link.getAttribute('data-nav-target');
    const lineParam = link.getAttribute('data-nav-line');

    let isActive = false;
    if (target === currentPage) {
      if (currentPage === 'vf-cash' && lineParam) {
        isActive = (Number(lineParam) === Number(currentVfLine));
      } else if (currentPage !== 'vf-cash') {
        isActive = true;
      }
    }

    if (isActive) {
      link.className = link.className.replace(/text-on-surface-variant hover:bg-surface-container/g, '');
      link.classList.add('bg-primary', 'text-on-primary');
    } else {
      link.classList.remove('bg-primary', 'text-on-primary');
      link.classList.add('text-on-surface-variant', 'hover:bg-surface-container', 'hover:text-on-surface');
    }
  });

  // Ensure Vodafone submenu expands if vf-cash is active
  const vfSubmenu = document.getElementById('vf-submenu');
  const vfChevron = document.getElementById('vf-chevron');
  if (vfSubmenu && currentPage === 'vf-cash') {
    vfSubmenu.classList.remove('hidden');
    if (vfChevron) vfChevron.textContent = 'expand_less';
  }
}

function toggleVfMenu() {
  const menu = document.getElementById('vf-submenu');
  const chevron = document.getElementById('vf-chevron');
  if (!menu) return;
  const isHidden = menu.classList.contains('hidden');
  if (isHidden) {
    menu.classList.remove('hidden');
    if (chevron) chevron.textContent = 'expand_less';
  } else {
    menu.classList.add('hidden');
    if (chevron) chevron.textContent = 'expand_more';
  }
}

function toggleMobileMenu() {
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) {
    sidebar.classList.toggle('hidden');
  }
}

// ==========================================
// Page Renderers
// ==========================================

function renderActivePage() {
  const views = ['dashboard', 'vf-cash', 'chargers', 'phones', 'headphones', 'speakers'];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.add('hidden');
  });

  const activeViewEl = document.getElementById(`view-${currentPage}`);
  if (activeViewEl) {
    activeViewEl.classList.remove('hidden');
  }

  // Render specific content
  switch (currentPage) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'vf-cash':
      renderVfCashPage();
      break;
    case 'chargers':
      renderChargersPage();
      break;
    case 'phones':
      renderPhonesPage();
      break;
    case 'headphones':
      renderHeadphonesPage();
      break;
    case 'speakers':
      renderSpeakersPage();
      break;
  }
}

// ------------------------------------------
// 1. Dashboard
// ------------------------------------------

function renderDashboard() {
  const store = window.StoreEngine.loadStore();
  const dailySales = (store.transactions || []).reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const vfTotal = Object.values(store.vfLines || {}).reduce((sum, l) => sum + Number(l.balance || 0), 0);
  const invCount = (store.chargers?.length || 0) + 
                   (store.headphones?.length || 0) + 
                   (store.speakers?.length || 0) + 
                   (store.phones?.filter(p => p.status !== 'sold').length || 0);

  const kpiDailySales = document.getElementById('kpi-daily-sales');
  const kpiCashDrawer = document.getElementById('kpi-cash-drawer');
  const kpiVfTotal = document.getElementById('kpi-vf-total');
  const kpiInvCount = document.getElementById('kpi-inventory-count');

  if (kpiDailySales) kpiDailySales.textContent = dailySales.toLocaleString('en-US');
  if (kpiCashDrawer) kpiCashDrawer.textContent = dailySales.toLocaleString('en-US');
  if (kpiVfTotal) kpiVfTotal.textContent = vfTotal.toLocaleString('en-US');
  if (kpiInvCount) kpiInvCount.textContent = invCount.toLocaleString('en-US');

  // Recent Transactions Table
  const tbody = document.getElementById('recent-transactions-body');
  if (tbody) {
    if (!store.transactions || store.transactions.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="6" class="px-4 py-10 text-center">
          <div class="flex flex-col items-center gap-2">
            <span class="material-symbols-outlined text-4xl text-on-surface-variant">receipt_long</span>
            <p class="font-body text-body-md text-on-surface-variant">لا توجد مبيعات مسجلة حتى الآن — ابدأ بمسح باركود أو البيع من الأقسام</p>
          </div>
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = store.transactions.map(t => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3 font-mono text-mono-md text-on-primary-container">${t.invoiceNo || '—'}</td>
          <td class="px-4 py-3 font-body text-body-md text-on-surface font-medium">${t.title}</td>
          <td class="px-4 py-3 font-body text-body-md text-on-surface-variant">${t.category}</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(t.amount).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums">${t.time}</td>
          <td class="px-4 py-3 text-left">
            <div class="flex items-center gap-1 justify-end">
              <button type="button" onclick="printReceiptFromHistory('${t.id}')" title="طباعة إيصال" class="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-primary hover:text-on-primary transition-colors">
                <span class="material-symbols-outlined text-title-md">print</span>
              </button>
              <button type="button" onclick="deleteTransaction('${t.id}')" title="حذف" class="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
                <span class="material-symbols-outlined text-title-md">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }
  }

  renderCart();
}

function printReceiptFromHistory(txId) {
  const store = window.StoreEngine.loadStore();
  const tx = (store.transactions || []).find(t => String(t.id) === String(txId));
  if (tx && window.ReceiptEngine) {
    window.ReceiptEngine.openReceiptModal(tx);
  }
}

function deleteTransaction(txId) {
  openConfirmModal('حذف المعاملة', 'هل أنت متأكد من حذف هذه المعاملة من السجل نهائياً؟', () => {
    const store = window.StoreEngine.loadStore();
    store.transactions = (store.transactions || []).filter(t => String(t.id) !== String(txId));
    window.StoreEngine.saveStore(store);
    renderDashboard();
    showFeedback('تم حذف المعاملة بنجاح', false);
  });
}

// ------------------------------------------
// 2. Vodafone Cash (10 Dedicated Lines)
// ------------------------------------------

function renderVfCashPage() {
  const store = window.StoreEngine.loadStore();
  const line = (store.vfLines && store.vfLines[String(currentVfLine)]) || {
    number: '',
    label: `خط ${currentVfLine}`,
    balance: 0,
    monthlyLimit: 0,
    transactions: []
  };

  // Render Line Selector Pills
  const pillsContainer = document.getElementById('vf-line-pills');
  if (pillsContainer) {
    let pillsHtml = '';
    for (let i = 1; i <= 10; i++) {
      const l = store.vfLines ? store.vfLines[String(i)] : null;
      const isCurrent = (i === currentVfLine);
      const activeClass = isCurrent 
        ? 'bg-primary text-on-primary font-bold shadow-sm' 
        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high';
      const label = (l && l.label) ? l.label : `خط ${i}`;
      pillsHtml += `
        <button type="button" onclick="switchVfLine(${i})" class="px-3.5 py-1.5 rounded-full text-label-sm border border-outline-variant transition-all ${activeClass}">
          ${label}
        </button>
      `;
    }
    pillsContainer.innerHTML = pillsHtml;
  }

  // Set line heading & form values
  const heading = document.getElementById('vf-line-heading');
  if (heading) heading.textContent = `فودافون كاش — ${line.label}`;

  const labelInput = document.getElementById('vf-line-label-input');
  const numberInput = document.getElementById('vf-line-number-input');
  const balanceInput = document.getElementById('vf-line-balance-input');
  const limitInput = document.getElementById('vf-line-limit-input');

  if (labelInput) labelInput.value = line.label || '';
  if (numberInput) numberInput.value = line.number || '';
  if (balanceInput) balanceInput.value = line.balance || 0;
  if (limitInput) limitInput.value = line.monthlyLimit || 0;

  // Display Cards
  const balanceDisplay = document.getElementById('vf-line-balance-display');
  const limitDisplay = document.getElementById('vf-line-limit-display');
  if (balanceDisplay) balanceDisplay.textContent = `${Number(line.balance || 0).toLocaleString('en-US')} ج.م`;
  if (limitDisplay) limitDisplay.textContent = `${Number(line.monthlyLimit || 0).toLocaleString('en-US')} ج.م`;

  // Render Line Transactions Table
  const tbody = document.getElementById('vf-transactions-body');
  if (tbody) {
    const txs = line.transactions || [];
    if (txs.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="6" class="px-4 py-8 text-center text-on-surface-variant">
          لا توجد معاملات مسجلة على هذا الخط حتى الآن.
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = txs.map(t => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3">
            <span class="inline-flex items-center px-2.5 py-1 rounded-full text-label-sm ${t.type === 'in' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}">
              ${t.type === 'in' ? 'إيداع / استلام (+)' : 'سحب / تحويل (-)'}
            </span>
          </td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(t.amount).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface-variant tabular-nums">${Number(t.commission || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3 font-body text-body-md text-on-surface-variant">${t.notes || '—'}</td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums">${t.date || ''} ${t.time || ''}</td>
          <td class="px-4 py-3 text-left">
            <button type="button" onclick="deleteVfTransaction('${t.id}')" title="حذف" class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
              <span class="material-symbols-outlined text-title-md">delete</span>
            </button>
          </td>
        </tr>
      `).join('');
    }
  }
}

function switchVfLine(lineNum) {
  currentVfLine = Number(lineNum);
  window.location.hash = `#vf-cash?line=${currentVfLine}`;
  updateSidebarActiveState();
  renderVfCashPage();
}

function saveVfLineSettings(e) {
  e.preventDefault();
  const store = window.StoreEngine.loadStore();
  if (!store.vfLines) store.vfLines = {};
  if (!store.vfLines[String(currentVfLine)]) {
    store.vfLines[String(currentVfLine)] = { transactions: [] };
  }

  const line = store.vfLines[String(currentVfLine)];
  line.label = document.getElementById('vf-line-label-input').value.trim() || `خط ${currentVfLine}`;
  line.number = document.getElementById('vf-line-number-input').value.trim();
  line.balance = parseFloat(document.getElementById('vf-line-balance-input').value) || 0;
  line.monthlyLimit = parseFloat(document.getElementById('vf-line-limit-input').value) || 0;

  window.StoreEngine.saveStore(store);
  renderVfCashPage();
  updateSidebarActiveState();
  showFeedback('تم حفظ إعدادات الخط ورصيده بنجاح', false);
}

function addVfTransaction(e) {
  e.preventDefault();
  const type = document.getElementById('vf-tx-type').value;
  const amount = parseFloat(document.getElementById('vf-tx-amount').value);
  const commission = parseFloat(document.getElementById('vf-tx-commission').value) || 0;
  const notes = document.getElementById('vf-tx-notes').value.trim();

  if (!amount || amount <= 0) {
    showFeedback('يرجى إدخال مبلغ صحيح', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  const line = store.vfLines[String(currentVfLine)];
  if (!line) return;

  if (!line.transactions) line.transactions = [];

  const now = new Date();
  const tx = {
    id: Date.now() + Math.random(),
    type: type, // 'in' or 'out'
    amount: amount,
    commission: commission,
    notes: notes,
    date: now.toLocaleDateString('ar-EG'),
    time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    timestamp: Date.now()
  };

  // Adjust balance and limit
  if (type === 'in') {
    line.balance = Number(line.balance || 0) + amount;
  } else {
    line.balance = Math.max(0, Number(line.balance || 0) - amount);
    if (line.monthlyLimit > 0) {
      line.monthlyLimit = Math.max(0, Number(line.monthlyLimit) - amount);
    }
  }

  line.transactions.unshift(tx);
  window.StoreEngine.saveStore(store);

  // Reset form inputs
  document.getElementById('vf-tx-amount').value = '';
  document.getElementById('vf-tx-commission').value = '0';
  document.getElementById('vf-tx-notes').value = '';

  renderVfCashPage();
  showFeedback('تم تسجيل عملية الخط بنجاح', false);
}

function deleteVfTransaction(txId) {
  openConfirmModal('حذف المعاملة', 'هل تريد حذف هذه العملية من سجل الخط؟', () => {
    const store = window.StoreEngine.loadStore();
    const line = store.vfLines[String(currentVfLine)];
    if (!line) return;

    line.transactions = (line.transactions || []).filter(t => String(t.id) !== String(txId));
    window.StoreEngine.saveStore(store);
    renderVfCashPage();
    showFeedback('تم حذف المعاملة من الخط', false);
  });
}

// ------------------------------------------
// 3. Chargers & Cables (5 Subcategories)
// ------------------------------------------

const CHARGER_SUBCATS = [
  'شاحن',
  'رأس شاحن',
  'وصلة شحن عريضة',
  'وصلة شحن عادية',
  'وصلة شحن رفيعة'
];

function renderChargersPage() {
  const store = window.StoreEngine.loadStore();
  const items = store.chargers || [];

  // Filter Tabs
  const tabsContainer = document.getElementById('chargers-subcat-tabs');
  if (tabsContainer) {
    const allActive = (currentSubcatFilter === 'all');
    let tabsHtml = `
      <button type="button" onclick="setChargerFilter('all')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${allActive ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        الكل (${items.length})
      </button>
    `;

    CHARGER_SUBCATS.forEach(sub => {
      const count = items.filter(i => i.subcat === sub).length;
      const isActive = (currentSubcatFilter === sub);
      tabsHtml += `
        <button type="button" onclick="setChargerFilter('${sub}')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${isActive ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
          ${sub} (${count})
        </button>
      `;
    });
    tabsContainer.innerHTML = tabsHtml;
  }

  // Table
  const tbody = document.getElementById('chargers-table-body');
  if (tbody) {
    const filtered = (currentSubcatFilter === 'all') 
      ? items 
      : items.filter(i => i.subcat === currentSubcatFilter);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="7" class="px-4 py-10 text-center text-on-surface-variant">
          <div class="flex flex-col items-center gap-2">
            <span class="material-symbols-outlined text-4xl">cable</span>
            <p class="font-body text-body-md">لا توجد أصناف في هذا التصنيف — استخدم النموذج أعلاه لإضافة صنف جديد</p>
          </div>
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = filtered.map(item => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3 font-body text-body-md text-on-surface font-semibold">${item.name}</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-full text-label-sm bg-surface-container-high text-on-primary-container border border-outline-variant">
              ${item.subcat}
            </span>
          </td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums">${item.barcode || '—'}</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface-variant tabular-nums">${Number(item.cost || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(item.price || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-md text-label-md font-bold ${Number(item.qty) > 0 ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}">
              ${item.qty} قطعة
            </span>
          </td>
          <td class="px-4 py-3 text-left">
            <div class="flex items-center gap-1.5 justify-end">
              <button type="button" onclick="quickSellItem('chargers', '${item.id}')" ${Number(item.qty) <= 0 ? 'disabled' : ''} class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-label-sm hover:bg-primary-container disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <span class="material-symbols-outlined text-base">point_of_sale</span>
                <span>بيع سريع</span>
              </button>
              <button type="button" onclick="deleteItem('chargers', '${item.id}')" title="حذف" class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
                <span class="material-symbols-outlined text-title-md">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }
  }
}

function setChargerFilter(sub) {
  currentSubcatFilter = sub;
  renderChargersPage();
}

function addChargerItem(e) {
  e.preventDefault();
  const name = document.getElementById('charger-name').value.trim();
  const subcat = document.getElementById('charger-subcat').value;
  const barcode = document.getElementById('charger-barcode').value.trim();
  const cost = parseFloat(document.getElementById('charger-cost').value) || 0;
  const price = parseFloat(document.getElementById('charger-price').value) || 0;
  const qty = parseInt(document.getElementById('charger-qty').value, 10) || 1;

  if (!name || price <= 0) {
    showFeedback('يرجى إدخال اسم الصنف وسعر البيع', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  if (!store.chargers) store.chargers = [];

  store.chargers.unshift({
    id: Date.now() + Math.random(),
    name,
    subcat,
    barcode,
    cost,
    price,
    qty,
    createdAt: Date.now()
  });

  window.StoreEngine.saveStore(store);

  // Clear form
  document.getElementById('charger-name').value = '';
  document.getElementById('charger-barcode').value = '';
  document.getElementById('charger-cost').value = '';
  document.getElementById('charger-price').value = '';
  document.getElementById('charger-qty').value = '1';

  renderChargersPage();
  showFeedback(`تمت إضافة ${name} إلى المخزون بنجاح`, false);
}

// ------------------------------------------
// 4. Phones Sales & Stock
// ------------------------------------------

function renderPhonesPage() {
  const store = window.StoreEngine.loadStore();
  const phones = store.phones || [];

  // Filter Tabs
  const tabsContainer = document.getElementById('phones-filter-tabs');
  if (tabsContainer) {
    const totalCount = phones.length;
    const availCount = phones.filter(p => p.status !== 'sold').length;
    const soldCount = phones.filter(p => p.status === 'sold').length;

    tabsContainer.innerHTML = `
      <button type="button" onclick="setPhoneFilter('all')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentPhoneFilter === 'all' ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        الكل (${totalCount})
      </button>
      <button type="button" onclick="setPhoneFilter('available')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentPhoneFilter === 'available' ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        متاح للبيع (${availCount})
      </button>
      <button type="button" onclick="setPhoneFilter('sold')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentPhoneFilter === 'sold' ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        تم البيع (${soldCount})
      </button>
    `;
  }

  // Table
  const tbody = document.getElementById('phones-table-body');
  if (tbody) {
    let filtered = phones;
    if (currentPhoneFilter === 'available') filtered = phones.filter(p => p.status !== 'sold');
    if (currentPhoneFilter === 'sold') filtered = phones.filter(p => p.status === 'sold');

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="7" class="px-4 py-10 text-center text-on-surface-variant">
          <div class="flex flex-col items-center gap-2">
            <span class="material-symbols-outlined text-4xl">smartphone</span>
            <p class="font-body text-body-md">لا توجد أجهزة تليفون مسجلة — استخدم النموذج أعلاه لتسجيل جهاز</p>
          </div>
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = filtered.map(phone => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3">
            <div class="font-body text-body-md text-on-surface font-semibold">${phone.model}</div>
            <div class="font-body text-label-sm text-on-surface-variant">${phone.notes || 'بدون ملاحظات'}</div>
          </td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-full text-label-sm ${phone.condition === 'جديد' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}">
              ${phone.condition}
            </span>
          </td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-primary-container tabular-nums">${phone.barcode || '—'}</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface-variant tabular-nums">${Number(phone.cost || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(phone.price || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-label-sm ${phone.status === 'sold' ? 'bg-surface-container-high text-on-surface-variant border border-outline' : 'bg-success/20 text-success'}">
              <span class="w-1.5 h-1.5 rounded-full ${phone.status === 'sold' ? 'bg-slate-400' : 'bg-success'}"></span>
              <span>${phone.status === 'sold' ? 'تم البيع' : 'متاح بالمحل'}</span>
            </span>
          </td>
          <td class="px-4 py-3 text-left">
            <div class="flex items-center gap-1.5 justify-end">
              ${phone.status !== 'sold' ? `
                <button type="button" onclick="sellPhoneItem('${phone.id}')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-label-sm hover:bg-primary-container transition-colors">
                  <span class="material-symbols-outlined text-base">point_of_sale</span>
                  <span>بيع الجهاز</span>
                </button>
              ` : `
                <span class="text-label-sm text-on-surface-variant px-2">مُباع</span>
              `}
              <button type="button" onclick="deleteItem('phones', '${phone.id}')" title="حذف" class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
                <span class="material-symbols-outlined text-title-md">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }
  }
}

function setPhoneFilter(filter) {
  currentPhoneFilter = filter;
  renderPhonesPage();
}

function addPhoneItem(e) {
  e.preventDefault();
  const model = document.getElementById('phone-model').value.trim();
  const barcode = document.getElementById('phone-barcode').value.trim();
  const condition = document.getElementById('phone-condition').value;
  const cost = parseFloat(document.getElementById('phone-cost').value) || 0;
  const price = parseFloat(document.getElementById('phone-price').value) || 0;
  const notes = document.getElementById('phone-notes').value.trim();

  if (!model || price <= 0) {
    showFeedback('يرجى إدخال الموديل وسعر البيع', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  if (!store.phones) store.phones = [];

  store.phones.unshift({
    id: Date.now() + Math.random(),
    model,
    barcode,
    condition,
    cost,
    price,
    notes,
    status: 'available',
    createdAt: Date.now()
  });

  window.StoreEngine.saveStore(store);

  // Clear Form
  document.getElementById('phone-model').value = '';
  document.getElementById('phone-barcode').value = '';
  document.getElementById('phone-cost').value = '';
  document.getElementById('phone-price').value = '';
  document.getElementById('phone-notes').value = '';

  renderPhonesPage();
  showFeedback(`تم تسجيل الجهاز ${model} في المخزون`, false);
}

function sellPhoneItem(phoneId) {
  const store = window.StoreEngine.loadStore();
  const phone = (store.phones || []).find(p => String(p.id) === String(phoneId));
  if (!phone) return;

  openConfirmModal('تأكيد بيع الجهاز', `هل تريد تسجيل بيع الجهاز ${phone.model} بمبلغ ${phone.price} ج.م؟`, () => {
    phone.status = 'sold';
    phone.soldAt = Date.now();

    const now = new Date();
    const invNo = window.StoreEngine.generateInvoiceNumber();
    const tx = {
      id: Date.now() + Math.random(),
      invoiceNo: invNo,
      title: `${phone.model} (${phone.condition})`,
      category: 'مبيعات التليفونات',
      amount: Number(phone.price),
      items: [{ name: `${phone.model} [IMEI: ${phone.barcode || '—'}]`, qty: 1, price: phone.price }],
      time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      date: now.toLocaleDateString('ar-EG'),
      timestamp: Date.now()
    };

    if (!store.transactions) store.transactions = [];
    store.transactions.unshift(tx);

    window.StoreEngine.saveStore(store);
    renderPhonesPage();
    if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(true);
    showFeedback(`تم تسجيل بيع الجهاز ${phone.model}`, false);

    // Prompt for receipt
    if (window.ReceiptEngine) {
      window.ReceiptEngine.openReceiptModal(tx);
    }
  });
}

// ------------------------------------------
// 5. Headphones (3 Subcategories)
// ------------------------------------------

const HEADPHONE_SUBCATS = [
  'سماعة جلدة',
  'سماعة عضم',
  'سماعة بلوتوث'
];

function renderHeadphonesPage() {
  const store = window.StoreEngine.loadStore();
  const items = store.headphones || [];

  // Tabs
  const tabsContainer = document.getElementById('headphones-subcat-tabs');
  if (tabsContainer) {
    let tabsHtml = `
      <button type="button" onclick="setHeadphonesFilter('all')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentSubcatFilter === 'all' ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        الكل (${items.length})
      </button>
    `;
    HEADPHONE_SUBCATS.forEach(sub => {
      const count = items.filter(i => i.subcat === sub).length;
      tabsHtml += `
        <button type="button" onclick="setHeadphonesFilter('${sub}')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentSubcatFilter === sub ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
          ${sub} (${count})
        </button>
      `;
    });
    tabsContainer.innerHTML = tabsHtml;
  }

  // Table
  const tbody = document.getElementById('headphones-table-body');
  if (tbody) {
    const filtered = (currentSubcatFilter === 'all') 
      ? items 
      : items.filter(i => i.subcat === currentSubcatFilter);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="6" class="px-4 py-10 text-center text-on-surface-variant">
          <div class="flex flex-col items-center gap-2">
            <span class="material-symbols-outlined text-4xl">headphones</span>
            <p class="font-body text-body-md">لا توجد سماعات مسجلة في هذا التصنيف</p>
          </div>
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = filtered.map(item => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3 font-body text-body-md text-on-surface font-semibold">${item.name}</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-full text-label-sm bg-surface-container-high text-on-primary-container border border-outline-variant">
              ${item.subcat}
            </span>
          </td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums">${item.barcode || '—'}</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(item.price || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-md text-label-md font-bold ${Number(item.qty) > 0 ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}">
              ${item.qty} قطعة
            </span>
          </td>
          <td class="px-4 py-3 text-left">
            <div class="flex items-center gap-1.5 justify-end">
              <button type="button" onclick="quickSellItem('headphones', '${item.id}')" ${Number(item.qty) <= 0 ? 'disabled' : ''} class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-label-sm hover:bg-primary-container disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <span class="material-symbols-outlined text-base">point_of_sale</span>
                <span>بيع سريع</span>
              </button>
              <button type="button" onclick="deleteItem('headphones', '${item.id}')" title="حذف" class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
                <span class="material-symbols-outlined text-title-md">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }
  }
}

function setHeadphonesFilter(sub) {
  currentSubcatFilter = sub;
  renderHeadphonesPage();
}

function addHeadphoneItem(e) {
  e.preventDefault();
  const name = document.getElementById('hp-name').value.trim();
  const subcat = document.getElementById('hp-subcat').value;
  const barcode = document.getElementById('hp-barcode').value.trim();
  const price = parseFloat(document.getElementById('hp-price').value) || 0;
  const qty = parseInt(document.getElementById('hp-qty').value, 10) || 1;

  if (!name || price <= 0) {
    showFeedback('يرجى إدخال اسم السماعة وسعر البيع', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  if (!store.headphones) store.headphones = [];

  store.headphones.unshift({
    id: Date.now() + Math.random(),
    name,
    subcat,
    barcode,
    price,
    qty,
    createdAt: Date.now()
  });

  window.StoreEngine.saveStore(store);

  document.getElementById('hp-name').value = '';
  document.getElementById('hp-barcode').value = '';
  document.getElementById('hp-price').value = '';
  document.getElementById('hp-qty').value = '1';

  renderHeadphonesPage();
  showFeedback(`تمت إضافة ${name} إلى قسم السماعات`, false);
}

// ------------------------------------------
// 6. Speakers (3 Subcategories)
// ------------------------------------------

const SPEAKER_SUBCATS = [
  'صب صغير',
  'صب وسط',
  'صب كبير'
];

function renderSpeakersPage() {
  const store = window.StoreEngine.loadStore();
  const items = store.speakers || [];

  // Tabs
  const tabsContainer = document.getElementById('speakers-subcat-tabs');
  if (tabsContainer) {
    let tabsHtml = `
      <button type="button" onclick="setSpeakersFilter('all')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentSubcatFilter === 'all' ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
        الكل (${items.length})
      </button>
    `;
    SPEAKER_SUBCATS.forEach(sub => {
      const count = items.filter(i => i.subcat === sub).length;
      tabsHtml += `
        <button type="button" onclick="setSpeakersFilter('${sub}')" class="px-4 py-2 rounded-md font-label text-label-md transition-all ${currentSubcatFilter === sub ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}">
          ${sub} (${count})
        </button>
      `;
    });
    tabsContainer.innerHTML = tabsHtml;
  }

  // Table
  const tbody = document.getElementById('speakers-table-body');
  if (tbody) {
    const filtered = (currentSubcatFilter === 'all') 
      ? items 
      : items.filter(i => i.subcat === currentSubcatFilter);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr>
        <td colspan="6" class="px-4 py-10 text-center text-on-surface-variant">
          <div class="flex flex-col items-center gap-2">
            <span class="material-symbols-outlined text-4xl">speaker</span>
            <p class="font-body text-body-md">لا توجد صبات مسجلة في هذا التصنيف</p>
          </div>
        </td>
      </tr>`;
    } else {
      tbody.innerHTML = filtered.map(item => `
        <tr class="hover:bg-surface-container-high transition-colors">
          <td class="px-4 py-3 font-body text-body-md text-on-surface font-semibold">${item.name}</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-full text-label-sm bg-surface-container-high text-on-primary-container border border-outline-variant">
              ${item.subcat}
            </span>
          </td>
          <td class="px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums">${item.barcode || '—'}</td>
          <td class="px-4 py-3 font-headline text-title-md text-on-surface tabular-nums">${Number(item.price || 0).toLocaleString('en-US')} ج.م</td>
          <td class="px-4 py-3">
            <span class="inline-flex px-2.5 py-1 rounded-md text-label-md font-bold ${Number(item.qty) > 0 ? 'bg-success/20 text-success' : 'bg-error/20 text-error'}">
              ${item.qty} قطعة
            </span>
          </td>
          <td class="px-4 py-3 text-left">
            <div class="flex items-center gap-1.5 justify-end">
              <button type="button" onclick="quickSellItem('speakers', '${item.id}')" ${Number(item.qty) <= 0 ? 'disabled' : ''} class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-label-sm hover:bg-primary-container disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <span class="material-symbols-outlined text-base">point_of_sale</span>
                <span>بيع سريع</span>
              </button>
              <button type="button" onclick="deleteItem('speakers', '${item.id}')" title="حذف" class="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors">
                <span class="material-symbols-outlined text-title-md">delete</span>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }
  }
}

function setSpeakersFilter(sub) {
  currentSubcatFilter = sub;
  renderSpeakersPage();
}

function addSpeakerItem(e) {
  e.preventDefault();
  const name = document.getElementById('spk-name').value.trim();
  const subcat = document.getElementById('spk-subcat').value;
  const barcode = document.getElementById('spk-barcode').value.trim();
  const price = parseFloat(document.getElementById('spk-price').value) || 0;
  const qty = parseInt(document.getElementById('spk-qty').value, 10) || 1;

  if (!name || price <= 0) {
    showFeedback('يرجى إدخال اسم الصب وسعر البيع', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  if (!store.speakers) store.speakers = [];

  store.speakers.unshift({
    id: Date.now() + Math.random(),
    name,
    subcat,
    barcode,
    price,
    qty,
    createdAt: Date.now()
  });

  window.StoreEngine.saveStore(store);

  document.getElementById('spk-name').value = '';
  document.getElementById('spk-barcode').value = '';
  document.getElementById('spk-price').value = '';
  document.getElementById('spk-qty').value = '1';

  renderSpeakersPage();
  showFeedback(`تمت إضافة ${name} إلى قسم الصبات`, false);
}

// ==========================================
// Generic Actions: Quick Sell & Delete
// ==========================================

function quickSellItem(categoryKey, itemId) {
  const store = window.StoreEngine.loadStore();
  const list = store[categoryKey];
  if (!list) return;

  const item = list.find(x => String(x.id) === String(itemId));
  if (!item) return;

  if (Number(item.qty) <= 0) {
    showFeedback('عفواً، الكمية نفدت من المخزون', true);
    return;
  }

  // Deduct 1 piece
  item.qty = Math.max(0, Number(item.qty) - 1);

  const now = new Date();
  const invNo = window.StoreEngine.generateInvoiceNumber();
  const catArabic = (categoryKey === 'chargers') ? 'شواحن ووصلات' : (categoryKey === 'headphones') ? 'سماعات' : 'صبات';
  
  const tx = {
    id: Date.now() + Math.random(),
    invoiceNo: invNo,
    title: item.name,
    category: catArabic,
    amount: Number(item.price),
    items: [{ name: item.name, qty: 1, price: item.price }],
    time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    date: now.toLocaleDateString('ar-EG'),
    timestamp: Date.now()
  };

  if (!store.transactions) store.transactions = [];
  store.transactions.unshift(tx);

  window.StoreEngine.saveStore(store);
  if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(true);
  showFeedback(`تم تسجيل بيع 1 قطعة من ${item.name} بمبلغ ${item.price} ج.م`, false);

  // Re-render
  renderActivePage();

  // Show thermal receipt
  if (window.ReceiptEngine) {
    window.ReceiptEngine.openReceiptModal(tx);
  }
}

function deleteItem(categoryKey, itemId) {
  const store = window.StoreEngine.loadStore();
  const list = store[categoryKey];
  if (!list) return;

  const item = list.find(x => String(x.id) === String(itemId));
  const itemName = item ? (item.name || item.model) : 'هذا الصنف';

  openConfirmModal('تأكيد الحذف', `هل أنت متأكد من حذف (${itemName}) نهائياً من المخزون؟`, () => {
    store[categoryKey] = list.filter(x => String(x.id) !== String(itemId));
    window.StoreEngine.saveStore(store);
    renderActivePage();
    showFeedback(`تم حذف ${itemName} من المخزون`, false);
  });
}

// ==========================================
// Cashier Cart & Barcode Checkout
// ==========================================

function handleBarcodeScanSubmit(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('barcode-checkout-input');
  if (!input) return;
  const code = input.value.trim();
  if (!code) return;

  processBarcodeCode(code);
  input.value = '';
  input.focus();
}

function handleGlobalBarcodeScan(code) {
  processBarcodeCode(code);
}
window.handleGlobalBarcodeScan = handleGlobalBarcodeScan;

function processBarcodeCode(code) {
  const found = window.StoreEngine.findProductByBarcode(code);

  if (!found) {
    if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(false);
    showFeedback(`الباركود [${code}] غير مسجل في أي قسم!`, true);
    return;
  }

  // Check stock
  if (found.categoryKey !== 'phones' && Number(found.item.qty) <= 0) {
    if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(false);
    showFeedback(`الصنف (${found.name}) مسجل ولكن رصيده في المخزون 0!`, true);
    return;
  }

  if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(true);

  // Add to active cart
  const existing = activeCart.find(c => c.id === found.item.id && c.key === found.categoryKey);
  if (existing) {
    if (found.categoryKey === 'phones') {
      showFeedback('هذا الجهاز موجود بالفعل في الفاتورة الحالية', true);
      return;
    }
    existing.qty += 1;
  } else {
    activeCart.push({
      id: found.item.id,
      key: found.categoryKey,
      name: found.name,
      cat: found.categoryName,
      price: found.price,
      barcode: found.item.barcode || '',
      qty: 1
    });
  }

  showFeedback(`تمت إضافة: ${found.name} إلى الفاتورة`, false);
  renderCart();

  // If user is not on dashboard, switch or stay
  if (currentPage !== 'dashboard') {
    // Optionally open cart drawer or switch
  }
}

function renderCart() {
  const list = document.getElementById('cart-items-list');
  const badge = document.getElementById('cart-total-badge');
  const countBadge = document.getElementById('cart-count-badge');

  const totalCount = activeCart.reduce((sum, c) => sum + c.qty, 0);
  if (countBadge) countBadge.textContent = totalCount;

  if (!list || !badge) return;

  if (activeCart.length === 0) {
    list.innerHTML = `
      <div class="py-8 text-center text-on-surface-variant flex flex-col items-center gap-2">
        <span class="material-symbols-outlined text-4xl">shopping_cart</span>
        <p class="font-body text-body-md">الفاتورة فارغة حالياً — امسح باركود لإضافة منتجات</p>
      </div>
    `;
    badge.textContent = '0 ج.م';
    return;
  }

  let total = 0;
  list.innerHTML = activeCart.map((c, idx) => {
    const lineTotal = c.price * c.qty;
    total += lineTotal;
    return `
      <div class="flex items-center justify-between p-3 rounded-lg bg-surface-container-low border border-outline-variant">
        <div>
          <p class="font-body text-body-md text-on-surface font-semibold">${c.name}</p>
          <p class="font-body text-label-sm text-on-surface-variant">${c.cat} • ${c.price} ج.م × ${c.qty}</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="font-headline text-title-md text-on-surface tabular-nums">${lineTotal.toLocaleString('en-US')} ج.م</span>
          <button type="button" onclick="removeFromCart(${idx})" title="حذف من الفاتورة" class="text-on-surface-variant hover:text-error transition-colors">
            <span class="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  badge.textContent = `${total.toLocaleString('en-US')} ج.م`;
}

function removeFromCart(index) {
  activeCart.splice(index, 1);
  renderCart();
}

function clearCart() {
  activeCart = [];
  renderCart();
}

function completeCartCheckout() {
  if (activeCart.length === 0) {
    showFeedback('الفاتورة فارغة!', true);
    return;
  }

  const store = window.StoreEngine.loadStore();
  let grandTotal = 0;
  const cartItemsCopy = JSON.parse(JSON.stringify(activeCart));

  // Deduct stock for each
  activeCart.forEach(c => {
    grandTotal += (c.price * c.qty);
    if (c.key === 'phones') {
      const p = (store.phones || []).find(x => x.id === c.id);
      if (p) {
        p.status = 'sold';
        p.soldAt = Date.now();
      }
    } else {
      const list = store[c.key] || [];
      const item = list.find(x => x.id === c.id);
      if (item) {
        item.qty = Math.max(0, Number(item.qty) - c.qty);
      }
    }
  });

  const now = new Date();
  const invNo = window.StoreEngine.generateInvoiceNumber();
  const saleTitles = activeCart.map(c => `${c.name} (×${c.qty})`).join(', ');

  const transaction = {
    id: Date.now() + Math.random(),
    invoiceNo: invNo,
    title: saleTitles,
    category: 'نقطة البيع (كاشير)',
    amount: grandTotal,
    items: cartItemsCopy,
    time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    date: now.toLocaleDateString('ar-EG'),
    timestamp: Date.now()
  };

  if (!store.transactions) store.transactions = [];
  store.transactions.unshift(transaction);

  window.StoreEngine.saveStore(store);
  activeCart = [];
  renderCart();
  renderDashboard();

  if (window.BarcodeEngine) window.BarcodeEngine.playScannerBeep(true);
  showFeedback(`تم تسجيل الفاتورة بمبلغ ${grandTotal.toLocaleString('en-US')} ج.م بنجاح`, false);

  // Open thermal receipt modal
  if (window.ReceiptEngine) {
    window.ReceiptEngine.openReceiptModal(transaction);
  }
}

// ==========================================
// Modals & UI Feedback
// ==========================================

function openConfirmModal(title, message, onConfirm) {
  const modal = document.getElementById('confirm-modal');
  const titleEl = document.getElementById('confirm-modal-title');
  const msgEl = document.getElementById('confirm-modal-message');
  if (!modal) return;

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;

  pendingConfirmAction = onConfirm;
  modal.classList.remove('hidden');
}

function closeConfirmModal() {
  const modal = document.getElementById('confirm-modal');
  if (modal) modal.classList.add('hidden');
  pendingConfirmAction = null;
}

function executeConfirmAction() {
  if (typeof pendingConfirmAction === 'function') {
    pendingConfirmAction();
  }
  closeConfirmModal();
}

function confirmResetAll() {
  openConfirmModal(
    'إعادة ضبط النظام بالكامل',
    'تحذير هام: سيتم مسح كافة البيانات المسجلة (المبيعات، المخزون، وخطوط فودافون كاش) والعودة إلى نقطة الصفر. هل تريد الاستمرار؟',
    () => {
      window.StoreEngine.resetStore();
      activeCart = [];
      renderActivePage();
      showFeedback('تمت إعادة ضبط كافة بيانات النظام بنجاح', false);
    }
  );
}

function showFeedback(msg, isError) {
  const toast = document.getElementById('global-toast');
  if (!toast) return;

  toast.textContent = msg;
  toast.className = `fixed bottom-6 left-6 z-50 px-5 py-3 rounded-lg shadow-lg font-body text-body-md transition-all flex items-center gap-2 ${isError ? 'bg-error text-on-error' : 'bg-success text-on-success'}`;
  toast.classList.remove('hidden', 'opacity-0');

  setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.classList.add('hidden'), 300);
  }, 3500);
}

// ==========================================
// Firebase Settings Modal Controller
// ==========================================

function openFirebaseModal() {
  const modal = document.getElementById('firebase-modal');
  if (!modal) return;

  const config = window.FirebaseSync.getConfig() || {};
  document.getElementById('fb-apikey').value = config.apiKey || '';
  document.getElementById('fb-authdomain').value = config.authDomain || '';
  document.getElementById('fb-projectid').value = config.projectId || '';
  document.getElementById('fb-storagebucket').value = config.storageBucket || '';
  document.getElementById('fb-msgid').value = config.messagingSenderId || '';
  document.getElementById('fb-appid').value = config.appId || '';

  modal.classList.remove('hidden');
}

function closeFirebaseModal() {
  const modal = document.getElementById('firebase-modal');
  if (modal) modal.classList.add('hidden');
}

function saveFirebaseSettings(e) {
  e.preventDefault();
  const jsonRaw = document.getElementById('fb-json-paste').value.trim();
  let config = {};

  if (jsonRaw) {
    try {
      config = JSON.parse(jsonRaw);
    } catch (err) {
      alert('نص JSON غير صالح! يرجى التحقق من الأقواس والفاصلات أو ملء الحقول يدوياً.');
      return;
    }
  } else {
    config = {
      apiKey: document.getElementById('fb-apikey').value.trim(),
      authDomain: document.getElementById('fb-authdomain').value.trim(),
      projectId: document.getElementById('fb-projectid').value.trim(),
      storageBucket: document.getElementById('fb-storagebucket').value.trim(),
      messagingSenderId: document.getElementById('fb-msgid').value.trim(),
      appId: document.getElementById('fb-appid').value.trim()
    };
  }

  if (!config.apiKey || !config.projectId) {
    alert('يرجى ملء حقول API Key و Project ID على الأقل.');
    return;
  }

  window.FirebaseSync.saveConfig(config);
  window.FirebaseSync.init(config);
  closeFirebaseModal();
  showFeedback('تم حفظ إعدادات فايربيز والبدء في المزامنة السحابية!', false);
}

function handleDisconnectFirebase() {
  if (confirm('هل تريد قطع الاتصال بسحابة فايربيز والعودة للوضع المحلي؟')) {
    window.FirebaseSync.removeConfig();
    closeFirebaseModal();
    showFeedback('تم قطع الاتصال بفايربيز — النظام يعمل بالوضع المحلي', false);
  }
}

async function handleManualCloudPush() {
  try {
    showFeedback('جاري رفع كافة البيانات المحلية إلى فايربيز...', false);
    await window.FirebaseSync.pushToCloud(window.StoreEngine.loadStore());
    showFeedback('تم رفع كافة البيانات بنجاح إلى سحابة فايربيز!', false);
  } catch (e) {
    showFeedback('فشل الرفع للسحابة: ' + e.message, true);
  }
}

async function handleManualCloudPull() {
  if (confirm('سحب البيانات من السحابة سيقوم بتحديث البيانات المحلية. متابعة؟')) {
    try {
      showFeedback('جاري سحب البيانات من فايربيز...', false);
      await window.FirebaseSync.pullFromCloud();
      renderActivePage();
      showFeedback('تم تحديث البيانات بنجاح من فايربيز!', false);
    } catch (e) {
      showFeedback('فشل السحب من السحابة: ' + e.message, true);
    }
  }
}

// ==========================================
// App Initialization
// ==========================================

window.addEventListener('DOMContentLoaded', () => {
  // Listen for remote updates
  window.addEventListener('pos-cloud-synced', () => {
    renderActivePage();
  });

  // Handle Initial Route from URL
  handleHashChange();
});
