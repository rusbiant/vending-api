class VoucherRepository {
  async redeem(data) {
    throw new Error('Method redeem() must be implemented');
  }

  async findByCode(voucherCode) {
    throw new Error('Method findByCode() must be implemented');
  }
}

module.exports = VoucherRepository;