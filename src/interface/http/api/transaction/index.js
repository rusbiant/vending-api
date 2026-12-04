
const express = require('express');
const validationMiddleware = require('../../../middleware/validation');

const {
  createTransactionSchema,
  dispenseReportSchema,
} = require('./schema');

function transactionRoutes(controller) {
  const router = express.Router();

  router.post(
    '/',
    validationMiddleware(createTransactionSchema),
    controller.createTransaction
  );

  router.get('/:transId', controller.getTransactionById);

  router.post(
    '/:transId/dispense-report',
    validationMiddleware(dispenseReportSchema),
    controller.recordDispensingReport
  );

  return router;
}

module.exports = transactionRoutes;
