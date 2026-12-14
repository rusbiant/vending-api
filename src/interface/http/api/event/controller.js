
const ApiResponse = require('../../../../common/api-response');

class EventController {
  constructor({ redeemVoucherUseCase, generateVoucherUseCase }) {
    this.redeemVoucherUseCase = redeemVoucherUseCase;
    this.generateVoucherUseCase = generateVoucherUseCase;

    this.validateVoucher =
      this.validateVoucher.bind(this);
    this.generateVoucher =
      this.generateVoucher.bind(this);
  }

  async generateVoucher(req, res, next) {
    try {
      const result = await this.generateVoucherUseCase.execute(
        req.body
      );

      return res
        .status(201)
        .json(
          ApiResponse.success(
            result,
            'Vouchers generated successfully'
          )
        );
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/event/validate-voucher
   */
  async validateVoucher(req, res, next) {
    try {
      const result =
        await this.redeemVoucherUseCase.execute(req.body);

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Voucher redeemed successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = EventController;
