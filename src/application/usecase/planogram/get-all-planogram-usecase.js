
class GetAllPlanogramUseCase {
  constructor({ planogramRepository }) {
    this.planogramRepository = planogramRepository;
  }

  async execute(filters = {}) {
    const {
      kioskId,
      status,
      search,
    } = filters;

    const normalizedFilters = {};

    if (kioskId !== undefined && kioskId !== null) {
      if (typeof kioskId !== 'string' || !kioskId.trim()) {
        throw new Error('PLANOGRAM.INVALID_KIOSK_ID');
      }

      normalizedFilters.kioskId = kioskId.trim();
    }

    if (status !== undefined && status !== null && status !== '') {
      const normalizedStatus = String(status).trim().toLowerCase();

      if (!['active', 'inactive'].includes(normalizedStatus)) {
        throw new Error('PLANOGRAM.INVALID_STATUS');
      }

      normalizedFilters.status = normalizedStatus;
    }

    if (search !== undefined && search !== null) {
      if (typeof search !== 'string') {
        throw new Error('PLANOGRAM.INVALID_SEARCH');
      }

      normalizedFilters.search = search.trim();
    }

    return this.planogramRepository.findAll(normalizedFilters);
  }
}

module.exports = GetAllPlanogramUseCase;
