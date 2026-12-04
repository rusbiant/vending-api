
const { pipeline } = require('node:stream/promises');

const ApiResponse = require('../../../../common/api-response');

class ProductController {
  constructor({
    createProductUseCase,
    getAllProductUseCase,
    getProductBySkuUseCase,
    getProductImageUseCase,
    updateProductUseCase,
    deleteProductUseCase,
  }) {
    this.createProductUseCase = createProductUseCase;
    this.getAllProductUseCase = getAllProductUseCase;
    this.getProductBySkuUseCase = getProductBySkuUseCase;
    this.getProductImageUseCase = getProductImageUseCase;
    this.updateProductUseCase = updateProductUseCase;
    this.deleteProductUseCase = deleteProductUseCase;

    this.createProduct = this.createProduct.bind(this);
    this.getAllProduct = this.getAllProduct.bind(this);
    this.getProductBySku = this.getProductBySku.bind(this);
    this.getProductImage = this.getProductImage.bind(this);
    this.updateProduct = this.updateProduct.bind(this);
    this.deleteProduct = this.deleteProduct.bind(this);
  }

  toProductResponse(product) {
    return {
      skuId: product.skuId,
      productName: product.productName,
      unit: product.unit,
      brand: product.brand,
      category: product.category,
      price: Number(product.price),
      image: product.imageName
        ? `http://localhost:3001/api/product/${encodeURIComponent(product.skuId)}/image`
        : '',
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  async createProduct(req, res, next) {
    try {
      const result = await this.createProductUseCase.execute(
        req.body,
        req.file || null,
      );

      return res.status(201).json(
        ApiResponse.success(
          this.toProductResponse(result),
          'Product created successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  async getAllProduct(req, res, next) {
    try {
      const result = await this.getAllProductUseCase.execute(
        req.query,
      );

      return res.status(200).json(
        ApiResponse.success(
          result.map((product) =>
            this.toProductResponse(product),
          ),
          'Get products successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  async getProductBySku(req, res, next) {
    try {
      const product = await this.getProductBySkuUseCase.execute(
        req.params.skuId,
      );

      return res.status(200).json(
        ApiResponse.success(
          this.toProductResponse(product),
          'Get product successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  async getProductImage(req, res, next) {
    try {
      const image = await this.getProductImageUseCase.execute(
        req.params.skuId,
      );

      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
      ];

      const contentType = allowedTypes.includes(image.ContentType)
        ? image.ContentType
        : 'application/octet-stream';

      res.status(200);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader(
        'Cache-Control',
        'private, no-store, max-age=0',
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (image.ContentLength !== undefined) {
        res.setHeader('Content-Length', image.ContentLength);
      }

      await pipeline(image.Body, res);
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error);
        return;
      }

      next(error);
    }
  }

  async updateProduct(req, res, next) {
    try {
      const result = await this.updateProductUseCase.execute(
        req.params.skuId,
        {
          ...req.body,
          image: req.file || null,
        },
      );

      return res.status(200).json(
        ApiResponse.success(
          this.toProductResponse(result),
          'Product updated successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteProduct(req, res, next) {
    try {
      const result = await this.deleteProductUseCase.execute(
        req.params.skuId,
      );

      return res.status(200).json(
        ApiResponse.success(
          result,
          'Product deleted successfully',
        ),
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ProductController;
