const { randomUUID } = require('crypto');

const CreateKiosk = require('../../../domain/kiosk/entities/create-kiosk');
const ConflictError = require('../../../common/exception/conflict-error');
const ClientError = require('../../../common/exception/client-error');

class CreateKioskUseCase {
  constructor(kioskRepository) {
    this.kioskRepository = kioskRepository;
  }

  async execute(payload, actor) {
    if (!actor || !['admin', 'owner'].includes(actor.role)) {
      throw new ClientError('Access denied', 403);
    }

    const kiosk = new CreateKiosk(payload);

    const existingKiosk = await this.kioskRepository.findByMachineId(
      kiosk.machine_id
    );

    if (existingKiosk) {
      throw new ConflictError('Machine ID already exists');
    }

    const now = new Date();

    const data = {
      kiosk_id: `kiosk-${randomUUID()}`,
      kiosk_name: kiosk.kiosk_name,
      location: kiosk.location,
      partner_id: null,
      machine_id: kiosk.machine_id,
      payment_method: kiosk.payment_method,
      design_planogram: null,
      kiosk_status: kiosk.kiosk_status,
      last_transaction: null,
      last_activity: null,
      midtrans_id: null,
      created_at: now,
      updated_at: now,
    };

    return this.kioskRepository.createWithGroups(
      data,
      payload.groupIds || [],
      actor
    );
  }
}

module.exports = CreateKioskUseCase;