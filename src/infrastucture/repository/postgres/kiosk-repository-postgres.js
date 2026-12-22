
const pool = require('../../database/postgres');
const KioskRepository = require('../../../domain/kiosk/kiosk-repository');
const mapDBtoModel = require('../../util/kiosk/index');
const ClientError = require('../../../common/exception/client-error');

class KioskRepositoryPostgres extends KioskRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  /**
   * Mengambil kiosk beserta total inventory dan capacity
   * dari Planogram yang aktif.
   */
  async findAll() {
    const query = `
      SELECT
        k.*,
        COALESCE(pg.inventory, 0)::INTEGER AS inventory,
        COALESCE(pg.capacity, 0)::INTEGER AS capacity
      FROM pandora.kiosk k
      LEFT JOIN LATERAL (
        SELECT
          SUM(pd.inventory) AS inventory,
          SUM(pd.capacity) AS capacity
        FROM pandora.planogram p
        INNER JOIN pandora.planogram_detail pd
          ON pd.planogram_id = p.planogram_id
        WHERE p.kiosk_id = k.kiosk_id
          AND p.status = 'active'
      ) pg ON TRUE
      ORDER BY k.machine_id
    `;

    const result = await this.pool.query(query);

    return result.rows.map(mapDBtoModel);
  }

  /**
   * Mengambil kiosk berdasarkan kiosk_id.
   */
  async findById(kioskId) {
    const query = `
      SELECT
        k.*,
        COALESCE(pg.inventory, 0)::INTEGER AS inventory,
        COALESCE(pg.capacity, 0)::INTEGER AS capacity
      FROM pandora.kiosk k
      LEFT JOIN LATERAL (
        SELECT
          SUM(pd.inventory) AS inventory,
          SUM(pd.capacity) AS capacity
        FROM pandora.planogram p
        INNER JOIN pandora.planogram_detail pd
          ON pd.planogram_id = p.planogram_id
        WHERE p.kiosk_id = k.kiosk_id
          AND p.status = 'active'
      ) pg ON TRUE
      WHERE k.kiosk_id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [kioskId]);

    if (!result.rows[0]) {
      return null;
    }

    return mapDBtoModel(result.rows[0]);
  }

  /**
   * Mengambil kiosk berdasarkan machine_id.
   */
  async findByMachineId(machineId) {
    const query = `
      SELECT
        k.*,
        COALESCE(pg.inventory, 0)::INTEGER AS inventory,
        COALESCE(pg.capacity, 0)::INTEGER AS capacity
      FROM pandora.kiosk k
      LEFT JOIN LATERAL (
        SELECT
          SUM(pd.inventory) AS inventory,
          SUM(pd.capacity) AS capacity
        FROM pandora.planogram p
        INNER JOIN pandora.planogram_detail pd
          ON pd.planogram_id = p.planogram_id
        WHERE p.kiosk_id = k.kiosk_id
          AND p.status = 'active'
      ) pg ON TRUE
      WHERE k.machine_id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [machineId]);

    if (!result.rows[0]) {
      return null;
    }

    return mapDBtoModel(result.rows[0]);
  }

  async create(data) {
    const query = `
      INSERT INTO pandora.kiosk (
        kiosk_id,
        kiosk_name,
        location,
        partner_id,
        machine_id,
        payment_method,
        design_planogram,
        kiosk_status,
        last_transaction,
        last_activity,
        midtrans_id,
        created_at,
        updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13
      )
      RETURNING kiosk_id
    `;

    const values = [
      data.kiosk_id,
      data.kiosk_name,
      data.location,
      data.partner_id,
      data.machine_id,
      JSON.stringify(data.payment_method),
      data.design_planogram,
      data.kiosk_status,
      data.last_transaction,
      data.last_activity,
      data.midtrans_id,
      data.created_at,
      data.updated_at,
    ];

    const result = await this.pool.query(query, values);

    return result.rows[0];
  }

  async update(kioskId, data) {
    const allowedFields = [
      'kiosk_name',
      'location',
      'partner_id',
      'payment_method',
      'design_planogram',
      'kiosk_status',
      'last_transaction',
      'last_activity',
      'midtrans_id',
    ];

    const entries = Object.entries(data).filter(
      ([key, value]) =>
        allowedFields.includes(key) && value !== undefined
    );

    if (entries.length === 0) {
      return this.findById(kioskId);
    }

    const values = [];

    const setClauses = entries.map(([key, value], index) => {
      values.push(
        key === 'payment_method' ? JSON.stringify(value) : value
      );

      return `${key} = $${index + 1}`;
    });

    values.push(new Date());
    setClauses.push(`updated_at = $${values.length}`);

    values.push(kioskId);

    const query = `
      UPDATE pandora.kiosk
      SET ${setClauses.join(', ')}
      WHERE kiosk_id = $${values.length}
      RETURNING kiosk_id
    `;

    const result = await this.pool.query(query, values);

    if (!result.rows[0]) {
      return null;
    }

    return this.findById(kioskId);
  }

  async updateActiveStatus(kioskId, isActive, actor) {
    const ClientError = require('../../../common/exception/client-error');

    if (!actor || actor.role !== 'admin') {
      throw new ClientError('Access denied', 403);
    }

    const result = await this.pool.query(
      `
        UPDATE pandora.kiosk
        SET
          is_active = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE kiosk_id = $2
        RETURNING kiosk_id, is_active
      `,
      [isActive, kioskId]
    );

    return result.rows[0] || null;
  }

  async updateTemplatePlanogram(kioskId, planogram, actor) {
    const canAccess = await this.canAccessKiosk(kioskId, actor);

    if (!canAccess) {
      return null;
    }

    const result = await this.pool.query(
      `
        UPDATE pandora.kiosk
        SET
          design_planogram = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE kiosk_id = $2
        RETURNING kiosk_id, updated_at
      `,
      [JSON.stringify(planogram), kioskId]
    );

    return result.rows[0] || null;
  }

  async getTemplatePlanogram(kioskId, actor) {
    const canAccess = await this.canAccessKiosk(kioskId, actor);

    if (!canAccess) {
      return null;
    }

    const result = await this.pool.query(
      `
        SELECT
          kiosk_id,
          design_planogram,
          updated_at
        FROM pandora.kiosk
        WHERE kiosk_id = $1
        LIMIT 1
      `,
      [kioskId]
    );

    return result.rows[0] || null;
  }

  async findAllVisible(actor) {
    if (!actor || !['admin', 'owner', 'operator'].includes(actor.role)) {
      throw new ClientError('Access denied', 403);
    }

    const query = `
      SELECT DISTINCT
        k.*,
        COALESCE(pg.inventory, 0)::INTEGER AS inventory,
        COALESCE(pg.capacity, 0)::INTEGER AS capacity
      FROM pandora.kiosk k
      LEFT JOIN LATERAL (
        SELECT
          SUM(pd.inventory) AS inventory,
          SUM(pd.capacity) AS capacity
        FROM pandora.planogram p
        INNER JOIN pandora.planogram_detail pd
          ON pd.planogram_id = p.planogram_id
        WHERE p.kiosk_id = k.kiosk_id
          AND p.status = 'active'
      ) pg ON TRUE
      ${
        actor.role === 'admin'
          ? ''
          : `
            INNER JOIN pandora.kiosk_group_kiosk kgk
              ON kgk.kiosk_id = k.kiosk_id
            INNER JOIN pandora.user_kiosk_group ukg
              ON ukg.group_id = kgk.group_id
            WHERE ukg.user_id = $1
          `
      }
      ORDER BY k.machine_id
    `;

    const result = await this.pool.query(
      query,
      actor.role === 'admin' ? [] : [actor.userId]
    );

    return result.rows.map(mapDBtoModel);
  }

  async createWithGroups(data, groupIds, actor) {
    try {
      await client.query('BEGIN');

      if (!actor || !['admin', 'owner'].includes(actor.role)) {
        throw new ClientError('Access denied', 403);
      }

      const uniqueGroupIds = [...new Set(groupIds || [])];

      if (actor.role === 'owner' && uniqueGroupIds.length === 0) {
        throw new ClientError(
          'At least one kiosk group is required',
          400
        );
      }

      if (uniqueGroupIds.length > 0) {
        const activeGroups = await client.query(
          `
            SELECT group_id
            FROM pandora.kiosk_group
            WHERE group_id = ANY($1::uuid[])
              AND is_active = TRUE
          `,
          [uniqueGroupIds]
        );

        if (activeGroups.rows.length !== uniqueGroupIds.length) {
          throw new ClientError(
            'One or more kiosk groups are invalid or inactive',
            400
          );
        }

        if (actor.role === 'owner') {
          const ownerGroups = await client.query(
            `
              SELECT group_id
              FROM pandora.user_kiosk_group
              WHERE user_id = $1
                AND group_id = ANY($2::uuid[])
          `,
            [actor.userId, uniqueGroupIds]
          );

          if (ownerGroups.rows.length !== uniqueGroupIds.length) {
            throw new ClientError(
              'Cannot assign kiosk to a group outside your ownership',
              403
            );
          }
        }
      }

      const kioskResult = await client.query(
        `
          INSERT INTO pandora.kiosk (
            kiosk_id,
            kiosk_name,
            location,
            partner_id,
            machine_id,
            payment_method,
            design_planogram,
            kiosk_status,
            last_transaction,
            last_activity,
            midtrans_id,
            created_at,
            updated_at
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10, $11, $12, $13
          )
          RETURNING *
        `,
        [
          data.kiosk_id,
          data.kiosk_name,
          data.location,
          data.partner_id,
          data.machine_id,
          JSON.stringify(data.payment_method),
          data.design_planogram,
          data.kiosk_status,
          data.last_transaction,
          data.last_activity,
          data.midtrans_id,
          data.created_at,
          data.updated_at,
        ]
      );

      for (const groupId of uniqueGroupIds) {
        await client.query(
          `
            INSERT INTO pandora.kiosk_group_kiosk (
              kiosk_id,
              group_id,
              created_at
            )
            VALUES ($1, $2, CURRENT_TIMESTAMP)
          `,
          [data.kiosk_id, groupId]
        );
      }

      await client.query('COMMIT');

      return {
        kioskId: kioskResult.rows[0].kiosk_id,
        groupIds: uniqueGroupIds,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateActiveStatus(kioskId, isActive, actor) {
    if (!actor || actor.role !== 'admin') {
      throw new ClientError(
        'Only admin can change kiosk active status',
        403
      );
    }

    const result = await this.pool.query(
      `
        UPDATE pandora.kiosk
        SET
          is_active = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE kiosk_id = $2
        RETURNING kiosk_id, is_active
      `,
      [isActive, kioskId]
    );

    return result.rows[0] || null;
  }

  async canAccessKiosk(kioskId, actor, database = this.pool) {
    if (!actor || !['admin', 'owner', 'operator'].includes(actor.role)) {
      return false;
    }

    if (actor.role === 'admin') {
      const result = await database.query(
        `SELECT 1 FROM pandora.kiosk WHERE kiosk_id = $1 LIMIT 1`,
        [kioskId]
      );

      return Boolean(result.rows[0]);
    }

    const result = await database.query(
      `
        SELECT 1
        FROM pandora.kiosk k
        INNER JOIN pandora.kiosk_group_kiosk kgk
          ON kgk.kiosk_id = k.kiosk_id
        INNER JOIN pandora.user_kiosk_group ukg
          ON ukg.group_id = kgk.group_id
        WHERE k.kiosk_id = $1
          AND ukg.user_id = $2
        LIMIT 1
      `,
      [kioskId, actor.userId]
    );

    return Boolean(result.rows[0]);
  }
}

module.exports = KioskRepositoryPostgres;
