const express = require('express');

const validationMiddleware = require('../../../middleware/validation');
const uploadProductImage = require('../../../middleware/upload-product-image');
const {
  createProductSchema,
  updateProductSchema,
} = require('./schema');

function productRoutes(controller) {
  const router = express.Router();

  router.post('/', uploadProductImage.single('image'), validationMiddleware(createProductSchema), controller.createProduct);
  router.get('/', controller.getAllProduct);
  router.get('/:skuId/image', controller.getProductImage);
  router.get('/:skuId', controller.getProductBySku);
  router.put('/:skuId', validationMiddleware(updateProductSchema), controller.updateProduct);
  router.delete('/:skuId', controller.deleteProduct);

  return router;
}

module.exports = productRoutes;