
const {
  ValidationError,
} = require('../../../common/exception');

class GetAllTransactioUseCase {
  constructor({ transactionRepository }) {
    this.transactionRepository = transactionRepository;
  }

  async execute() {
    return this.transactionRepository.findAll( );
  }
}

module.exports = GetAllTransactioUseCase;
