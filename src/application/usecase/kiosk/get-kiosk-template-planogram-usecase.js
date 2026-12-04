class GetKioskTemplatePlanogramUseCase {
    constructor(kioskRepository){
        this.kioskRepository = kioskRepository;
    }

    async execute(kioskId) {
        return await this.kioskRepository.getTemplatePlanogram(kioskId);
    }
}

module.exports = GetKioskTemplatePlanogramUseCase;
