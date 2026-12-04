
const mapDBToModel = (row) => {
  if (!row) {
    return null;
  }

  return {
    planogramId: Number(row.planogram_id),
    kioskId: row.kiosk_id,
    kioskName: row.kiosk_name ?? null,
    planogramName: row.planogram_name,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    details: [],
  };
};

const mapDetailDBToModel = (row) => {
  if (!row) {
    return null;
  }

  return {
    planogramDetailId: Number(row.planogram_detail_id),
    planogramId: Number(row.planogram_id),
    columnNumber: Number(row.column_number),
    skuId: row.sku_id,
    productName: row.product_name,
    image: row.image_name,
    price: Number(row.price),
    productPrice: Number(row.product_price),
    inventory: Number(row.inventory),
    capacity: Number(row.capacity),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

module.exports = {
  mapDBToModel,
  mapDetailDBToModel,
};
