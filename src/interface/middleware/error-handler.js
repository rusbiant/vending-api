
const ApiResponse = require('../../common/api-response');
const ClientError = require('../../common/exception/client-error');

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ClientError) {
    return res.status(err.statusCode).json(
      ApiResponse.error(err.message)
    );
  }

  console.error('[INTERNAL ERROR]', err);

  return res.status(500).json(
    ApiResponse.error('Internal server error')
  );
}

module.exports = errorHandler;
