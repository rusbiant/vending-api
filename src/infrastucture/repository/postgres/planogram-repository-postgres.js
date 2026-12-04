
const pool = require('../../database/postgres');

const PlanogramRepository = require('../../../domain/planogram/planogram-repository');

const {
  mapDBToModel,
  mapDetailDBToModel,
} = require('../../util/planogram');

class PlanogramRepositoryPostgres extends PlanogramRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  /**
   * Mengambil detail planogram beserta informasi produk.
   *
   * @param {object} database
   * @param {number} planogramId
   * @returns {Promise<Array>}
   */
  async getDetailsByPlanogramId(database, planogramId) {
    try {
      const result = await database.query(
        `SELECT
          pd.planogram_detail_id,
          pd.planogram_id,
          pd.column_number,
          pd.sku_id,
          pd.price,
          pd.capacity,
          pd.inventory,
          pd.created_at,
          pd.updated_at,
          p.product_name,
          p.image_name,
          p.price AS product_price
        FROM pandora.planogram_detail pd
        INNER JOIN pandora.product p
          ON p.sku_id = pd.sku_id
        WHERE pd.planogram_id = $1
        ORDER BY pd.column_number ASC`,
        [planogramId]
      );

      return result.rows.map(mapDetailDBToModel);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Membuat versi planogram baru.
   *
   * Planogram aktif sebelumnya akan menjadi inactive.
   * Seluruh proses dilakukan dalam satu transaction.
   *
   * @param {object} planogram
   * @returns {Promise<object>}
   */
  async createVersion(planogram) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // Lock kiosk agar tidak terjadi pembuatan versi
      // planogram aktif secara bersamaan.
      const kioskResult = await client.query(
        `SELECT kiosk_id
         FROM pandora.kiosk
         WHERE kiosk_id = $1
         FOR UPDATE`,
        [planogram.kioskId]
      );

      if (kioskResult.rowCount === 0) {
        const error = new Error('KIOSK.NOT_FOUND');
        error.code = 'KIOSK.NOT_FOUND';
        throw error;
      }

      // Nonaktifkan planogram aktif sebelumnya.
      await client.query(
        `UPDATE pandora.planogram
         SET
           status = 'inactive',
           updated_at = CURRENT_TIMESTAMP
         WHERE kiosk_id = $1
           AND status = 'active'`,
        [planogram.kioskId]
      );

      // Insert planogram versi baru.
      const planogramResult = await client.query(
        `INSERT INTO pandora.planogram (
          kiosk_id,
          planogram_name,
          status
        )
        VALUES ($1, $2, 'active')
        RETURNING *`,
        [
          planogram.kioskId,
          planogram.planogramName,
        ]
      );

      const savedPlanogram = mapDBToModel(
        planogramResult.rows[0]
      );

      // Insert detail planogram.
      for (const detail of planogram.details) {
        await client.query(
          `INSERT INTO pandora.planogram_detail (
            planogram_id,
            column_number,
            sku_id,
            price,
            capacity,
            inventory
          )
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            savedPlanogram.planogramId,
            detail.columnNumber,
            detail.skuId,
            detail.price,
            detail.capacity,
            detail.inventory,
          ]
        );
      }

      // Ambil detail yang sudah tersimpan.
      const details = await this.getDetailsByPlanogramId(
        client,
        savedPlanogram.planogramId
      );

      await client.query('COMMIT');

      return {
        ...savedPlanogram,
        details,
      };
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // Jangan menimpa error utama dengan error rollback.
      }

      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Mengambil planogram aktif berdasarkan kiosk.
   *
   * @param {string} kioskId
   * @returns {Promise<object|null>}
   */
  async findActiveByKiosk(kioskId) {
    try {
      const result = await this.pool.query(
        `SELECT
          pg.*,
          k.kiosk_name
        FROM pandora.planogram pg
        INNER JOIN pandora.kiosk k
          ON k.kiosk_id = pg.kiosk_id
        WHERE pg.kiosk_id = $1
          AND pg.status = 'active'
        LIMIT 1`,
        [kioskId]
      );

      if (result.rowCount === 0) {
        return null;
      }

      const planogram = mapDBToModel(result.rows[0]);

      planogram.details = await this.getDetailsByPlanogramId(
        this.pool,
        planogram.planogramId
      );

      return planogram;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Mengambil planogram berdasarkan ID.
   *
   * @param {number} planogramId
   * @returns {Promise<object|null>}
   */
  async findById(planogramId) {
    try {
      const result = await this.pool.query(
        `SELECT
          pg.*,
          k.kiosk_name
        FROM pandora.planogram pg
        INNER JOIN pandora.kiosk k
          ON k.kiosk_id = pg.kiosk_id
        WHERE pg.planogram_id = $1`,
        [planogramId]
      );

      if (result.rowCount === 0) {
        return null;
      }

      const planogram = mapDBToModel(result.rows[0]);

      planogram.details = await this.getDetailsByPlanogramId(
        this.pool,
        planogram.planogramId
      );

      return planogram;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Mengambil daftar planogram dengan filter.
   *
   * filters:
   * - kioskId
   * - status
   * - search
   *
   * @param {object} filters
   * @returns {Promise<Array>}
   */
  async findAll(filters = {}) {
    try {
      const conditions = [];
      const values = [];

      if (filters.kioskId) {
        values.push(filters.kioskId);
        conditions.push(
          `pg.kiosk_id = $${values.length}`
        );
      }

      if (filters.status) {
        values.push(filters.status);
        conditions.push(
          `pg.status = $${values.length}`
        );
      }

      if (filters.search) {
        values.push(`%${filters.search}%`);
        conditions.push(
          `(pg.planogram_name ILIKE $${values.length}
            OR pg.kiosk_id ILIKE $${values.length}
            OR k.kiosk_name ILIKE $${values.length})`
        );
      }

      const whereClause =
        conditions.length > 0
          ? `WHERE ${conditions.join(' AND ')}`
          : '';

      const result = await this.pool.query(
        `SELECT
          pg.*,
          k.kiosk_name
        FROM pandora.planogram pg
        INNER JOIN pandora.kiosk k
          ON k.kiosk_id = pg.kiosk_id
        ${whereClause}
        ORDER BY pg.created_at DESC`,
        values
      );

      const planograms = result.rows.map(mapDBToModel);

      // Ambil detail setiap planogram.
      const planogramsWithDetails = await Promise.all(
        planograms.map(async (planogram) => {
          const details = await this.getDetailsByPlanogramId(
            this.pool,
            planogram.planogramId
          );

          return {
            ...planogram,
            details,
          };
        })
      );

      return planogramsWithDetails;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Memperbarui inventory pada planogram aktif.
   *
   * Tidak membuat versi planogram baru.
   *
   * @param {object} payload
   * @returns {Promise<object|null>}
   */
  async updateInventory({
    planogramId,
    columnNumber,
    inventory,
  }) {
    try {
      const result = await this.pool.query(
        `WITH updated AS (
          UPDATE pandora.planogram_detail AS pd
          SET
            inventory = $3,
            updated_at = CURRENT_TIMESTAMP
          FROM pandora.planogram AS pg
          WHERE pd.planogram_id = pg.planogram_id
            AND pd.planogram_id = $1
            AND pd.column_number = $2
            AND pg.status = 'active'
            AND $3::integer >= 0
            AND $3::integer <= pd.capacity
          RETURNING pd.*
        )
        SELECT
          u.planogram_detail_id,
          u.planogram_id,
          u.column_number,
          u.sku_id,
          u.price,
          u.capacity,
          u.inventory,
          u.created_at,
          u.updated_at,
          p.product_name,
          p.image_name,
          p.price AS product_price
        FROM updated u
        INNER JOIN pandora.product p
          ON p.sku_id = u.sku_id`,
        [
          planogramId,
          columnNumber,
          inventory,
        ]
      );

      if (result.rowCount === 0) {
        return null;
      }

      return mapDetailDBToModel(result.rows[0]);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = PlanogramRepositoryPostgres;
