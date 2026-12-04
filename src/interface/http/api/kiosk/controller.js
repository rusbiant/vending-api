
const ApiResponse = require('../../../../common/api-response');

class KioskController {
  constructor({ createKioskUseCase,
    getAllKioskUseCase,
    updateKioskTemplatePlanogramUseCase,
    getKioskTemplatePlanogramUseCase,
   }) {
    this.createKioskUseCase = createKioskUseCase;
    this.getAllKioskUseCase = getAllKioskUseCase;
    this.updateKioskTemplatePlanogramUseCase = updateKioskTemplatePlanogramUseCase;
    this.getKioskTemplatePlanogramUseCase = getKioskTemplatePlanogramUseCase;

    this.createKiosk = this.createKiosk.bind(this);
    this.getAllKiosk = this.getAllKiosk.bind(this);
    this.updateTemplatePlanogram = this.updateTemplatePlanogram.bind(this);
    this.getTemplatePlanogram = this.getTemplatePlanogram.bind(this);
  }

  async createKiosk(req, res, next) {
    try {
      const result = await this.createKioskUseCase.execute(
        req.body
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
      const result = await this.getAllKioskUseCase.execute();

      return res.status(201).json(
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

      const result =
        await this.updateKioskTemplatePlanogramUseCase.execute(
          kioskId,
          req.body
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

      const result =
        await this.getKioskTemplatePlanogramUseCase.execute(kioskId);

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
}

module.exports = KioskController;
