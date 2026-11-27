/**
 * Central POS - Excel / CSV Export Engine (UTF-8 BOM Arabic Support)
 * تصدير التقارير إكسيل بالعربية المتوافقة مع مايكروسوفت إكسيل
 */

function downloadCSV(csvContent, fileName) {
  // \uFEFF is the UTF-8 Byte Order Mark (BOM) needed for Excel to recognize Arabic encoding properly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(cell) {
  if (cell === null || cell === undefined) return '""';
  const str = String(cell).replace(/"/g, '""');
  return `"${str}"`;
}

// Export Sales Transactions
function exportSalesReport() {
  const store = window.StoreEngine.loadStore();
  const txs = store.transactions || [];

  if (txs.length === 0) {
    alert('لا توجد مبيعات مسجلة لتصديرها.');
    return;
  }

  const headers = ['رقم الفاتورة', 'البيان / الأصناف', 'القسم', 'المبلغ (ج.م)', 'الوقت', 'التاريخ'];
  const rows = txs.map(t => [
    escapeCsvCell(t.invoiceNo || '—'),
    escapeCsvCell(t.title || ''),
    escapeCsvCell(t.category || ''),
    escapeCsvCell(t.amount || 0),
    escapeCsvCell(t.time || ''),
    escapeCsvCell(t.date || '')
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(csv, `تقرير_المبيعات_${dateStr}.csv`);
}

// Export Full Inventory Across All Categories
function exportInventoryReport() {
  const store = window.StoreEngine.loadStore();
  const headers = ['القسم الرئيسي', 'اسم الصنف / الموديل', 'التصنيف الفرعي', 'الباركود / IMEI', 'سعر الشراء (ج.م)', 'سعر البيع (ج.م)', 'الكمية / الحالة'];
  const rows = [];

  // Chargers
  (store.chargers || []).forEach(item => {
    rows.push([
      escapeCsvCell('شواحن ووصلات'),
      escapeCsvCell(item.name),
      escapeCsvCell(item.subcat),
      escapeCsvCell(item.barcode || '—'),
      escapeCsvCell(item.cost || 0),
      escapeCsvCell(item.price || 0),
      escapeCsvCell(item.qty || 0)
    ].join(','));
  });

  // Headphones
  (store.headphones || []).forEach(item => {
    rows.push([
      escapeCsvCell('سماعات'),
      escapeCsvCell(item.name),
      escapeCsvCell(item.subcat),
      escapeCsvCell(item.barcode || '—'),
      escapeCsvCell('—'),
      escapeCsvCell(item.price || 0),
      escapeCsvCell(item.qty || 0)
    ].join(','));
  });

  // Speakers
  (store.speakers || []).forEach(item => {
    rows.push([
      escapeCsvCell('صبات'),
      escapeCsvCell(item.name),
      escapeCsvCell(item.subcat),
      escapeCsvCell(item.barcode || '—'),
      escapeCsvCell('—'),
      escapeCsvCell(item.price || 0),
      escapeCsvCell(item.qty || 0)
    ].join(','));
  });

  // Phones
  (store.phones || []).forEach(item => {
    rows.push([
      escapeCsvCell('تليفونات'),
      escapeCsvCell(item.model),
      escapeCsvCell(item.condition),
      escapeCsvCell(item.barcode || '—'),
      escapeCsvCell(item.cost || 0),
      escapeCsvCell(item.price || 0),
      escapeCsvCell(item.status === 'sold' ? 'تم البيع' : 'متاح')
    ].join(','));
  });

  if (rows.length === 0) {
    alert('المخزون فارغ حالياً — لا توجد أصناف لتصديرها.');
    return;
  }

  const csv = [headers.join(','), ...rows].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(csv, `تقرير_المخزون_الشامل_${dateStr}.csv`);
}

// Export Vodafone Cash Transactions
function exportVodafoneCashReport(lineKey = 'all') {
  const store = window.StoreEngine.loadStore();
  const headers = ['الخط', 'نوع العملية', 'المبلغ (ج.م)', 'العمولة (ج.م)', 'ملاحظات', 'التاريخ والوقت'];
  const rows = [];

  const linesToExport = lineKey === 'all' 
    ? Object.keys(store.vfLines || {}) 
    : [String(lineKey)];

  linesToExport.forEach(key => {
    const line = store.vfLines[key];
    if (line && line.transactions) {
      line.transactions.forEach(tx => {
        rows.push([
          escapeCsvCell(line.label + ' (' + (line.number || 'بدون رقم') + ')'),
          escapeCsvCell(tx.type === 'in' ? 'إيداع / استلام' : 'سحب / تحويل'),
          escapeCsvCell(tx.amount || 0),
          escapeCsvCell(tx.commission || 0),
          escapeCsvCell(tx.notes || '—'),
          escapeCsvCell((tx.date || '') + ' ' + (tx.time || ''))
        ].join(','));
      });
    }
  });

  if (rows.length === 0) {
    alert('لا توجد معاملات مسجلة لفودافون كاش لتصديرها.');
    return;
  }

  const csv = [headers.join(','), ...rows].join('\r\n');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadCSV(csv, `تقرير_فودافون_كاش_${dateStr}.csv`);
}

window.ExcelExportEngine = {
  exportSalesReport,
  exportInventoryReport,
  exportVodafoneCashReport
};
