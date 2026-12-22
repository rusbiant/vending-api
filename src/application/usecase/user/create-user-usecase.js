const bcrypt = require('bcrypt');

const ConflictError = require('../../../common/exception/conflict-error');
const ValidationError = require('../../../common/exception/validation-error');
const ClientError = require('../../../common/exception/client-error');

class CreateUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(data, actor) {
    if (!actor || !actor.userId || !actor.role) {
      throw new ClientError('Authentication required', 401);
    }

    if (!data || !data.fullName || !data.email || !data.password) {
      throw new ValidationError(
        'Full name, email, and password are required'
      );
    }

    if (!Array.isArray(data.groupIds) || data.groupIds.length === 0) {
      throw new ValidationError('At least one kiosk group is required');
    }

    if (data.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters');
    }

    const email = data.email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('Email already registered');
    }

    let role;
    let ownerId = null;

    if (actor.role === 'admin') {
      role = data.role || 'operator';

      if (!['owner', 'operator'].includes(role)) {
        throw new ValidationError('Invalid user role');
      }

      if (role === 'operator') {
        if (!data.ownerId) {
          throw new ValidationError('Owner ID is required for operator');
        }

        ownerId = data.ownerId;
      } else if (data.ownerId) {
        throw new ValidationError('Owner cannot have an owner ID');
      }
    } else if (actor.role === 'owner') {
      if (data.ownerId) {
        throw new ClientError('Owner cannot assign another owner', 403);
      }

      role = 'operator';
      ownerId = actor.userId;
    } else {
      throw new ClientError('Access denied', 403);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    return this.userRepository.create({
      fullName: data.fullName.trim(),
      email,
      passwordHash,
      role,
      ownerId,
      isActive: true,
      groupIds: data.groupIds,
      createdBy: actor.userId,
      createdByRole: actor.role,
    });
  }
}

module.exports = CreateUserUseCase;