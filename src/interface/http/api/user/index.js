const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const authentication = require('../../../middleware/authentication');
const authorize = require('../../../middleware/authorization');

const {
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
} = require('./schema');

function userRoutes(controller) {
  const router = express.Router();

  // Semua endpoint user hanya untuk admin yang sudah login.
  router.use(authentication);
  router.use(authorize('admin'));

  router.post( '/', validationMiddleware(createUserSchema), controller.create);
  router.get('/', controller.findAll);
  router.get('/:userId', controller.findById);
  router.put('/:userId', validationMiddleware(updateUserSchema), controller.update);
  router.patch('/:userId/status', validationMiddleware(updateUserStatusSchema), controller.updateStatus);

  return router;
}

module.exports = userRoutes;