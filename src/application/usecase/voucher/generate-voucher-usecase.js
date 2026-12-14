
const {
  ValidationError,
} = require('../../../common/exception');

class GenerateVoucherUseCase {
  constructor({ voucherRepository }) {
    this.voucherRepository = voucherRepository;
  }

  validate(data) {
    if (!data || typeof data !== 'object') {
      throw new ValidationError('VOUCHER.INVALID_REQUEST');
    }

    const {
      voucherGroupId,
      prefix = '',
      expiredAt = null,
      denominations,
    } = data;

    if (
      !Number.isInteger(Number(voucherGroupId)) ||
      Number(voucherGroupId) <= 0
    ) {
      throw new ValidationError('VOUCHER.INVALID_GROUP_ID');
    }

    if (
      typeof prefix !== 'string' ||
      prefix.trim().length > 20 ||
      (prefix.trim() !== '' &&
        !/^[A-Z0-9-]+$/i.test(prefix.trim()))
    ) {
      throw new ValidationError('VOUCHER.INVALID_PREFIX');
    }

    if (expiredAt !== null) {
      const expiryDate = new Date(expiredAt);

      if (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate <= new Date()
      ) {
        throw new ValidationError('VOUCHER.INVALID_EXPIRY_DATE');
      }
    }

    if (
      !Array.isArray(denominations) ||
      denominations.length === 0
    ) {
      throw new ValidationError('VOUCHER.INVALID_DENOMINATIONS');
    }

    let totalQuantity = 0;

    for (const item of denominations) {
      const amount = Number(item.amount);
      const quantity = Number(item.quantity);

      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        Math.round(amount * 100) !== amount * 100
      ) {
        throw new ValidationError('VOUCHER.INVALID_AMOUNT');
      }

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new ValidationError('VOUCHER.INVALID_QUANTITY');
      }

      totalQuantity += quantity;
    }

    if (totalQuantity > 10) {
      throw new ValidationError(
        'VOUCHER.MAXIMUM_BATCH_SIZE_EXCEEDED'
      );
    }

    return {
      voucherGroupId: Number(voucherGroupId),
      prefix: prefix.trim().toUpperCase(),
      expiredAt,
      denominations: denominations.map((item) => ({
        amount: Number(item.amount),
        quantity: Number(item.quantity),
      })),
    };
  }

  async execute(data) {
    const payload = this.validate(data);

    return this.voucherRepository.generate(payload);
  }
}

module.exports = GenerateVoucherUseCase;
