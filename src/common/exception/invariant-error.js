const ClientError = require('./client-error');

class InvariantError extends ClientError {
  constructor(message) {
    super(message, 500);
  }
}

module.exports = InvariantError;
