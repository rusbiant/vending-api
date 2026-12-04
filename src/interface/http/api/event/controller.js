
const ApiResponse = require('../../../../common/api-response');

class EventController {
  constructor({ redeemVoucherUseCase }) {
    this.redeemVoucherUseCase = redeemVoucherUseCase;

    this.validateVoucher =
      this.validateVoucher.bind(this);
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
