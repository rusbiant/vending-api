class DispensingReport {
  constructor({
    eventId,
    transId,
    machineId,
    columnNumber,
    skuId,
    status,
    dispensedQuantity,
    message = null,
    createdAt = new Date(),
  }) {
    this.eventId = eventId;
    this.transId = transId;
    this.machineId = machineId;
    this.columnNumber = Number(columnNumber);
    this.skuId = skuId;
    this.status = status;
    this.dispensedQuantity = Number(dispensedQuantity);
    this.message = message;
    this.createdAt = createdAt;

    this.validate();
  }

  validate() {
    if (!this.eventId) {
      throw new Error('Event ID is required');
    }

    if (!this.transId) {
      throw new Error('Transaction ID is required');
    }

    if (!this.machineId) {
      throw new Error('Machine ID is required');
    }

    if (
      !Number.isInteger(this.columnNumber) ||
      this.columnNumber < 1
    ) {
      throw new Error('Invalid column number');
    }

    if (!this.skuId) {
      throw new Error('SKU ID is required');
    }

    if (!['completed', 'failed'].includes(this.status)) {
      throw new Error('Invalid dispensing status');
    }

    if (
      !Number.isInteger(this.dispensedQuantity) ||
      this.dispensedQuantity < 0 ||
      this.dispensedQuantity > 1
    ) {
      throw new Error('Invalid dispensed quantity');
    }

    if (
      this.status === 'completed' &&
      this.dispensedQuantity !== 1
    ) {
      throw new Error('Completed report must dispense one product');
    }

    if (
      this.status === 'failed' &&
      this.dispensedQuantity !== 0
    ) {
      throw new Error('Failed report must dispense zero products');
    }

    if (
      this.createdAt &&
      Number.isNaN(new Date(this.createdAt).getTime())
    ) {
      throw new Error('Invalid report date');
    }
  }
}

module.exports = DispensingReport;