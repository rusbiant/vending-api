
const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const { createKioskSchema } = require('./schema');

function kioskRoutes(controller) {
  const router = express.Router();

  router.post('/', validationMiddleware(createKioskSchema), controller.createKiosk);
  router.get('/', controller.getAllKiosk)
  router.put('/:kioskId/template-planogram', controller.updateTemplatePlanogram);
  router.get('/:kioskId/template-planogram', controller.getTemplatePlanogram);

  return router;
}

module.exports = kioskRoutes;
