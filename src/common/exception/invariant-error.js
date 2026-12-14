const ClientError = require('./client-error');

class InvariantError extends ClientError {
  constructor(message) {
    super(message, 400);
  }
}

module.exports = InvariantError;
