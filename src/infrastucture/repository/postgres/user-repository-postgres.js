const pool = require('../../database/postgres');
const UserRepository = require('../../../domain/user/user-repository');
const mapDBtoModel = require('../../util/user');
const { InvariantError, ClientError } = require('../../../common/exception');

class UserRepositoryPostgres extends UserRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  async create(data) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const groupIds = [...new Set(data.groupIds || [])];

      if (groupIds.length === 0) {
        throw new InvariantError('At least one kiosk group is required');
      }

      // Pastikan seluruh group tersedia dan aktif.
      const groupResult = await client.query(
        `
          SELECT group_id
          FROM pandora.kiosk_group
          WHERE group_id = ANY($1::uuid[])
            AND is_active = TRUE
        `,
        [groupIds]
      );

      if (groupResult.rows.length !== groupIds.length) {
        throw new ClientError(
          'One or more kiosk groups are invalid or inactive',
          400
        );
      }

      // Owner hanya boleh menggunakan group miliknya sendiri.
      if (data.createdByRole === 'owner') {
        const ownerGroupResult = await client.query(
          `
            SELECT group_id
            FROM pandora.user_kiosk_group
            WHERE user_id = $1
              AND group_id = ANY($2::uuid[])
          `,
          [data.createdBy, groupIds]
        );

        if (ownerGroupResult.rows.length !== groupIds.length) {
          throw new ClientError(
            'You can only assign kiosk groups that belong to your account',
            403
          );
        }
      } else if (data.createdByRole !== 'admin') {
        throw new ClientError('Access denied', 403);
      }

      // Buat user.
      const userResult = await client.query(
        `
          INSERT INTO pandora.users (
            full_name,
            email,
            password_hash,
            role,
            is_active,
            created_at,
            updated_at
          )
          VALUES ($1, LOWER($2), $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          RETURNING *
        `,
        [
          data.fullName,
          data.email,
          data.passwordHash,
          data.role,
          data.isActive ?? true,
        ]
      );

      const user = userResult.rows[0];

      // Hubungkan user dengan kiosk groups.
      for (const groupId of groupIds) {
        await client.query(
          `
            INSERT INTO pandora.user_kiosk_group (
              user_id,
              group_id,
              created_at
            )
            VALUES ($1, $2, CURRENT_TIMESTAMP)
          `,
          [user.user_id, groupId]
        );
      }

      await client.query('COMMIT');

      return {
        ...mapDBtoModel(user),
        groupIds,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findAll() {
    const query = `
      SELECT *
      FROM pandora.users
      ORDER BY created_at DESC
    `;

    const result = await this.pool.query(query);

    return result.rows.map(mapDBtoModel);
  }

  async findById(userId) {
    const query = `
      SELECT *
      FROM pandora.users
      WHERE user_id = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [userId]);

    return mapDBtoModel(result.rows[0]);
  }

  async findByEmail(email) {
    const query = `
      SELECT *
      FROM pandora.users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
    `;

    const result = await this.pool.query(query, [email]);

    return result.rows[0] || null;
  }

  async update(userId, data) {
    const allowedFields = {
      fullName: 'full_name',
      email: 'email',
      role: 'role',
    };

    const entries = Object.entries(data).filter(
      ([key, value]) =>
        allowedFields[key] && value !== undefined
    );

    if (entries.length === 0) {
      return this.findById(userId);
    }

    const values = [];

    const setClauses = entries.map(([key, value], index) => {
      values.push(
        key === 'email' ? String(value).toLowerCase() : value
      );

      return `${allowedFields[key]} = $${index + 1}`;
    });

    values.push(new Date());
    setClauses.push(`updated_at = $${values.length}`);

    values.push(userId);

    const query = `
      UPDATE pandora.users
      SET ${setClauses.join(', ')}
      WHERE user_id = $${values.length}
      RETURNING user_id
    `;

    const result = await this.pool.query(query, values);

    if (!result.rows[0]) return null;

    return this.findById(userId);
  }

  async updateStatus(userId, isActive) {
    const query = `
      UPDATE pandora.users
      SET
        is_active = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
      RETURNING user_id
    `;

    const result = await this.pool.query(query, [
      isActive,
      userId,
    ]);

    if (!result.rows[0]) return null;

    return this.findById(userId);
  }

  async updatePassword(userId, passwordHash) {
    const query = `
      UPDATE pandora.users
      SET
        password_hash = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
      RETURNING user_id
    `;

    const result = await this.pool.query(query, [
      passwordHash,
      userId,
    ]);

    return result.rows[0] || null;
  }

  async updateLastLogin(userId) {
    const query = `
      UPDATE pandora.users
      SET
        last_login_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
    `;

    await this.pool.query(query, [userId]);
  }

  async updateGroups(userId, groupIds, actor) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // Pastikan user target tersedia dan kunci record selama proses.
      const targetResult = await client.query(
        `
          SELECT user_id, role
          FROM pandora.users
          WHERE user_id = $1
          FOR UPDATE
        `,
        [userId]
      );

      const target = targetResult.rows[0];

      if (!target) {
        throw new ClientError('User not found', 404);
      }

      // OWNER hanya dapat mengatur OPERATOR.
      if (actor.role === 'owner') {
        if (target.role !== 'operator') {
          throw new ClientError(
            'You can only manage operators',
            403
          );
        }

        // Target harus berbagi minimal satu group yang sedang dimiliki owner.
        const accessResult = await client.query(
          `
            SELECT 1
            FROM pandora.user_kiosk_group target_group
            INNER JOIN pandora.user_kiosk_group owner_group
              ON owner_group.group_id = target_group.group_id
            WHERE target_group.user_id = $1
              AND owner_group.user_id = $2
            LIMIT 1
          `,
          [userId, actor.userId]
        );

        if (!accessResult.rows[0]) {
          throw new ClientError('User not found', 404);
        }
      } else if (actor.role !== 'admin') {
        throw new ClientError('Access denied', 403);
      }

      const uniqueGroupIds = [...new Set(groupIds)];

      if (uniqueGroupIds.length === 0) {
        throw new ClientError(
          'At least one kiosk group is required',
          400
        );
      }

      // Semua group tujuan harus tersedia dan aktif.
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

      // OWNER hanya boleh menetapkan group yang terhubung ke akunnya.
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
            'You can only assign kiosk groups that belong to your account',
            403
          );
        }
      }

      // Ganti seluruh assignment group dalam transaksi yang sama.
      await client.query(
        `
          DELETE FROM pandora.user_kiosk_group
          WHERE user_id = $1
        `,
        [userId]
      );

      for (const groupId of uniqueGroupIds) {
        await client.query(
          `
            INSERT INTO pandora.user_kiosk_group (
              user_id,
              group_id,
              created_at
            )
            VALUES ($1, $2, CURRENT_TIMESTAMP)
          `,
          [userId, groupId]
        );
      }

      const updatedResult = await client.query(
        `
          SELECT
            u.*,
            ARRAY_AGG(ukg.group_id) AS group_ids
          FROM pandora.users u
          INNER JOIN pandora.user_kiosk_group ukg
            ON ukg.user_id = u.user_id
          WHERE u.user_id = $1
          GROUP BY u.user_id
        `,
        [userId]
      );

      await client.query('COMMIT');

      const row = updatedResult.rows[0];

      return {
        ...mapDBtoModel(row),
        groupIds: row.group_ids || [],
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findAllVisible(actor) {
    let query;
    let values = [];

    if (actor.role === 'admin') {
      query = `
        SELECT
          u.*,
          COALESCE(
            ARRAY_AGG(DISTINCT ukg.group_id)
              FILTER (WHERE ukg.group_id IS NOT NULL),
            ARRAY[]::uuid[]
          ) AS group_ids
        FROM pandora.users u
        LEFT JOIN pandora.user_kiosk_group ukg
          ON ukg.user_id = u.user_id
        GROUP BY u.user_id
        ORDER BY u.created_at DESC
      `;
    } else if (actor.role === 'owner') {
      query = `
        SELECT
          u.*,
          COALESCE(
            ARRAY_AGG(DISTINCT target_group.group_id)
              FILTER (WHERE target_group.group_id IS NOT NULL),
            ARRAY[]::uuid[]
          ) AS group_ids
        FROM pandora.users u
        INNER JOIN pandora.user_kiosk_group target_group
          ON target_group.user_id = u.user_id
        WHERE u.role = 'operator'
          AND EXISTS (
            SELECT 1
            FROM pandora.user_kiosk_group owner_group
            WHERE owner_group.user_id = $1
              AND owner_group.group_id = target_group.group_id
          )
        GROUP BY u.user_id
        ORDER BY u.created_at DESC
      `;

      values = [actor.userId];
    } else {
      throw new ClientError('Access denied', 403);
    }

    const result = await this.pool.query(query, values);

    return result.rows.map((row) => ({
      ...mapDBtoModel(row),
      groupIds: row.group_ids || [],
    }));
  }

  async findByIdVisible(userId, actor) {
    let query;
    let values;

    if (actor.role === 'admin') {
      query = `
        SELECT
          u.*,
          COALESCE(
            ARRAY_AGG(DISTINCT ukg.group_id)
              FILTER (WHERE ukg.group_id IS NOT NULL),
            ARRAY[]::uuid[]
          ) AS group_ids
        FROM pandora.users u
        LEFT JOIN pandora.user_kiosk_group ukg
          ON ukg.user_id = u.user_id
        WHERE u.user_id = $1
        GROUP BY u.user_id
        LIMIT 1
      `;

      values = [userId];
    } else if (actor.role === 'owner') {
      query = `
        SELECT
          u.*,
          ARRAY_AGG(DISTINCT target_group.group_id) AS group_ids
        FROM pandora.users u
        INNER JOIN pandora.user_kiosk_group target_group
          ON target_group.user_id = u.user_id
        WHERE u.user_id = $1
          AND u.role = 'operator'
          AND EXISTS (
            SELECT 1
            FROM pandora.user_kiosk_group owner_group
            WHERE owner_group.user_id = $2
              AND owner_group.group_id = target_group.group_id
          )
        GROUP BY u.user_id
        LIMIT 1
      `;

      values = [userId, actor.userId];
    } else {
      throw new ClientError('Access denied', 403);
    }

    const result = await this.pool.query(query, values);
    const row = result.rows[0];

    if (!row) return null;

    return {
      ...mapDBtoModel(row),
      groupIds: row.group_ids || [],
    };
  }

  async canManageUser(userId, actor) {
    if (actor.role === 'admin') {
      const result = await this.pool.query(
        `
          SELECT user_id
          FROM pandora.users
          WHERE user_id = $1
          LIMIT 1
        `,
        [userId]
      );

      return Boolean(result.rows[0]);
    }

    if (actor.role === 'owner') {
      const result = await this.pool.query(
        `
          SELECT target.user_id
          FROM pandora.users target
          WHERE target.user_id = $1
            AND target.role = 'operator'
            AND EXISTS (
              SELECT 1
              FROM pandora.user_kiosk_group target_group
              INNER JOIN pandora.user_kiosk_group owner_group
                ON owner_group.group_id = target_group.group_id
              WHERE target_group.user_id = target.user_id
                AND owner_group.user_id = $2
            )
          LIMIT 1
        `,
        [userId, actor.userId]
      );

      return Boolean(result.rows[0]);
    }

    throw new ClientError('Access denied', 403);
  }
}

module.exports = UserRepositoryPostgres;