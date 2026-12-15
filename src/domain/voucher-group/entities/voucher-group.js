const { ValidationError } = require('../../../common/exception');

class VoucherGroup {
  constructor({
    groupName,
    description = null,
    status = 'active',
    kioskIds = [],
  } = {}) {
    if (
      typeof groupName !== 'string' ||
      !groupName.trim()
    ) {
      throw new ValidationError(
        'VOUCHER_GROUP.GROUP_NAME_REQUIRED'
      );
    }

    if (groupName.trim().length > 150) {
      throw new ValidationError(
        'VOUCHER_GROUP.GROUP_NAME_TOO_LONG'
      );
    }

    if (
      description !== null &&
      typeof description !== 'string'
    ) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_DESCRIPTION'
      );
    }

    if (!['active', 'inactive'].includes(status)) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_STATUS'
      );
    }

    if (!Array.isArray(kioskIds)) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_KIOSK_IDS'
      );
    }

    const normalizedKioskIds = kioskIds.map((id) => {
      if (typeof id !== 'string' || !id.trim()) {
        throw new ValidationError(
          'VOUCHER_GROUP.INVALID_KIOSK_ID'
        );
      }

      return id.trim();
    });

    if (
      new Set(normalizedKioskIds).size !==
      normalizedKioskIds.length
    ) {
      throw new ValidationError(
        'VOUCHER_GROUP.DUPLICATE_KIOSK_ID'
      );
    }

    this.groupName = groupName.trim();
    this.description =
      typeof description === 'string'
        ? description.trim() || null
        : null;
    this.status = status;
    this.kioskIds = normalizedKioskIds;
  }
}

module.exports = VoucherGroup;