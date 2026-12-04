const ApiResponse = require('../../../../common/api-response');

class PlanogramController {
  constructor({
    createPlanogramUseCase,
    getAllPlanogramUseCase,
    getPlanogramByIdUseCase,
    getActivePlanogramUseCase,
    updatePlanogramInventoryUseCase,
  }) {
    this.createPlanogramUseCase = createPlanogramUseCase;
    this.getAllPlanogramUseCase = getAllPlanogramUseCase;
    this.getPlanogramByIdUseCase = getPlanogramByIdUseCase;
    this.getActivePlanogramUseCase = getActivePlanogramUseCase;
    this.updatePlanogramInventoryUseCase = updatePlanogramInventoryUseCase;

    this.createPlanogram = this.createPlanogram.bind(this);
    this.getAllPlanogram = this.getAllPlanogram.bind(this);
    this.getPlanogramById = this.getPlanogramById.bind(this);
    this.getActivePlanogram = this.getActivePlanogram.bind(this);
    this.updateInventory = this.updateInventory.bind(this);
  }

  /**
   * POST /api/planogram
   */
  async createPlanogram(req, res, next) {
    try {
      const result = await this.createPlanogramUseCase.execute(
        req.body
      );

      return res.status(201).json(
        ApiResponse.success(
          result,
          'Planogram created successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/planogram
   */
  async getAllPlanogram(req, res, next) {
  try {
    const query = req.validated?.query || req.query;

    const result = await this.getAllPlanogramUseCase.execute({
      kioskId: query.kioskId,
      status: query.status,
      search: query.search,
    });

    return res.status(200).json(
      ApiResponse.success(
        result,
        'Get planograms successfully'
      )
    );
  } catch (error) {
    next(error);
  }
}

  /**
   * GET /api/planogram/:planogramId
   */
  async getPlanogramById(req, res, next) {
    try {

      const params = req.validated?.params || req.params;

      const result = await this.getPlanogramByIdUseCase.execute(
        params.planogramId
      );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Get planogram successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/planogram/active/:kioskId
   */
  async getActivePlanogram(req, res, next) {
    try {
      const params = req.validated?.params || req.params;

      const result = await this.getActivePlanogramUseCase.execute(
        params.kioskId
      );

      const data = {
        ...result,
        details: (result.details || []).map((detail) => ({
          ...detail,
          image: detail.image
            ? `http://localhost:3001/api/product/${encodeURIComponent(detail.skuId)}/image`
            : null,
        })),
      };

      return res.status(200).json(
        ApiResponse.success(
          data,
          'Get active planogram successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/planogram/:planogramId/column/:columnNumber/inventory
   */
  async updateInventory(req, res, next) {
    try {
      const params = req.validated?.params || req.params;

      const result =
        await this.updatePlanogramInventoryUseCase.execute({
          planogramId: params.planogramId,
          columnNumber: params.columnNumber,
          inventory: req.body.inventory,
        });

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Planogram inventory updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = PlanogramController;