const pool = require('../../database/postgres');

const VoucherGroupRepository = require(
  '../../../domain/voucher-group/voucher-group-repository'
);

const {
  NotFoundError,
  ValidationError,
} = require('../../../common/exception');

class VoucherGroupRepositoryPostgres extends VoucherGroupRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  async validateKiosks(client, kioskIds = []) {
    if (!kioskIds.length) {
      return;
    }

    const result = await client.query(
      `SELECT kiosk_id
       FROM pandora.kiosk
       WHERE kiosk_id = ANY($1::varchar[])`,
      [kioskIds]
    );

    const existingIds = new Set(
      result.rows.map((row) => row.kiosk_id)
    );

    const invalidIds = kioskIds.filter(
      (id) => !existingIds.has(id)
    );

    if (invalidIds.length) {
      throw new ValidationError(
        `VOUCHER_GROUP.INVALID_KIOSK_IDS: ${invalidIds.join(', ')}`
      );
    }
  }

  async syncKiosks(client, voucherGroupId, kioskIds) {
    await this.validateKiosks(client, kioskIds);

    await client.query(
      `DELETE FROM pandora.kiosk_voucher_group
       WHERE voucher_group_id = $1`,
      [voucherGroupId]
    );

    if (!kioskIds.length) {
      return;
    }

    await client.query(
      `INSERT INTO pandora.kiosk_voucher_group (
         kiosk_id,
         voucher_group_id
       )
       SELECT
         kiosk_id,
         $1
       FROM UNNEST($2::varchar[]) AS kiosk_id`,
      [voucherGroupId, kioskIds]
    );
  }

  async getGroupByIdWithClient(client, voucherGroupId) {
    const result = await client.query(
      `SELECT
         vg.voucher_group_id,
         vg.group_name,
         vg.description,
         vg.status,
         vg.created_at,
         vg.updated_at,
         COALESCE(
           JSON_AGG(
             JSON_BUILD_OBJECT(
               'kioskId', k.kiosk_id,
               'kioskName', k.kiosk_name,
               'machineId', k.machine_id,
               'location', k.location
             )
             ORDER BY k.machine_id
           ) FILTER (WHERE k.kiosk_id IS NOT NULL),
           '[]'::json
         ) AS kiosks
       FROM pandora.voucher_group vg
       LEFT JOIN pandora.kiosk_voucher_group kvg
         ON kvg.voucher_group_id = vg.voucher_group_id
       LEFT JOIN pandora.kiosk k
         ON k.kiosk_id = kvg.kiosk_id
       WHERE vg.voucher_group_id = $1
       GROUP BY vg.voucher_group_id`,
      [voucherGroupId]
    );

    return this.mapRow(result.rows[0]);
  }

  mapRow(row) {
    if (!row) {
      return null;
    }

    return {
      voucherGroupId: Number(row.voucher_group_id),
      groupName: row.group_name,
      description: row.description,
      status: row.status,
      kiosks:
        typeof row.kiosks === 'string'
          ? JSON.parse(row.kiosks)
          : row.kiosks || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async create(data) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      await this.validateKiosks(client, data.kioskIds);

      const result = await client.query(
        `INSERT INTO pandora.voucher_group (
           group_name,
           description,
           status
         )
         VALUES ($1, $2, $3)
         RETURNING voucher_group_id`,
        [
          data.groupName,
          data.description,
          data.status,
        ]
      );

      const voucherGroupId = Number(
        result.rows[0].voucher_group_id
      );

      await this.syncKiosks(
        client,
        voucherGroupId,
        data.kioskIds
      );

      const group = await this.getGroupByIdWithClient(
        client,
        voucherGroupId
      );

      await client.query('COMMIT');

      return group;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // Pertahankan error utama.
      }

      throw error;
    } finally {
      client.release();
    }
  }

  async findAll() {
    const result = await this.pool.query(
      `SELECT
         vg.voucher_group_id,
         vg.group_name,
         vg.description,
         vg.status,
         vg.created_at,
         vg.updated_at,
         COALESCE(
           JSON_AGG(
             JSON_BUILD_OBJECT(
               'kioskId', k.kiosk_id,
               'kioskName', k.kiosk_name,
               'machineId', k.machine_id,
               'location', k.location
             )
             ORDER BY k.machine_id
           ) FILTER (WHERE k.kiosk_id IS NOT NULL),
           '[]'::json
         ) AS kiosks
       FROM pandora.voucher_group vg
       LEFT JOIN pandora.kiosk_voucher_group kvg
         ON kvg.voucher_group_id = vg.voucher_group_id
       LEFT JOIN pandora.kiosk k
         ON k.kiosk_id = kvg.kiosk_id
       GROUP BY vg.voucher_group_id
       ORDER BY vg.created_at DESC`
    );

    return result.rows.map((row) => this.mapRow(row));
  }

  async findById(voucherGroupId) {
    const result = await this.pool.query(
      `SELECT
         vg.voucher_group_id,
         vg.group_name,
         vg.description,
         vg.status,
         vg.created_at,
         vg.updated_at,
         COALESCE(
           JSON_AGG(
             JSON_BUILD_OBJECT(
               'kioskId', k.kiosk_id,
               'kioskName', k.kiosk_name,
               'machineId', k.machine_id,
               'location', k.location
             )
             ORDER BY k.machine_id
           ) FILTER (WHERE k.kiosk_id IS NOT NULL),
           '[]'::json
         ) AS kiosks
       FROM pandora.voucher_group vg
       LEFT JOIN pandora.kiosk_voucher_group kvg
         ON kvg.voucher_group_id = vg.voucher_group_id
       LEFT JOIN pandora.kiosk k
         ON k.kiosk_id = kvg.kiosk_id
       WHERE vg.voucher_group_id = $1
       GROUP BY vg.voucher_group_id
       LIMIT 1`,
      [voucherGroupId]
    );

    return this.mapRow(result.rows[0]);
  }

  async update(voucherGroupId, data) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const groupResult = await client.query(
        `SELECT voucher_group_id
         FROM pandora.voucher_group
         WHERE voucher_group_id = $1
         FOR UPDATE`,
        [voucherGroupId]
      );

      if (groupResult.rowCount === 0) {
        throw new NotFoundError(
          'VOUCHER_GROUP.NOT_FOUND'
        );
      }

      if (data.kioskIds !== undefined) {
        await this.validateKiosks(
          client,
          data.kioskIds
        );
      }

      await client.query(
        `UPDATE pandora.voucher_group
         SET
           group_name = $1,
           description = $2,
           status = $3,
           updated_at = CURRENT_TIMESTAMP
         WHERE voucher_group_id = $4`,
        [
          data.groupName,
          data.description,
          data.status,
          voucherGroupId,
        ]
      );

      if (data.kioskIds !== undefined) {
        await this.syncKiosks(
          client,
          voucherGroupId,
          data.kioskIds
        );
      }

      const group = await this.getGroupByIdWithClient(
        client,
        voucherGroupId
      );

      await client.query('COMMIT');

      return group;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // Pertahankan error utama.
      }

      throw error;
    } finally {
      client.release();
    }
  }

  async updateStatus(voucherGroupId, status) {
    const result = await this.pool.query(
      `UPDATE pandora.voucher_group
       SET
         status = $1,
         updated_at = CURRENT_TIMESTAMP
       WHERE voucher_group_id = $2
       RETURNING voucher_group_id`,
      [status, voucherGroupId]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError(
        'VOUCHER_GROUP.NOT_FOUND'
      );
    }

    return this.findById(voucherGroupId);
  }
}

module.exports = VoucherGroupRepositoryPostgres;