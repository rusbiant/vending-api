
const { NotFoundError } = require('../../../common/exception');

class GetActivePlanogramUseCase {
  constructor({ planogramRepository }) {
    this.planogramRepository = planogramRepository;
  }

  async execute(kioskId) {
    if (
      typeof kioskId !== 'string' ||
      !kioskId.trim()
    ) {
      throw new Error('PLANOGRAM.INVALID_KIOSK_ID');
    }

    const planogram = await this.planogramRepository.findActiveByKiosk(
      kioskId.trim()
    );

    if (!planogram) {
      throw new NotFoundError('PLANOGRAM.NOT_FOUND');
    }

    return planogram;
  }
}

module.exports = GetActivePlanogramUseCase;
