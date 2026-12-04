
const Planogram = require('../../../domain/planogram/entities/planogram');
const { NotFoundError } = require('../../../common/exception');

class CreatePlanogramUseCase {
  constructor({
    planogramRepository,
    kioskRepository,
    productRepository,
  }) {
    this.planogramRepository = planogramRepository;
    this.kioskRepository = kioskRepository;
    this.productRepository = productRepository;
  }

  async execute(payload) {
    const planogram = Planogram.create(payload);

    const kiosk = await this.kioskRepository.findById(
      planogram.kioskId
    );

    if (!kiosk) {
      throw new NotFoundError('KIOSK.NOT_FOUND');
    }

    const skuIds = [
      ...new Set(planogram.details.map((detail) => detail.skuId)),
    ];

    for (const skuId of skuIds) {
      const product = await this.productRepository.findBySku(skuId);

      if (!product) {
        throw new NotFoundError('PRODUCT.NOT_FOUND');
      }
    }

    return this.planogramRepository.createVersion(planogram);
  }
}

module.exports = CreatePlanogramUseCase;
