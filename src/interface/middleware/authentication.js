const jwt = require('jsonwebtoken');
const ClientError = require('../../common/exception/client-error');

function authentication(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new ClientError('Authentication required', 401);
    }

    const token = authorization.substring(7);

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'vending-api',
    });

    req.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error instanceof ClientError) {
      return next(error);
    }

    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      return next(new ClientError('Invalid or expired token', 401));
    }

    next(error);
  }
}

module.exports = authentication;