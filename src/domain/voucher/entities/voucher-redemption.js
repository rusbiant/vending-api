
class VoucherRedemption {
  constructor({
    redemptionId = null,
    voucherId,
    voucherGroupId,
    kioskId,
    transId,
    voucherCode,
    voucherAmount,
    appliedAmount,
    redeemedAt = new Date(),
  }) {
    this.redemptionId = redemptionId;
    this.voucherId = voucherId;
    this.voucherGroupId = voucherGroupId;
    this.kioskId = kioskId;
    this.transId = transId;
    this.voucherCode = voucherCode;

    this.voucherAmount = Number(voucherAmount);
    this.appliedAmount = Number(appliedAmount);
    this.forfeitedAmount =
      this.voucherAmount - this.appliedAmount;

    this.redeemedAt = redeemedAt;

    this.validate();
  }

  validate() {
    if (!this.voucherId || !this.voucherGroupId) {
      throw new Error('Voucher information is required');
    }

    if (!this.kioskId || !this.transId || !this.voucherCode) {
      throw new Error('Redemption information is required');
    }

    if (!Number.isFinite(this.voucherAmount) || this.voucherAmount <= 0) {
      throw new Error('Invalid voucher amount');
    }

    if (
      !Number.isFinite(this.appliedAmount) ||
      this.appliedAmount < 0 ||
      this.appliedAmount > this.voucherAmount
    ) {
      throw new Error('Invalid applied voucher amount');
    }

    if (this.forfeitedAmount < 0) {
      throw new Error('Invalid forfeited amount');
    }
  }
}

module.exports = VoucherRedemption;
