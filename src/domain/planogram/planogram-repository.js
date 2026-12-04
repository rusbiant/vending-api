
class PlanogramRepository {
  
  async createVersion(planogram) {
    throw new Error('PLANOGRAM_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findActiveByKiosk(kioskId) {
    throw new Error('PLANOGRAM_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findById(planogramId) {
    throw new Error('PLANOGRAM_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findAll(filters = {}) {
    throw new Error('PLANOGRAM_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async updateInventory({
    planogramId,
    columnNumber,
    inventory,
  }) {
    throw new Error('PLANOGRAM_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }
}

module.exports = PlanogramRepository;
