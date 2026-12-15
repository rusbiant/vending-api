class GetAllVoucherGroupsUseCase {
  constructor({ voucherGroupRepository }) {
    this.voucherGroupRepository = voucherGroupRepository;
  }

  async execute() {
    return this.voucherGroupRepository.findAll();
  }
}

module.exports = GetAllVoucherGroupsUseCase;