class UpdateKioskTemplatePlanogramUseCase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(kioskId, payload, actor) {
    return this.kioskRepository.updateTemplatePlanogram(
      kioskId,
      payload,
      actor
    );
  }
}

module.exports = UpdateKioskTemplatePlanogramUseCase;