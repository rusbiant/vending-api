
class PlanogramDetail {
  constructor({
    planogramDetailId = null,
    planogramId = null,
    columnNumber,
    skuId,
    price,
    capacity,
    inventory = 0,
    createdAt = null,
    updatedAt = null,
  }) {
    this.planogramDetailId = planogramDetailId;
    this.planogramId = planogramId;
    this.columnNumber = columnNumber;
    this.skuId = skuId;
    this.price = price;
    this.capacity = capacity;
    this.inventory = inventory;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static create(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_PAYLOAD');
    }

    const {
      planogramDetailId = null,
      planogramId = null,
      columnNumber,
      skuId,
      price,
      capacity,
      inventory = 0,
      createdAt = null,
      updatedAt = null,
    } = payload;

    if (!Number.isInteger(Number(columnNumber)) || Number(columnNumber) <= 0) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_COLUMN_NUMBER');
    }

    if (typeof skuId !== 'string' || !skuId.trim()) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_SKU_ID');
    }

    if (
      price === null ||
      price === undefined ||
      price === '' ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_PRICE');
    }

    if (
      capacity === null ||
      capacity === undefined ||
      capacity === '' ||
      !Number.isInteger(Number(capacity)) ||
      Number(capacity) < 0
    ) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_CAPACITY');
    }

    if (
      inventory === null ||
      inventory === undefined ||
      inventory === '' ||
      !Number.isInteger(Number(inventory)) ||
      Number(inventory) < 0
    ) {
      throw new Error('PLANOGRAM_DETAIL.INVALID_INVENTORY');
    }

    if (Number(inventory) > Number(capacity)) {
      throw new Error('PLANOGRAM_DETAIL.INVENTORY_EXCEEDS_CAPACITY');
    }

    return new PlanogramDetail({
      planogramDetailId,
      planogramId,
      columnNumber: Number(columnNumber),
      skuId: skuId.trim(),
      price: Number(price),
      capacity: Number(capacity),
      inventory: Number(inventory),
      createdAt,
      updatedAt,
    });
  }

  toJSON() {
    return {
      planogramDetailId: this.planogramDetailId,
      planogramId: this.planogramId,
      columnNumber: this.columnNumber,
      skuId: this.skuId,
      price: this.price,
      capacity: this.capacity,
      inventory: this.inventory,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

module.exports = PlanogramDetail;
