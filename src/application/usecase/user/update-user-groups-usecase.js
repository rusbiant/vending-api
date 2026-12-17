
const ClientError = require('../../../common/exception/client-error');
const ValidationError = require('../../../common/exception/validation-error');

class UpdateUserGroupsUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, data, actor) {
    if (!actor || !actor.userId || !actor.role) {
      throw new ClientError('Authentication required', 401);
    }

    if (!userId) {
      throw new ValidationError('User ID is required');
    }

    if (
      !data ||
      !Array.isArray(data.groupIds) ||
      data.groupIds.length === 0
    ) {
      throw new ValidationError(
        'At least one kiosk group is required'
      );
    }

    if (!['admin', 'owner'].includes(actor.role)) {
      throw new ClientError('Access denied', 403);
    }

    const groupIds = [...new Set(data.groupIds)];

    return this.userRepository.updateGroups(
      userId,
      groupIds,
      actor
    );
  }
}

module.exports = UpdateUserGroupsUseCase;
