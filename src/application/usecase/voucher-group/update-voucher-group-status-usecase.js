const {
  ValidationError,
} = require('../../../common/exception');

class UpdateVoucherGroupStatusUseCase {
  constructor({ voucherGroupRepository }) {
    this.voucherGroupRepository = voucherGroupRepository;
  }

  async execute(voucherGroupId, status) {
    const id = Number(voucherGroupId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_ID'
      );
    }

    if (!['active', 'inactive'].includes(status)) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_STATUS'
      );
    }

    return this.voucherGroupRepository.updateStatus(
      id,
      status
    );
  }
}

module.exports = UpdateVoucherGroupStatusUseCase;