
const pool = require('../../database/postgres');
const KioskRepository = require('../../../domain/kiosk/kiosk-repository');
const mapDBtoModel = require('../../util/kiosk/index');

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

  async updateTemplatePlanogram(kioskId, planogram) {
    const query = `
      UPDATE pandora.kiosk
      SET
        design_planogram = $1,
        updated_at = $2
      WHERE kiosk_id = $3
      RETURNING
        kiosk_id,
        updated_at
    `;

    const values = [
      JSON.stringify(planogram),
      new Date(),
      kioskId,
    ];

    const result = await this.pool.query(query, values);

    return result.rows[0] || null;
  }

  async getTemplatePlanogram(kioskId) {
    const query = `
      SELECT
        kiosk_id,
        design_planogram,
        updated_at
      FROM pandora.kiosk
      WHERE kiosk_id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [kioskId]);

    return result.rows[0] || null;
  }
}

module.exports = KioskRepositoryPostgres;
