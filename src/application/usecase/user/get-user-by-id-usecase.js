const NotFoundError = require('../../../common/exception/not-found-error');

class GetUserByIdUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId) {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }
}

module.exports = GetUserByIdUseCase;