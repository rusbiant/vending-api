const bcrypt = require('bcrypt');
const ConflictError = require('../../../common/exception/conflict-error');
const ValidationError = require('../../../common/exception/validation-error');

class CreateUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(data) {
    if (!data.fullName || !data.email || !data.password) {
      throw new ValidationError('Full name, email, and password are required');
    }

    const email = data.email.trim().toLowerCase();

    const existing = await this.userRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('Email already registered');
    }

    if (data.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters');
    }

    const role = data.role || 'operator';

    if (!['admin', 'operator'].includes(role)) {
      throw new ValidationError('Invalid user role');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    return this.userRepository.create({
      fullName: data.fullName.trim(),
      email,
      passwordHash,
      role,
      isActive: true,
    });
  }
}

module.exports = CreateUserUseCase;