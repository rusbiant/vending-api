const ValidationError = require('../../common/exception/validation-error');

function validationMiddleware(schema, source = 'body') {
  const allowedSources = ['body', 'query', 'params'];

  if (!allowedSources.includes(source)) {
    throw new Error(`VALIDATION.INVALID_SOURCE: ${source}`);
  }

  return function (req, res, next) {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      const message = error.details
        .map((detail) => detail.message)
        .join('; ');

      return next(new ValidationError(message));
    }

    if (source === 'body') {
      req.body = value;
    } else {
      // Pertahankan object req.query / req.params yang disediakan Express.
      Object.assign(req[source], value);
    }

    req.validated = req.validated || {};
    req.validated[source] = value;

    if (source === 'body') {
      req.body = value;
    }

    next();

  };
}

module.exports = validationMiddleware;