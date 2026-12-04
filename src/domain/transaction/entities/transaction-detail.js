
class TransactionDetail {
  constructor({
    transactionDetailId = null,
    transId = null,
    columnNumber,
    skuId,
    productName,
    price,
    quantity,
    dispensingStatus = 'pending',
    dispensedQuantity = 0,
    dispensingAt = null,
    dispensingMessage = null,
  }) {
    this.transactionDetailId = transactionDetailId;
    this.transId = transId;
    this.columnNumber = Number(columnNumber);
    this.skuId = skuId;
    this.productName = productName;
    this.price = Number(price);
    this.quantity = Number(quantity);
    this.subtotal = this.price * this.quantity;

    this.dispensingStatus = dispensingStatus;
    this.dispensedQuantity = Number(dispensedQuantity);
    this.dispensingAt = dispensingAt;
    this.dispensingMessage = dispensingMessage;

    this.validate();
  }

  validate() {
    if (!Number.isInteger(this.columnNumber) || this.columnNumber < 1) {
      throw new Error('Invalid column number');
    }

    if (!this.skuId || !this.productName) {
      throw new Error('Product information is required');
    }

    if (!Number.isFinite(this.price) || this.price < 0) {
      throw new Error('Invalid product price');
    }

    if (!Number.isInteger(this.quantity) || this.quantity <= 0) {
      throw new Error('Invalid product quantity');
    }

    if (
      !Number.isInteger(this.dispensedQuantity) ||
      this.dispensedQuantity < 0 ||
      this.dispensedQuantity > this.quantity
    ) {
      throw new Error('Invalid dispensed quantity');
    }

    const validStatuses = [
      'pending',
      'processing',
      'completed',
      'partially_completed',
      'failed',
    ];

    if (!validStatuses.includes(this.dispensingStatus)) {
      throw new Error('Invalid dispensing status');
    }
  }
}

module.exports = TransactionDetail;
