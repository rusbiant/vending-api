const NotFoundError = require('../../../common/exception/not-found-error');
const ClientError = require('../../../common/exception/client-error');

class UpdateUserStatusUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, isActive, actor) {
    if (!actor || !actor.userId) {
      throw new ClientError('Authentication required', 401);
    }

    const canManage = await this.userRepository.canManageUser(
      userId,
      actor
    );

    if (!canManage) {
      throw new NotFoundError('User not found');
    }

    const user = await this.userRepository.updateStatus(
      userId,
      isActive
    );

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }
}

module.exports = UpdateUserStatusUseCase;