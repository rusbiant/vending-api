const ClientError = require('../../../common/exception/client-error');
const ValidationError = require('../../../common/exception/validation-error');

class UpdateUserOwnerUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, data, actor) {
    if (!actor || !actor.userId) {
      throw new ClientError('Authentication required', 401);
    }

    if (actor.role !== 'admin') {
      throw new ClientError(
        'Only admin can transfer operator ownership',
        403
      );
    }

    if (!userId) {
      throw new ValidationError('User ID is required');
    }

    if (!data || !data.ownerId) {
      throw new ValidationError('Owner ID is required');
    }

    if (!Array.isArray(data.groupIds) || data.groupIds.length === 0) {
      throw new ValidationError(
        'At least one kiosk group is required'
      );
    }

    return this.userRepository.updateOwner(
      userId,
      data.ownerId,
      [...new Set(data.groupIds)],
      actor
    );
  }
}

module.exports = UpdateUserOwnerUseCase;