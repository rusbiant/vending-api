const ClientError = require('../../../common/exception/client-error');

class UpdateKioskStatusUseCase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(kioskId, isActive, actor) {
    if (!actor || actor.role !== 'admin') {
      throw new ClientError(
        'Only admin can change kiosk active status',
        403
      );
    }

    const result = await this.kioskRepository.updateActiveStatus(
      kioskId,
      isActive,
      actor
    );

    if (!result) {
      throw new ClientError('Kiosk not found', 404);
    }

    return result;
  }
}

module.exports = UpdateKioskStatusUseCase;