const ApiResponse = require('../../../../common/api-response');

class AuthController {
  constructor({ loginUseCase, getUserByIdUseCase }) {
    this.loginUseCase = loginUseCase;
    this.getUserByIdUseCase = getUserByIdUseCase;

    this.login = this.login.bind(this);
    this.me = this.me.bind(this);
  }

  async login(req, res, next) {
    try {
      const result = await this.loginUseCase.execute(req.body);

      return res.status(200).json(
        ApiResponse.success(result, 'Login successful')
      );
    } catch (error) {
      next(error);
    }
  }

  async me(req, res, next) {
    try {
      const result = await this.getUserByIdUseCase.execute(
        req.user.userId
      );

      return res.status(200).json(
        ApiResponse.success(result, 'User profile retrieved successfully')
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;