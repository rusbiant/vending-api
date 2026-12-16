const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const ClientError = require('../../../common/exception/client-error');

class LoginUseCase {
  constructor({ userRepository }) {
    this.userRepository = userRepository;
  }

  async execute({ email, password }) {
    const user = await this.userRepository.findByEmail(
      email.trim().toLowerCase()
    );

    // Pesan dibuat sama agar tidak membocorkan apakah email terdaftar.
    if (!user || !user.is_active) {
      throw new ClientError('Invalid email or password', 401);
    }

    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      throw new ClientError('Invalid email or password', 401);
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      {
        userId: user.user_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        issuer: 'vending-api',
      }
    );

    await this.userRepository.updateLastLogin(user.user_id);

    return {
      token,
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
      user: {
        userId: user.user_id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    };
  }
}

module.exports = LoginUseCase;