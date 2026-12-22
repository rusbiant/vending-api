const ClientError = require('../../../common/exception/client-error');

class GetAllKioskUsecase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(actor) {
    if (!actor) {
      throw new ClientError('Access denied', 403);
    }

    return this.kioskRepository.findAllVisible(actor);
  }
}

module.exports = GetAllKioskUsecase;