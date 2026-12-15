
const {
  ValidationError,
} = require('../../../common/exception');

class GetTransactionsByKioskIdUseCase {
  constructor({ transactionRepository }) {
    this.transactionRepository = transactionRepository;
  }

  async execute(kioskId) {
    if (
      typeof kioskId !== 'string' ||
      !kioskId.trim()
    ) {
      throw new ValidationError(
        'TRANSACTION.INVALID_KIOSK_ID'
      );
    }

    return this.transactionRepository.findByKioskId(
      kioskId.trim()
    );
  }
}

module.exports = GetTransactionsByKioskIdUseCase;
