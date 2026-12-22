const ApiResponse = require('../../../../common/api-response');

class UserController {
  constructor({
    createUserUseCase,
    getAllUserUseCase,
    getUserByIdUseCase,
    updateUserUseCase,
    updateUserStatusUseCase,
    updateUserGroupsUseCase,
    updateUserOwnerUseCase
  }) {
    this.createUserUseCase = createUserUseCase;
    this.getAllUserUseCase = getAllUserUseCase;
    this.getUserByIdUseCase = getUserByIdUseCase;
    this.updateUserUseCase = updateUserUseCase;
    this.updateUserStatusUseCase = updateUserStatusUseCase;
    this.updateUserGroupsUseCase = updateUserGroupsUseCase;
    this.updateUserOwnerUseCase = updateUserOwnerUseCase;

    this.create = this.create.bind(this);
    this.findAll = this.findAll.bind(this);
    this.findById = this.findById.bind(this);
    this.update = this.update.bind(this);
    this.updateStatus = this.updateStatus.bind(this);
    this.updateGroups = this.updateGroups.bind(this);
    this.updateOwner = this.updateOwner.bind(this);
  }

  async create(req, res, next) {
    try {
      const result = await this.createUserUseCase.execute(req.body, req.user);

      return res.status(201).json(
        ApiResponse.success(result, 'User created successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async findAll(req, res, next) {
    try {
      const result = await this.getAllUserUseCase.execute(req.user);

      return res.status(200).json(
        ApiResponse.success(result, 'Users retrieved successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async findById(req, res, next) {
    try {
      const result = await this.getUserByIdUseCase.execute(
        req.params.userId,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(result, 'User retrieved successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const result = await this.updateUserUseCase.execute(
        req.params.userId,
        req.body,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(result, 'User updated successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const result = await this.updateUserStatusUseCase.execute(
        req.params.userId,
        req.body.isActive,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(result, 'User status updated successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async updateGroups(req, res, next) {
    try {
      const result = await this.updateUserGroupsUseCase.execute(
        req.params.userId,
        req.body,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'User kiosk groups updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async updateOwner(req, res, next) {
    try {
      const result = await this.updateUserOwnerUseCase.execute(
        req.params.userId,
        req.body,
        req.user
      );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Operator owner updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = UserController;