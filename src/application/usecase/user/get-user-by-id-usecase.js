const NotFoundError = require('../../../common/exception/not-found-error');
const ClientError = require('../../../common/exception/client-error');

class GetUserByIdUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, actor) {
    if (!actor || !actor.userId) {
      throw new ClientError('Authentication required', 401);
    }

    const user = await this.userRepository.findByIdVisible(userId, actor);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user;
  }
}

module.exports = GetUserByIdUseCase;