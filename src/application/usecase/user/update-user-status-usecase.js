const NotFoundError = require('../../../common/exception/not-found-error');

class UpdateUserStatusUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, isActive) {
    const user = await this.userRepository.updateStatus(userId, isActive);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }
}

module.exports = UpdateUserStatusUseCase;