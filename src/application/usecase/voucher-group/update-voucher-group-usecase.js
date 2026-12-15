const VoucherGroup = require(
  '../../../domain/voucher-group/entities/voucher-group'
);

const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class UpdateVoucherGroupUseCase {
  constructor({ voucherGroupRepository }) {
    this.voucherGroupRepository = voucherGroupRepository;
  }

  async execute(voucherGroupId, data) {
    const id = Number(voucherGroupId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError(
        'VOUCHER_GROUP.INVALID_ID'
      );
    }

    const existing =
      await this.voucherGroupRepository.findById(id);

    if (!existing) {
      throw new NotFoundError(
        'VOUCHER_GROUP.NOT_FOUND'
      );
    }

    const group = new VoucherGroup({
      groupName: data.groupName,
      description: data.description ?? null,
      status: data.status ?? existing.status,
      kioskIds:
        data.kioskIds !== undefined
          ? data.kioskIds
          : existing.kiosks.map((kiosk) => kiosk.kioskId),
    });

    return this.voucherGroupRepository.update(id, {
      groupName: group.groupName,
      description: group.description,
      status: group.status,
      // undefined berarti assignment tidak diubah.
      kioskIds:
        data.kioskIds === undefined
          ? undefined
          : group.kioskIds,
    });
  }
}

module.exports = UpdateVoucherGroupUseCase;