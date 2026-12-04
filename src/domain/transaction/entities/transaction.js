
class Transaction {
  constructor({
    transId,
    kioskId,
    totalAmount,
    paymentMethod,
    paymentStatus = 'pending',
    transactionStatus = 'pending',
    voucherAmount = 0,
    remainingAmount = totalAmount,
    createdAt = new Date(),
  }) {
    this.transId = transId;
    this.kioskId = kioskId;
    this.totalAmount = Number(totalAmount);
    this.paymentMethod = paymentMethod;
    this.paymentStatus = paymentStatus;
    this.transactionStatus = transactionStatus;
    this.voucherAmount = Number(voucherAmount);
    this.remainingAmount = Number(remainingAmount);
    this.createdAt = createdAt;

    this.validate();
  }

  validate() {
    const paymentMethods = ['midtrans', 'voucher'];

    if (!this.transId) {
      throw new Error('Transaction ID is required');
    }

    if (!this.kioskId) {
      throw new Error('Kiosk ID is required');
    }

    if (!Number.isFinite(this.totalAmount) || this.totalAmount < 0) {
      throw new Error('Invalid transaction amount');
    }

    if (!paymentMethods.includes(this.paymentMethod)) {
      throw new Error('Unsupported payment method');
    }

    if (!Number.isFinite(this.voucherAmount) || this.voucherAmount < 0) {
      throw new Error('Invalid voucher amount');
    }

    if (
      !Number.isFinite(this.remainingAmount) ||
      this.remainingAmount < 0 ||
      this.remainingAmount > this.totalAmount
    ) {
      throw new Error('Invalid remaining amount');
    }

    if (
      Math.round(
        (this.voucherAmount + this.remainingAmount) * 100,
      ) !== Math.round(this.totalAmount * 100)
    ) {
      throw new Error('Invalid transaction payment amounts');
    }

    const paymentStatuses = [
      'pending',
      'paid',
      'failed',
      'expired',
      'refunded',
    ];

    const transactionStatuses = [
      'pending',
      'processing',
      'completed',
      'partially_completed',
      'failed',
      'cancelled',
    ];

    if (!paymentStatuses.includes(this.paymentStatus)) {
      throw new Error('Invalid payment status');
    }

    if (!transactionStatuses.includes(this.transactionStatus)) {
      throw new Error('Invalid transaction status');
    }
  }
}

module.exports = Transaction;
