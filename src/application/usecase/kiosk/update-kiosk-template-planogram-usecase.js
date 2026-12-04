class UpdateKioskTemplatePlanogramUseCase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(kioskId, payload) {
    return await this.kioskRepository.updateTemplatePlanogram(
      kioskId,
      payload
    );
  }
}

module.exports = UpdateKioskTemplatePlanogramUseCase;