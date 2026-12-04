class TransactionRepository {
  async create(data) {
    throw new Error('Method create() must be implemented');
  }

  async findById(transId) {
    throw new Error('Method findById() must be implemented');
  }

  async updateStatus(transId, transactionStatus) {
    throw new Error('Method updateStatus() must be implemented');
 }
}

module.exports = TransactionRepository;