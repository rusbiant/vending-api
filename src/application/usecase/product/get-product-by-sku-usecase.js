
const {
  ValidationError,
  NotFoundError,
} = require('../../../common/exception');

class GetProductBySkuUseCase {
  constructor({ productRepository }) {
    this.productRepository = productRepository;
  }

  async execute(skuId) {
    const normalizedSkuId = String(skuId || '').trim();

    if (!normalizedSkuId) {
      throw new ValidationError('SKU ID wajib diisi');
    }

    const product = await this.productRepository.findBySku(
      normalizedSkuId,
    );

    if (!product) {
      throw new NotFoundError('Product tidak ditemukan');
    }

    return product;
  }
}

module.exports = GetProductBySkuUseCase;
