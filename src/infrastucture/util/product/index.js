const mapDBtoModel = (row) => {
  if (!row) return null;

  return {
    skuId: row.sku_id,
    productName: row.product_name,
    unit: row.unit,
    brand: row.brand,
    category: row.category || null,
    price: Number(row.price),
    imageName: row.image_name || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

module.exports = mapDBtoModel;