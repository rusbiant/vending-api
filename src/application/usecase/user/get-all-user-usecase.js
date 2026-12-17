const ClientError = require('../../../common/exception/client-error');

class GetAllUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(actor) {
    if (!actor || !actor.userId) {
      throw new ClientError('Authentication required', 401);
    }

    return this.userRepository.findAllVisible(actor);
  }
}

module.exports = GetAllUserUseCase;