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

    if (!data.fullName || !data.email || !data.password) {
      throw new ValidationError(
        'Full name, email, and password are required'
      );
    }

    if (
      !Array.isArray(data.groupIds) ||
      data.groupIds.length === 0
    ) {
      throw new ValidationError(
        'At least one kiosk group is required'
      );
    }

    if (data.password.length < 8) {
      throw new ValidationError(
        'Password must be at least 8 characters'
      );
    }

    const email = data.email.trim().toLowerCase();

    const existing = await this.userRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('Email already registered');
    }

    let role;

    if (actor.role === 'admin') {
      role = data.role || 'operator';

      if (!['owner', 'operator'].includes(role)) {
        throw new ValidationError('Invalid user role');
      }
    } else if (actor.role === 'owner') {
      role = 'operator';
    } else {
      throw new ClientError('Access denied', 403);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    return this.userRepository.create({
      fullName: data.fullName.trim(),
      email,
      passwordHash,
      role,
      isActive: true,
      groupIds: data.groupIds,
      createdBy: actor.userId,
      createdByRole: actor.role,
    });
  }
}

module.exports = CreateUserUseCase;