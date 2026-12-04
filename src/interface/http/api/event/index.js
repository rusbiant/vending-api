
const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const { validateVoucherSchema } = require('./schema');

function eventRoutes(controller) {
  const router = express.Router();

  router.post(
    '/validate-voucher',
    validationMiddleware(validateVoucherSchema),
    controller.validateVoucher
  );

  return router;
}

module.exports = eventRoutes;
