
const Product = require('../../../domain/product/entities/product');

const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class UpdateProductUseCase {
  constructor({ productRepository, r2Storage }) {
    this.productRepository = productRepository;
    this.r2Storage = r2Storage;
  }

  async execute(skuId, payload = {}) {
    const normalizedSkuId = String(skuId || '').trim();

    if (!normalizedSkuId) {
      throw new ValidationError('SKU ID wajib diisi');
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      throw new ValidationError('Payload produk tidak valid');
    }

    const existing = await this.productRepository.findBySku(
      normalizedSkuId,
    );

    if (!existing) {
      throw new NotFoundError('Product tidak ditemukan');
    }

    let uploadedImage = null;

    try {
      if (payload.image) {
        uploadedImage = await this.r2Storage.uploadProductImage(
          normalizedSkuId,
          payload.image,
        );
      }

      let product;

      try {
        product = Product.create({
          skuId: normalizedSkuId,
          productName: payload.productName ?? existing.productName,
          unit: payload.unit ?? existing.unit,
          brand: payload.brand ?? existing.brand,
          category: payload.category ?? existing.category,
          price: payload.price ?? existing.price,
          imageName: uploadedImage?.imageName || existing.imageName,
        });
      } catch (error) {
        throw new ValidationError(error.message);
      }

      const updated = await this.productRepository.update(
        normalizedSkuId,
        product,
      );

      if (uploadedImage && existing.imageName) {
        try {
          await this.r2Storage.deleteProductImage(
            normalizedSkuId,
            existing.imageName,
          );
        } catch (cleanupError) {
          console.error(
            'Failed to delete old product image:',
            cleanupError,
          );
        }
      }

      return updated;
    } catch (error) {
      if (uploadedImage?.imageName) {
        try {
          await this.r2Storage.deleteProductImage(
            normalizedSkuId,
            uploadedImage.imageName,
          );
        } catch (cleanupError) {
          console.error(
            'Failed to cleanup new product image:',
            cleanupError,
          );
        }
      }

      throw error;
    }
  }
}

module.exports = UpdateProductUseCase;
