
const pool = require('../../database/postgres');

const ProductRepository = require('../../../domain/product/product-repository');
const mapDBtoModel = require('../../util/product');

const {
  ConflictError,
} = require('../../../common/exception');

class ProductRepositoryPostgres extends ProductRepository {
  constructor(database = pool) {
    super();

    if (!database || typeof database.query !== 'function') {
      throw new Error(
        'PRODUCT_REPOSITORY.INVALID_DATABASE_CONNECTION',
      );
    }

    this.pool = database;
  }

  async createProduct(product) {
    const query = `
      INSERT INTO pandora.product (
        sku_id,
        product_name,
        unit,
        brand,
        category,
        price,
        image_name
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      product.skuId,
      product.productName,
      product.unit,
      product.brand,
      product.category,
      Number(product.price),
      product.imageName,
    ];

    try {
      const result = await this.pool.query(query, values);

      return mapDBtoModel(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('SKU_ID_ALREADY_EXISTS');
      }

      throw error;
    }
  }

  async getAllProduct({
    search = '',
    brand = '',
    category = '',
  } = {}) {
    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      const skuParam = `$${values.length}`;

      values.push(`%${search}%`);
      const productParam = `$${values.length}`;

      conditions.push(
        `(sku_id ILIKE ${skuParam} OR product_name ILIKE ${productParam})`,
      );
    }

    if (brand) {
      values.push(`%${brand}%`);

      conditions.push(
        `brand ILIKE $${values.length}`,
      );
    }

    if (category) {
      values.push(`%${category}%`);

      conditions.push(
        `category ILIKE $${values.length}`,
      );
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const query = `
      SELECT *
      FROM pandora.product
      ${whereClause}
      ORDER BY sku_id ASC
    `;

    const result = await this.pool.query(query, values);

    return result.rows.map(mapDBtoModel);
  }

  async findBySku(skuId) {
    const query = `
      SELECT *
      FROM pandora.product
      WHERE sku_id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [skuId]);

    return mapDBtoModel(result.rows[0]);
  }

  async update(skuId, product) {
    const query = `
      UPDATE pandora.product
      SET
        product_name = $2,
        unit = $3,
        brand = $4,
        category = $5,
        price = $6,
        image_name = $7,
        updated_at = NOW()
      WHERE sku_id = $1
      RETURNING *
    `;

    const values = [
      skuId,
      product.productName,
      product.unit,
      product.brand,
      product.category,
      Number(product.price),
      product.imageName,
    ];

    const result = await this.pool.query(query, values);

    return mapDBtoModel(result.rows[0]);
  }

  async delete(skuId) {
    const query = `
      DELETE FROM pandora.product
      WHERE sku_id = $1
      RETURNING sku_id
    `;

    const result = await this.pool.query(query, [skuId]);

    return result.rowCount > 0;
  }
}

module.exports = ProductRepositoryPostgres;
