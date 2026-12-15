const VoucherGroup = require(
  '../../../domain/voucher-group/entities/voucher-group'
);

class CreateVoucherGroupUseCase {
  constructor({ voucherGroupRepository }) {
    this.voucherGroupRepository = voucherGroupRepository;
  }

  async execute(data) {
    if (!data || typeof data !== 'object') {
      throw new ValidationError('VOUCHER.INVALID_REQUEST');
    }

    const group = new VoucherGroup({
      groupName: data.groupName,
      description: data.description ?? null,
      status: data.status ?? 'active',
      kioskIds: data.kioskIds ?? [],
    });

    return this.voucherGroupRepository.create(group);
  }
}

module.exports = CreateVoucherGroupUseCase;