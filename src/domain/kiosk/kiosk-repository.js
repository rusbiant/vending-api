
class KioskRepository {
  async findAll() {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findById(kioskId) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findByMachineId(machineId) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async create(data) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async update(kioskId, data) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async updateTemplatePlanogram(kioskId, data) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async getTemplatePlanogram(kioskId) {
    throw new Error('KIOSK_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }
}

module.exports = KioskRepository;
