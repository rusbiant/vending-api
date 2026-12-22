class GetKioskTemplatePlanogramUseCase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(kioskId, actor) {
    return this.kioskRepository.getTemplatePlanogram(
      kioskId,
      actor
    );
  }
}

module.exports = GetKioskTemplatePlanogramUseCase;