
const PlanogramDetail = require('./planogram-detail');

class Planogram {
  constructor({
    planogramId = null,
    kioskId,
    planogramName,
    status = 'active',
    details = [],
    createdAt = null,
    updatedAt = null,
  }) {
    this.planogramId = planogramId;
    this.kioskId = kioskId;
    this.planogramName = planogramName;
    this.status = status;
    this.details = details;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static create(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('PLANOGRAM.INVALID_PAYLOAD');
    }

    const {
      planogramId = null,
      kioskId,
      planogramName,
      status = 'active',
      details = [],
      createdAt = null,
      updatedAt = null,
    } = payload;

    if (typeof kioskId !== 'string' || !kioskId.trim()) {
      throw new Error('PLANOGRAM.INVALID_KIOSK_ID');
    }

    if (
      typeof planogramName !== 'string' ||
      !planogramName.trim()
    ) {
      throw new Error('PLANOGRAM.INVALID_NAME');
    }

    if (planogramName.trim().length > 150) {
      throw new Error('PLANOGRAM.NAME_TOO_LONG');
    }

    if (!['active', 'inactive'].includes(status)) {
      throw new Error('PLANOGRAM.INVALID_STATUS');
    }

    if (!Array.isArray(details)) {
      throw new Error('PLANOGRAM.INVALID_DETAILS');
    }

    const validatedDetails = details.map((detail) =>
      PlanogramDetail.create(detail)
    );

    const columns = validatedDetails.map((detail) => detail.columnNumber);

    if (new Set(columns).size !== columns.length) {
      throw new Error('PLANOGRAM.DUPLICATE_COLUMN');
    }

    return new Planogram({
      planogramId,
      kioskId: kioskId.trim(),
      planogramName: planogramName.trim(),
      status,
      details: validatedDetails,
      createdAt,
      updatedAt,
    });
  }

  toJSON() {
    return {
      planogramId: this.planogramId,
      kioskId: this.kioskId,
      planogramName: this.planogramName,
      status: this.status,
      details: this.details.map((detail) => detail.toJSON()),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

module.exports = Planogram;
