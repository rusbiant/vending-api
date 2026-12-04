
const {
  ValidationError,
} = require('../../../common/exception');

class RedeemVoucherUseCase {
  constructor({ voucherRepository }) {
    this.voucherRepository = voucherRepository;
  }

  async execute(data) {
    this.validateRequest(data);

    return this.voucherRepository.redeem({
      machineId: data.machineId.trim(),
      transId: data.transId.trim(),
      voucherCode: data.voucherCode.trim(),
    });
  }

  validateRequest(data) {
    if (!data || typeof data !== 'object') {
      throw new ValidationError(
        'VOUCHER.INVALID_REQUEST'
      );
    }

    if (
      typeof data.machineId !== 'string' ||
      !data.machineId.trim()
    ) {
      throw new ValidationError(
        'VOUCHER.INVALID_MACHINE_ID'
      );
    }

    if (
      typeof data.transId !== 'string' ||
      !data.transId.trim()
    ) {
      throw new ValidationError(
        'VOUCHER.INVALID_TRANSACTION_ID'
      );
    }

    if (
      typeof data.voucherCode !== 'string' ||
      !data.voucherCode.trim()
    ) {
      throw new ValidationError(
        'VOUCHER.INVALID_CODE'
      );
    }
  }
}

module.exports = RedeemVoucherUseCase;
