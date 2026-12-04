
const {
  NotFoundError,
  ValidationError,
} = require('../../../common/exception');

class GetPlanogramByIdUseCase {
  constructor({ planogramRepository }) {
    this.planogramRepository = planogramRepository;
  }

  async execute(planogramId) {
    const id = Number(planogramId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new ValidationError('PLANOGRAM.INVALID_ID');
    }

    const planogram = await this.planogramRepository.findById(id);

    if (!planogram) {
      throw new NotFoundError('PLANOGRAM.NOT_FOUND');
    }

    return planogram;
  }
}

module.exports = GetPlanogramByIdUseCase;
