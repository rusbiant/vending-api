
const { NotFoundError } = require('../../../common/exception');

class GetProductImageUseCase {
  constructor({ productRepository, r2Storage }) {
    this.productRepository = productRepository;
    this.r2Storage = r2Storage;
  }

  async execute(skuId) {
    const normalizedSkuId = String(skuId || '').trim();

    if (!normalizedSkuId) {
      const error = new Error('SKU ID wajib diisi');
      error.statusCode = 400;
      throw error;
    }

    const product = await this.productRepository.findBySku(
      normalizedSkuId,
    );

    if (!product) {
      throw new NotFoundError('Product tidak ditemukan');
    }

    if (!product.imageName) {
      throw new NotFoundError('Product image tidak ditemukan');
    }

    let image;

    try {
      image = await this.r2Storage.getProductImage(
        product.skuId,
        product.imageName,
      );
    } catch (error) {
      if (
        error.name === 'NoSuchKey' ||
        error.$metadata?.httpStatusCode === 404
      ) {
        throw new NotFoundError('Product image tidak ditemukan');
      }

      throw error;
    }

    if (!image || !image.Body) {
      throw new NotFoundError('Product image tidak ditemukan');
    }

    return image;
  }
}

module.exports = GetProductImageUseCase;
