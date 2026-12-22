const express = require('express');

const authentication = require('../../../middleware/authentication');
const authorize = require('../../../middleware/authorization');
const validationMiddleware = require('../../../middleware/validation');

const { createKioskSchema, updateKioskStatusSchema } = require('./schema');

function kioskRoutes(controller) {
  const router = express.Router();

  router.use(authentication);
  router.use(authorize('admin', 'owner', 'operator'));

  router.post('/', authorize('admin', 'owner'), validationMiddleware(createKioskSchema), controller.createKiosk);
  router.get('/', controller.getAllKiosk);
  router.put('/:kioskId/template-planogram', controller.updateTemplatePlanogram);
  router.get('/:kioskId/template-planogram', controller.getTemplatePlanogram);
  router.patch('/:kioskId/status', authorize('admin'), validationMiddleware(updateKioskStatusSchema), controller.updateStatus);

  return router;
}

module.exports = kioskRoutes;