const ClientError = require('./client-error');

class ValidationError extends ClientError {
  constructor(message) {
    super(message, 400);
  }
}

module.exports = ValidationError;
