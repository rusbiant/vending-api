const express = require('express');

const validationMiddleware = require('../../../middleware/validation');

const {
  createPlanogramSchema,
  getAllPlanogramQuerySchema,
  activePlanogramParamsSchema,
  planogramIdParamsSchema,
  updateInventoryParamsSchema,
  updateInventoryBodySchema,
} = require('./schema');

function planogramRoutes(controller) {
  const router = express.Router();

  // Membuat versi Planogram baru.
  router.post(
    '/',
    validationMiddleware(createPlanogramSchema),
    controller.createPlanogram
  );

  // Mengambil seluruh Planogram dengan filter.
  router.get(
    '/',
    validationMiddleware(getAllPlanogramQuerySchema, 'query'),
    controller.getAllPlanogram
  );

  // Mengambil Planogram aktif milik kiosk.
  router.get(
    '/active/:kioskId',
    validationMiddleware(activePlanogramParamsSchema, 'params'),
    controller.getActivePlanogram
  );

  // Mengambil Planogram berdasarkan ID.
  router.get(
    '/:planogramId',
    validationMiddleware(planogramIdParamsSchema, 'params'),
    controller.getPlanogramById
  );

  // Memperbarui inventory satu kolom pada Planogram aktif.
  router.patch(
    '/:planogramId/column/:columnNumber/inventory',
    validationMiddleware(updateInventoryParamsSchema, 'params'),
    validationMiddleware(updateInventoryBodySchema),
    controller.updateInventory
  );

  return router;
}

module.exports = planogramRoutes;