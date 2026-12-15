const ExcelJS = require('exceljs');

const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F4E78' },
};
const HEADER_FONT = { bold: true, color: { argb: 'FFFFFFFF' } };
const RUPIAH_FORMAT = '#,##0';

function styleHeader(sheet) {
  const header = sheet.getRow(1);
  header.font = HEADER_FONT;
  header.fill = HEADER_FILL;
  header.alignment = { vertical: 'middle', horizontal: 'center' };
  header.height = 22;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

class TransactionExcelExporter {
  build(transactions, period) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SVM API';
    workbook.created = new Date();

    this.buildTransactionSheet(workbook, transactions);
    this.buildItemSheet(workbook, transactions);
    this.buildInfoSheet(workbook, transactions, period);

    return workbook;
  }

  // Satu baris per transaksi
  buildTransactionSheet(workbook, transactions) {
    const sheet = workbook.addWorksheet('Transaksi');

    sheet.columns = [
      { header: 'Trans ID', key: 'transId', width: 28 },
      { header: 'Tanggal', key: 'createdAt', width: 20 },
      { header: 'Machine ID', key: 'machineId', width: 16 },
      { header: 'Kiosk', key: 'kioskName', width: 22 },
      { header: 'Lokasi', key: 'location', width: 22 },
      { header: 'Metode Bayar', key: 'paymentMethod', width: 15 },
      { header: 'Status Bayar', key: 'paymentStatus', width: 14 },
      { header: 'Status Transaksi', key: 'transactionStatus', width: 20 },
      { header: 'Total', key: 'totalAmount', width: 15 },
      { header: 'Voucher', key: 'voucherAmount', width: 15 },
      { header: 'Sisa Bayar', key: 'remainingAmount', width: 15 },
    ];

    styleHeader(sheet);
    transactions.forEach((trx) => sheet.addRow(trx));

    ['totalAmount', 'voucherAmount', 'remainingAmount'].forEach((key) => {
      sheet.getColumn(key).numFmt = RUPIAH_FORMAT;
    });

    if (transactions.length > 0) {
      const lastRow = transactions.length + 1;
      const totalRow = sheet.addRow({ transId: 'TOTAL' });

      ['totalAmount', 'voucherAmount', 'remainingAmount'].forEach((key) => {
        const col = sheet.getColumn(key).letter;
        totalRow.getCell(key).value = {
          formula: `SUM(${col}2:${col}${lastRow})`,
        };
      });

      totalRow.font = { bold: true };
      totalRow.border = { top: { style: 'thin' } };

      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: lastRow, column: sheet.columns.length },
      };
    }
  }

  // Satu baris per item produk
  buildItemSheet(workbook, transactions) {
    const sheet = workbook.addWorksheet('Detail Item');

    sheet.columns = [
      { header: 'Trans ID', key: 'transId', width: 28 },
      { header: 'Tanggal', key: 'createdAt', width: 20 },
      { header: 'Machine ID', key: 'machineId', width: 16 },
      { header: 'Kolom', key: 'columnNumber', width: 8 },
      { header: 'SKU', key: 'skuId', width: 16 },
      { header: 'Produk', key: 'productName', width: 30 },
      { header: 'Harga', key: 'price', width: 12 },
      { header: 'Qty', key: 'quantity', width: 8 },
      { header: 'Subtotal', key: 'subtotal', width: 14 },
      { header: 'Qty Berhasil', key: 'dispensedQuantity', width: 13 },
      { header: 'Qty Gagal', key: 'failedQuantity', width: 11 },
      { header: 'Status Dispensing', key: 'dispensingStatus', width: 20 },
      { header: 'Pesan', key: 'dispensingMessage', width: 30 },
    ];

    styleHeader(sheet);

    let rowCount = 0;
    transactions.forEach((trx) => {
      trx.items.forEach((item) => {
        sheet.addRow({
          transId: trx.transId,
          createdAt: trx.createdAt,
          machineId: trx.machineId,
          ...item,
        });
        rowCount += 1;
      });
    });

    ['price', 'subtotal'].forEach((key) => {
      sheet.getColumn(key).numFmt = RUPIAH_FORMAT;
    });

    if (rowCount > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: rowCount + 1, column: sheet.columns.length },
      };
    }
  }

  buildInfoSheet(workbook, transactions, period) {
    const sheet = workbook.addWorksheet('Info');
    sheet.columns = [
      { key: 'label', width: 24 },
      { key: 'value', width: 40 },
    ];

    sheet.addRows([
      { label: 'Periode', value: `${period.from} s/d ${period.to}` },
      { label: 'Jumlah transaksi', value: transactions.length },
      { label: 'Status pembayaran', value: 'paid, settlement' },
      { label: 'Filter kiosk', value: period.kioskId || 'Semua' },
      { label: 'Filter metode bayar', value: period.paymentMethod || 'Semua' },
      { label: 'Filter dispense status', value: period.transactionStatus || 'Semua' },
    ]);

    sheet.getColumn('label').font = { bold: true };
  }
}

module.exports = TransactionExcelExporter;