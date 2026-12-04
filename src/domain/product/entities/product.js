
class Product {
  constructor({
    skuId,
    productName,
    unit,
    brand,
    category,
    price,
    imageName = null,
    createdAt = null,
    updatedAt = null,
  }) {
    this.skuId = skuId;
    this.productName = productName;
    this.unit = unit;
    this.brand = brand;
    this.category = category;
    this.price = Number(price);
    this.imageName = imageName;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static create(payload) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      throw new Error('Payload product tidak valid');
    }

    const normalizeRequiredString = (value, fieldName) => {
      if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`${fieldName} wajib diisi`);
      }

      return value.trim();
    };

    const skuId = normalizeRequiredString(
      payload.skuId,
      'SKU ID',
    );

    const productName = normalizeRequiredString(
      payload.productName,
      'Product name',
    );

    const unit = normalizeRequiredString(
      payload.unit,
      'Unit',
    );

    const brand = normalizeRequiredString(
      payload.brand,
      'Brand',
    );

    const category = normalizeRequiredString(
      payload.category,
      'Category',
    );

    if (
      payload.price === undefined ||
      payload.price === null ||
      (typeof payload.price === 'string' && !payload.price.trim())
    ) {
      throw new Error('Price wajib diisi');
    }

    const price = Number(payload.price);

    if (!Number.isFinite(price) || price < 0) {
      throw new Error(
        'Price harus berupa angka positif atau nol',
      );
    }

    let imageName = null;

    if (payload.imageName !== undefined && payload.imageName !== null) {
      if (
        typeof payload.imageName !== 'string' ||
        !payload.imageName.trim()
      ) {
        throw new Error('Image name tidak valid');
      }

      imageName = payload.imageName.trim();
    }

    return new Product({
      skuId,
      productName,
      unit,
      brand,
      category,
      price,
      imageName,
    });
  }

  toJSON() {
    return {
      skuId: this.skuId,
      productName: this.productName,
      unit: this.unit,
      brand: this.brand,
      category: this.category,
      price: this.price,
      imageName: this.imageName,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

module.exports = Product;
