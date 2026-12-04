
const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class DeleteProductUseCase {
  constructor({ productRepository, r2Storage }) {
    this.productRepository = productRepository;
    this.r2Storage = r2Storage;
  }

  async execute(skuId) {
    const normalizedSkuId = String(skuId || '').trim();

    if (!normalizedSkuId) {
      throw new ValidationError('SKU ID wajib diisi');
    }

    const existing = await this.productRepository.findBySku(
      normalizedSkuId,
    );

    if (!existing) {
      throw new NotFoundError('Product tidak ditemukan');
    }

    const deleted = await this.productRepository.delete(
      normalizedSkuId,
    );

    if (deleted && existing.imageName) {
      try {
        await this.r2Storage.deleteProductImage(
          normalizedSkuId,
          existing.imageName,
        );
      } catch (cleanupError) {
        console.error(
          'Failed to delete product image from R2:',
          cleanupError,
        );
      }
    }

    return deleted;
  }
}

module.exports = DeleteProductUseCase;
