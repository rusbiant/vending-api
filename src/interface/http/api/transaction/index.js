
const express = require('express');
const validationMiddleware = require('../../../middleware/validation');

const {
  createTransactionSchema,
  dispenseReportSchema,
  exportTransactionSchema
} = require('./schema');

function transactionRoutes(controller) {
  const router = express.Router();

  router.post('/', validationMiddleware(createTransactionSchema), controller.createTransaction);
  router.get('/', controller.getAllTransaction);
  router.get('/export', validationMiddleware(exportTransactionSchema, 'query'), controller.exportTransactions);
  router.get('/:transId', controller.getTransactionById);
  router.post('/:transId/dispense-report', validationMiddleware(dispenseReportSchema), controller.recordDispensingReport);
  router.get('/kiosk/:kioskId', controller.getTransactionByKioskId);

  return router;
}

module.exports = transactionRoutes;
