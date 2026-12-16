const ClientError = require('../../common/exception/client-error');

function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return next(new ClientError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ClientError('Access denied', 403));
    }

    next();
  };
}

module.exports = authorize;