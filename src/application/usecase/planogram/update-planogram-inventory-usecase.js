
const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class UpdatePlanogramInventoryUseCase {
  constructor({ planogramRepository }) {
    this.planogramRepository = planogramRepository;
  }

  async execute({
    planogramId,
    columnNumber,
    inventory,
  }) {
    const normalizedPlanogramId = Number(planogramId);
    const normalizedColumnNumber = Number(columnNumber);

    if (
      !Number.isSafeInteger(normalizedPlanogramId) ||
      normalizedPlanogramId <= 0
    ) {
      throw new ValidationError('PLANOGRAM.INVALID_ID');
    }

    if (
      !Number.isSafeInteger(normalizedColumnNumber) ||
      normalizedColumnNumber <= 0
    ) {
      throw new ValidationError('PLANOGRAM.INVALID_COLUMN_NUMBER');
    }

    if (
      inventory === undefined ||
      inventory === null ||
      inventory === '' ||
      !Number.isSafeInteger(Number(inventory)) ||
      Number(inventory) < 0
    ) {
      throw new ValidationError('PLANOGRAM.INVALID_INVENTORY');
    }

    const result = await this.planogramRepository.updateInventory({
      planogramId: normalizedPlanogramId,
      columnNumber: normalizedColumnNumber,
      inventory: Number(inventory),
    });

    if (!result) {
      throw new NotFoundError('PLANOGRAM.DETAIL_NOT_FOUND_OR_INACTIVE');
    }

    return result;
  }
}

module.exports = UpdatePlanogramInventoryUseCase;
