const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const {
  createVoucherGroupSchema,
  updateVoucherGroupSchema,
  updateVoucherGroupStatusSchema,
} = require('./schema');

function voucherGroupRoutes(controller) {
  const router = express.Router();

  router.post('/', validationMiddleware(createVoucherGroupSchema), controller.create);
  router.get('/', controller.findAll);
  router.get('/:id', controller.findById);
  router.put( '/:id', validationMiddleware(updateVoucherGroupSchema), controller.update);
  router.patch( '/:id/status', validationMiddleware(updateVoucherGroupStatusSchema), controller.updateStatus);

  return router;
}

module.exports = voucherGroupRoutes;