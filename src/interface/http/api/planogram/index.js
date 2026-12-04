
const express = require('express');

function planogramRoutes(controller) {
  const router = express.Router();

  router.post('/', controller.createPlanogram);

  router.get('/', controller.getAllPlanogram);

  router.get('/active/:kioskId', controller.getActivePlanogram);

  router.get('/:planogramId', controller.getPlanogramById);

  router.patch(
    '/:planogramId/column/:columnNumber/inventory',
    controller.updateInventory
  );

  return router;
}

module.exports = planogramRoutes;
