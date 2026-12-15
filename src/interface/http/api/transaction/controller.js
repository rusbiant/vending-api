
const ApiResponse = require('../../../../common/api-response');

class TransactionController {
  constructor({
    createTransactionUseCase,
    recordDispensingReportUseCase,
    getTransactionByIdUseCase,
    getTransactionByKioskIdUseCase,
    getAllTransactionUseCase,
    exportTransactionsUseCase,
  }) {
    this.createTransactionUseCase = createTransactionUseCase;
    this.recordDispensingReportUseCase = recordDispensingReportUseCase;
    this.getTransactionByIdUseCase = getTransactionByIdUseCase;
    this.getTransactionByKioskIdUseCase = getTransactionByKioskIdUseCase;
    this.getAllTransactionUseCase = getAllTransactionUseCase;
    this.exportTransactionsUseCase = exportTransactionsUseCase;

    this.createTransaction = this.createTransaction.bind(this);
    this.recordDispensingReport = this.recordDispensingReport.bind(this);
    this.getTransactionById = this.getTransactionById.bind(this);
    this.getTransactionByKioskId = this.getTransactionByKioskId.bind(this);
    this.getAllTransaction = this.getAllTransaction.bind(this);
    this.exportTransactions = this.exportTransactions.bind(this);
  }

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

  async getTransactionByKioskId(req, res, next) {
    try {
      const result =
        await this.getTransactionByKioskIdUseCase.execute(
          req.params.kioskId
        );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Transactions retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async getAllTransaction(req, res, next) {
    try {
      const result =
        await this.getAllTransactionUseCase.execute();

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Transactions retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async exportTransactions(req, res, next) {
    try {
      const { filename, workbook } =
        await this.exportTransactionsUseCase.execute(req.validated.query);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      await workbook.xlsx.write(res);
      return res.end();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TransactionController;
