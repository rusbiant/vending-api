
const ApiResponse = require('../../../../common/api-response');

class TransactionController {
  constructor({
    createTransactionUseCase,
    recordDispensingReportUseCase,
    getTransactionByIdUseCase,
  }) {
    this.createTransactionUseCase = createTransactionUseCase;
    this.recordDispensingReportUseCase =
      recordDispensingReportUseCase;
    this.getTransactionByIdUseCase =
      getTransactionByIdUseCase;

    this.createTransaction = this.createTransaction.bind(this);
    this.recordDispensingReport =
      this.recordDispensingReport.bind(this);
    this.getTransactionById =
      this.getTransactionById.bind(this);
  }

  /**
   * POST /api/transaction
   */
  async createTransaction(req, res, next) {
    try {
      const result =
        await this.createTransactionUseCase.execute(req.body);

      return res.status(201).json(
        ApiResponse.success(
          result,
          'Transaction created successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/transaction/:transId/dispense-report
   */
  async recordDispensingReport(req, res, next) {
    try {
      const result =
        await this.recordDispensingReportUseCase.execute({
          transId: req.params.transId,
          ...req.body,
        });

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Dispensing report recorded successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/transaction/:transId
   */
  async getTransactionById(req, res, next) {
    try {
      const result =
        await this.getTransactionByIdUseCase.execute(
          req.params.transId,
        );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Get transaction successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TransactionController;
