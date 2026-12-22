
const ApiResponse = require('../../../../common/api-response');

class KioskController {
  constructor({ createKioskUseCase,
    getAllKioskUseCase,
    updateKioskTemplatePlanogramUseCase,
    getKioskTemplatePlanogramUseCase,
    updateKioskStatusUseCase
   }) {
    this.createKioskUseCase = createKioskUseCase;
    this.getAllKioskUseCase = getAllKioskUseCase;
    this.updateKioskTemplatePlanogramUseCase = updateKioskTemplatePlanogramUseCase;
    this.getKioskTemplatePlanogramUseCase = getKioskTemplatePlanogramUseCase;
    this.updateKioskStatusUseCase = updateKioskStatusUseCase;
    this.updateStatus = this.updateStatus.bind(this);

    this.createKiosk = this.createKiosk.bind(this);
    this.getAllKiosk = this.getAllKiosk.bind(this);
    this.updateTemplatePlanogram = this.updateTemplatePlanogram.bind(this);
    this.getTemplatePlanogram = this.getTemplatePlanogram.bind(this);
    this.updateStatus = this.updateStatus.bind(this);
  }

  async createKiosk(req, res, next) {
    try {
      const result = await this.createKioskUseCase.execute(
        req.body,
        req.user
      );

      return res.status(201).json(
        ApiResponse.success(
          result,
          'Kiosk created successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async getAllKiosk(req, res, next) {
    try {
      const result = await this.getAllKioskUseCase.execute(req.user);

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Get Kiosk successfull'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async updateTemplatePlanogram(req, res, next) {
    try {
      const { kioskId } = req.params;

      const result = await this.updateKioskTemplatePlanogramUseCase.execute(
        kioskId,
        req.body,
        req.user
      );

      if (!result) {
        return res.status(404).json(
          ApiResponse.error('Kiosk not found')
        );
      }

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Template Planogram updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async getTemplatePlanogram(req, res, next) {
    try {
      const { kioskId } = req.params;

      const result = await this.getKioskTemplatePlanogramUseCase.execute(kioskId, req.user);

      if (!result) {
        return res.status(404).json(
          ApiResponse.error('Kiosk not found')
        );
      }

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Template Planogram retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const result = await this.updateKioskStatusUseCase.execute(
        req.params.kioskId,
        req.body.isActive,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Kiosk status updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = KioskController;
