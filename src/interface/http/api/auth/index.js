const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const authentication = require('../../../middleware/authentication');
const { loginSchema } = require('./schema');

function authRoutes(controller) {
  const router = express.Router();

  router.post('/login', validationMiddleware(loginSchema), controller.login);
  router.get('/me', authentication, controller.me);

  return router;
}

module.exports = authRoutes;