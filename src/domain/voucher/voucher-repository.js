class VoucherRepository {
   async generate(data) {
    throw new Error('Method generate() must be implemented');
  }
  
  async redeem(data) {
    throw new Error('Method redeem() must be implemented');
  }

  async findByCode(voucherCode) {
    throw new Error('Method findByCode() must be implemented');
  }
}

module.exports = VoucherRepository;