const {
  ValidationError,
} = require('../../../common/exception');

class RecordDispensingReportUseCase {
  constructor({ transactionRepository }) {
    this.transactionRepository = transactionRepository;
  }

  async execute(data) {
    this.validateRequest(data);

    return this.transactionRepository.recordDispensingReport({
      transId: data.transId.trim(),
      machineId: data.machineId.trim(),
      columnNumber: Number(data.columnNumber),
      skuId: data.skuId.trim(),
      success: data.success,
      message: data.message?.trim() || null,
    });
  }

  validateRequest(data) {
    if (!data || typeof data !== 'object') {
      throw new ValidationError(
        'TRANSACTION.INVALID_REQUEST',
      );
    }

    if (
      typeof data.transId !== 'string' ||
      !data.transId.trim()
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_TRANSACTION_ID',
      );
    }

    if (
      typeof data.machineId !== 'string' ||
      !data.machineId.trim()
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_MACHINE_ID',
      );
    }

    if (
      !Number.isSafeInteger(Number(data.columnNumber)) ||
      Number(data.columnNumber) < 1
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_COLUMN_NUMBER',
      );
    }

    if (
      typeof data.skuId !== 'string' ||
      !data.skuId.trim()
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_SKU_ID',
      );
    }

    if (typeof data.success !== 'boolean') {
      throw new ValidationError(
        'TRANSACTION.INVALID_DISPENSE_STATUS',
      );
    }

    if (
      data.message !== undefined &&
      data.message !== null &&
      typeof data.message !== 'string'
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_DISPENSE_MESSAGE',
      );
    }
  }
}

module.exports = RecordDispensingReportUseCase;
