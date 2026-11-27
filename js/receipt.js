/**
 * Central POS - Thermal Receipt Printing Engine
 * طباعة فواتير الكاشير الحرارية (80mm / 58mm)
 */

function openReceiptModal(saleData) {
  const modal = document.getElementById('receipt-modal');
  const printArea = document.getElementById('receipt-print-area');
  if (!modal || !printArea) return;

  const store = window.StoreEngine.loadStore();
  const shop = store.shopSettings || {
    name: 'سنترال برو للموبايل والإكسسوارات',
    phone: '01000000000',
    address: 'الفرع الرئيسي',
    receiptFooter: 'شكراً لزيارتكم • البضاعة المباعة ترد وتستبدل خلال 14 يوماً وفقاً للقانون'
  };

  const invoiceNo = saleData.invoiceNo || window.StoreEngine.generateInvoiceNumber();
  const dateStr = saleData.date || new Date().toLocaleDateString('ar-EG');
  const timeStr = saleData.time || new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const items = saleData.items || (saleData.title ? [{ name: saleData.title, qty: 1, price: saleData.amount }] : []);
  const totalAmount = saleData.amount || items.reduce((sum, item) => sum + (Number(item.price) * (Number(item.qty) || 1)), 0);

  let itemsHtml = items.map(item => `
    <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
      <div style="text-align: right; max-width: 65%;">
        <div><strong>${item.name}</strong></div>
        <div style="color: #4b5563; font-size: 11px;">${item.qty} × ${Number(item.price).toFixed(2)} ج.م</div>
      </div>
      <div style="text-align: left; font-weight: bold;">
        ${(Number(item.price) * (Number(item.qty) || 1)).toFixed(2)} ج.م
      </div>
    </div>
  `).join('');

  printArea.innerHTML = `
    <div class="thermal-receipt">
      <div style="text-align: center; margin-bottom: 12px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 4px 0;">${shop.name}</h2>
        <p style="font-size: 12px; color: #4b5563; margin: 0;">${shop.address || 'خدمات اتصالات وإكسسوارات المحمول'}</p>
        <p style="font-size: 12px; color: #4b5563; margin: 2px 0 0 0;">هاتف: ${shop.phone}</p>
      </div>

      <div class="receipt-dashed"></div>

      <div style="display: flex; justify-content: space-between; font-size: 11px; color: #374151; margin-bottom: 4px;">
        <span>رقم الفاتورة: <strong>${invoiceNo}</strong></span>
        <span>التاريخ: ${dateStr}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11px; color: #374151; margin-bottom: 6px;">
        <span>الكاشير: الأدمن</span>
        <span>الوقت: ${timeStr}</span>
      </div>

      <div class="receipt-dashed"></div>

      <div style="margin: 8px 0;">
        ${itemsHtml}
      </div>

      <div class="receipt-double"></div>

      <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: bold; margin: 8px 0;">
        <span>الإجمالي النهائي:</span>
        <span>${Number(totalAmount).toFixed(2)} ج.م</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 11px; color: #4b5563;">
        <span>طريقة الدفع:</span>
        <span>نقدي (كاش)</span>
      </div>

      <div class="receipt-dashed"></div>

      <div style="text-align: center; font-size: 11px; color: #4b5563; margin-top: 10px;">
        <p style="margin: 0 0 4px 0;">${shop.receiptFooter}</p>
        <p style="margin: 0; font-family: monospace; font-size: 10px; color: #9ca3af;">نظام سنترال برو — POS</p>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
}

function closeReceiptModal() {
  const modal = document.getElementById('receipt-modal');
  if (modal) modal.classList.add('hidden');
}

function printCurrentReceipt() {
  window.print();
}

window.ReceiptEngine = {
  openReceiptModal,
  closeReceiptModal,
  printCurrentReceipt
};
