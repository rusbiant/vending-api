class GetAllProductUseCase {
  constructor({ productRepository }) {
    this.productRepository = productRepository;
  }

  async execute(filters = {}) {
    return this.productRepository.getAllProduct({
      search: filters.search?.trim() || '',
      brand: filters.brand?.trim() || '',
      category: filters.category?.trim() || '',
    });
  }
}

module.exports = GetAllProductUseCase;