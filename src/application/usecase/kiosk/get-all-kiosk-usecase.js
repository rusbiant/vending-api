class GetAllKioskUsecase {
    constructor(kioskRepository){
        this.kioskRepository = kioskRepository;
    }

    async execute() {
        return await this.kioskRepository.findAll();
    }
}

module.exports = GetAllKioskUsecase;
