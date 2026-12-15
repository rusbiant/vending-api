const ApiResponse = require(
  '../../../../common/api-response'
);

class VoucherGroupController {
  constructor({
    createVoucherGroupUseCase,
    getAllVoucherGroupsUseCase,
    getVoucherGroupByIdUseCase,
    updateVoucherGroupUseCase,
    updateVoucherGroupStatusUseCase,
  }) {
    this.createVoucherGroupUseCase = createVoucherGroupUseCase;
    this.getAllVoucherGroupsUseCase = getAllVoucherGroupsUseCase;
    this.getVoucherGroupByIdUseCase = getVoucherGroupByIdUseCase;
    this.updateVoucherGroupUseCase = updateVoucherGroupUseCase;
    this.updateVoucherGroupStatusUseCase = updateVoucherGroupStatusUseCase;

    this.create = this.create.bind(this);
    this.findAll = this.findAll.bind(this);
    this.findById = this.findById.bind(this);
    this.update = this.update.bind(this);
    this.updateStatus = this.updateStatus.bind(this);
  }

  async create(req, res, next) {
    try {
      const result =
        await this.createVoucherGroupUseCase.execute(
          req.body
        );

      return res.status(201).json(
        ApiResponse.success(
          result,
          'Voucher Group created successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async findAll(req, res, next) {
    try {
      const result =
        await this.getAllVoucherGroupsUseCase.execute();

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Voucher Groups retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async findById(req, res, next) {
    try {
      const result =
        await this.getVoucherGroupByIdUseCase.execute(
          req.params.id
        );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Voucher Group retrieved successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const result =
        await this.updateVoucherGroupUseCase.execute(
          req.params.id,
          req.body
        );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Voucher Group updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const result =
        await this.updateVoucherGroupStatusUseCase.execute(
          req.params.id,
          req.body.status
        );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Voucher Group status updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = VoucherGroupController;