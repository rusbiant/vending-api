
const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const { validateVoucherSchema, generateVoucherSchema } = require('./schema');

function eventRoutes(controller) {
  const router = express.Router();

  router.post(
    '/validate-voucher',
    validationMiddleware(validateVoucherSchema),
    controller.validateVoucher
  );
  router.post(
    '/generate',
    validationMiddleware(generateVoucherSchema),
    controller.generateVoucher
  );

  return router;
}

module.exports = eventRoutes;
