const ConflictError = require('../../../common/exception/conflict-error');
const NotFoundError = require('../../../common/exception/not-found-error');
const ValidationError = require('../../../common/exception/validation-error');
const ClientError = require('../../../common/exception/client-error');

class UpdateUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, data, actor) {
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

    const updateData = { ...data };

    if (actor.role === 'owner') {
      // Owner tidak boleh mengubah atau menaikkan role.
      if (Object.prototype.hasOwnProperty.call(updateData, 'role')) {
        throw new ClientError(
          'Owner cannot change user role',
          403
        );
      }
    } else if (actor.role === 'admin') {
      if (
        updateData.role &&
        !['owner', 'operator'].includes(updateData.role)
      ) {
        throw new ValidationError('Invalid user role');
      }
    } else {
      throw new ClientError('Access denied', 403);
    }

    if (updateData.email) {
      const email = updateData.email.trim().toLowerCase();

      const existingEmail = await this.userRepository.findByEmail(email);

      if (
        existingEmail &&
        existingEmail.user_id !== userId
      ) {
        throw new ConflictError('Email already registered');
      }

      updateData.email = email;
    }

    return this.userRepository.update(userId, updateData);
  }
}

module.exports = UpdateUserUseCase;