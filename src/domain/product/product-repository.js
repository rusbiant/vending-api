
class ProductRepository {
  async createProduct(product) {
    throw new Error('PRODUCT_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async getAllProduct(filters = {}) {
    throw new Error('PRODUCT_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async findBySku(skuId) {
    throw new Error('PRODUCT_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async update(skuId, product) {
    throw new Error('PRODUCT_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }

  async delete(skuId) {
    throw new Error('PRODUCT_REPOSITORY.METHOD_NOT_IMPLEMENTED');
  }
}

module.exports = ProductRepository;
