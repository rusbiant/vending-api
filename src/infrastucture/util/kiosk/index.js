const mapDBtoModel = (row) => {
  if (!row) return null;

  return {
    kioskId: row.kiosk_id,
    machineId: row.machine_id,
    kioskName: row.kiosk_name,
    location: row.location,
    kioskStatus: row.kiosk_status,
    isActive: row.is_active,
    paymentMethod: row.payment_method,
    lastActive: row.last_activity,
    lastTransaction: row.last_transaction,
    inventory: Number(row.inventory ?? 0),
    capacity: Number(row.capacity ?? 0),
  };
};

module.exports = mapDBtoModel;