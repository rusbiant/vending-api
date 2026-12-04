
const Product = require('../../../domain/product/entities/product');

const {
  ValidationError,
} = require('../../../common/exception');

class CreateProductUseCase {
  constructor({ productRepository, storage }) {
    this.productRepository = productRepository;
    this.storage = storage;

    if (!this.productRepository) {
      throw new Error(
        'CREATE_PRODUCT_USE_CASE.PRODUCT_REPOSITORY_REQUIRED',
      );
    }

    if (!this.storage) {
      throw new Error(
        'CREATE_PRODUCT_USE_CASE.STORAGE_REQUIRED',
      );
    }
  }

  async execute(payload, image = null) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      throw new ValidationError('Payload produk tidak valid');
    }

    let uploadedImageName = null;

    const normalizedPayload = {
      ...payload,
      skuId: typeof payload.skuId === 'string'
        ? payload.skuId.trim()
        : payload.skuId,
      productName: typeof payload.productName === 'string'
        ? payload.productName.trim()
        : payload.productName,
      unit: typeof payload.unit === 'string'
        ? payload.unit.trim()
        : payload.unit,
      brand: typeof payload.brand === 'string'
        ? payload.brand.trim()
        : payload.brand,
      category: typeof payload.category === 'string'
        ? payload.category.trim()
        : payload.category,
    };

    let product;

    try {
      product = Product.create({
        ...normalizedPayload,
        imageName: null,
      });
    } catch (error) {
      throw new ValidationError(error.message);
    }

    try {
      if (image) {
        const uploadedImage = await this.storage.uploadProductImage(
          product.skuId,
          image,
        );

        uploadedImageName = uploadedImage.imageName;
      }

      const productWithImage = Product.create({
        ...product.toJSON(),
        imageName: uploadedImageName,
      });

      return await this.productRepository.createProduct(
        productWithImage,
      );
    } catch (error) {
      if (uploadedImageName) {
        try {
          await this.storage.deleteProductImage(
            product.skuId,
            uploadedImageName,
          );
        } catch (cleanupError) {
          console.error(
            'Failed to rollback product image:',
            cleanupError,
          );
        }
      }

      throw error;
    }
  }
}

module.exports = CreateProductUseCase;
