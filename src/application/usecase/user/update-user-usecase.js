const ConflictError = require('../../../common/exception/conflict-error');
const NotFoundError = require('../../../common/exception/not-found-error');
const ClientError = require('../../../common/exception/client-error');

class UpdateUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, data, actor) {
    if (!actor || !actor.userId) {
      throw new ClientError('Authentication required', 401);
    }

    if (!['admin', 'owner'].includes(actor.role)) {
      throw new ClientError('Access denied', 403);
    }

    const canManage = await this.userRepository.canManageUser(
      userId,
      actor
    );

    if (!canManage) {
      throw new NotFoundError('User not found');
    }

    const updateData = {};

    if (data.fullName !== undefined) {
      updateData.fullName = data.fullName.trim();
    }

    if (data.email !== undefined) {
      const email = data.email.trim().toLowerCase();

      const existingEmail = await this.userRepository.findByEmail(email);

      if (
        existingEmail &&
        existingEmail.user_id !== userId
      ) {
        throw new ConflictError('Email already registered');
      }

      updateData.email = email;
    }

    if (Object.keys(updateData).length === 0) {
      throw new ClientError('No valid profile fields to update', 400);
    }

    return this.userRepository.update(userId, updateData);
  }
}

module.exports = UpdateUserUseCase;