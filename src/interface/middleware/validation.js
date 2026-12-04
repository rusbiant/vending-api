
const ValidationError = require('../../common/exception/validation-error');

function validationMiddleware(schema) {
  return function (req, res, next) {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      const message = error.details
        .map((detail) => detail.message)
        .join('; ');

      return next(new ValidationError(message));
    }

    req.body = value;

    next();
  };
}

module.exports = validationMiddleware;
