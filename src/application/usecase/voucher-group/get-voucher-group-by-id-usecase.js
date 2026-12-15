const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class GetVoucherGroupByIdUseCase {
  constructor({ voucherGroupRepository }) {
    this.voucherGroupRepository = voucherGroupRepository;
  }

  async execute(voucherGroupId) {
    const id = Number(voucherGroupId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_ID'
      );
    }

    const group =
      await this.voucherGroupRepository.findById(id);

    if (!group) {
      throw new NotFoundError(
        'VOUCHER_GROUP.NOT_FOUND'
      );
    }

    return group;
  }
}

module.exports = GetVoucherGroupByIdUseCase;