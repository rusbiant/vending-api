const mapTransactionDetailDBToModel = (row) => {
  if (!row) return null;

  const dispensedQuantity = Number(
    row.dispensed_quantity || 0,
  );

  const failedQuantity = Number(
    row.failed_quantity || 0,
  );

  return {
    transactionDetailId: Number(
      row.transaction_detail_id,
    ),
    transId: row.trans_id,
    columnNumber: Number(row.column_number),
    skuId: row.sku_id,
    productName: row.product_name,
    price: Number(row.price),
    quantity: Number(row.quantity),
    subtotal: Number(row.subtotal),

    dispensingStatus: row.dispensing_status,
    dispensedQuantity,
    failedQuantity,
    reportedQuantity:
      dispensedQuantity + failedQuantity,

    dispensingAt: row.dispensing_at,
    dispensingMessage: row.dispensing_message,

    createdAt: row.created_at,
  };
};

const mapTransactionDBToModel = (row, items = []) => {
  if (!row) return null;

  return {
    transId: row.trans_id,

    kioskId: row.kiosk_id,
    kioskName: row.kiosk_name || null,
    machineId: row.machine_id,

    planogramId:
      row.planogram_id !== null
        ? Number(row.planogram_id)
        : null,

    totalAmount: Number(row.total_amount),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    transactionStatus: row.transaction_status,

    voucherAmount: Number(row.voucher_amount || 0),
    remainingAmount: Number(row.remaining_amount || 0),

    createdAt: row.created_at,
    updatedAt: row.updated_at,

    items: items.map(mapTransactionDetailDBToModel),
  };
};

module.exports = {
  mapTransactionDBToModel,
  mapTransactionDetailDBToModel,
};