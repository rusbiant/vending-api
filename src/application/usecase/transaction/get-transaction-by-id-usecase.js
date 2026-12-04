
const { NotFoundError } = require('../../../common/exception');

class GetTransactionByIdUseCase {
  constructor({ transactionRepository }) {
    this.transactionRepository = transactionRepository;
  }

  async execute(transId) {
    if (
      typeof transId !== 'string' ||
      !transId.trim()
    ) {
      throw new Error('TRANSACTION.INVALID_TRANSACTION_ID');
    }

    const transaction = await this.transactionRepository.findById(
      transId.trim()
    );

    if (!transaction) {
      throw new NotFoundError('TRANSACTION.NOT_FOUND');
    }

    return transaction;
  }
}

module.exports = GetTransactionByIdUseCase;
