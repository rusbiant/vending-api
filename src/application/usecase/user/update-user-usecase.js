const ConflictError = require('../../../common/exception/conflict-error');
const NotFoundError = require('../../../common/exception/not-found-error');
const ValidationError = require('../../../common/exception/validation-error');

class UpdateUserUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute(userId, data) {
    const existingUser = await this.userRepository.findById(userId);

    if (!existingUser) {
      throw new NotFoundError('User not found');
    }

    if (data.email) {
      const email = data.email.trim().toLowerCase();
      const existingEmail = await this.userRepository.findByEmail(email);

      if (existingEmail && existingEmail.user_id !== userId) {
        throw new ConflictError('Email already registered');
      }

      data.email = email;
    }

    if (data.role && !['admin', 'operator'].includes(data.role)) {
      throw new ValidationError('Invalid user role');
    }

    return this.userRepository.update(userId, data);
  }
}

module.exports = UpdateUserUseCase;