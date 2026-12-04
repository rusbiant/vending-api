
class Voucher {
  constructor({
    voucherId,
    voucherGroupId,
    voucherCode,
    amount,
    status = 'active',
    expiredAt = null,
  }) {
    this.voucherId = voucherId;
    this.voucherGroupId = voucherGroupId;
    this.voucherCode = voucherCode;
    this.amount = Number(amount);
    this.status = status;
    this.expiredAt = expiredAt ?? null;

    this.validate();
  }

  validate() {
    if (!this.voucherGroupId) {
      throw new Error('Voucher group is required');
    }

    if (!this.voucherCode) {
      throw new Error('Voucher code is required');
    }

    if (!Number.isFinite(this.amount) || this.amount <= 0) {
      throw new Error('Invalid voucher amount');
    }

    if (!['active', 'inactive', 'redeemed'].includes(this.status)) {
      throw new Error('Invalid voucher status');
    }

    if (
      this.expiredAt !== null &&
      Number.isNaN(new Date(this.expiredAt).getTime())
    ) {
      throw new Error('Invalid voucher expiration date');
    }
  }

  isActive(referenceDate = new Date()) {
    if (this.status !== 'active') {
      return false;
    }

    if (this.expiredAt === null) {
      return true;
    }

    return new Date(this.expiredAt).getTime() > referenceDate.getTime();
  }
}

module.exports = Voucher;
