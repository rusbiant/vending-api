
const pool = require('../../database/postgres');
const UserRepository = require('../../../domain/user/user-repository');
const mapDBtoModel = require('../../util/user');
const {
  InvariantError,
  ClientError,
} = require('../../../common/exception');

class UserRepositoryPostgres extends UserRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  /**
   * Create User
   *
   * Admin:
   * - Can create Owner.
   * - Can create Operator with a selected Owner.
   *
   * Owner:
   * - Can create Operator only.
   * - The created Operator automatically belongs to that Owner.
   */
  async create(data) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const groupIds = [...new Set(data.groupIds || [])];

      if (groupIds.length === 0) {
        throw new InvariantError(
          'At least one kiosk group is required'
        );
      }

      if (!['owner', 'operator'].includes(data.role)) {
        throw new ClientError('Invalid user role', 400);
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

      // Tentukan Owner dari pembuat atau Owner yang dipilih Admin.
      let ownerId = data.ownerId || null;

      if (data.createdByRole === 'owner') {
        if (data.role !== 'operator') {
          throw new ClientError(
            'Owner can only create operators',
            403
          );
        }

        if (ownerId && ownerId !== data.createdBy) {
          throw new ClientError(
            'Owner cannot assign another owner',
            403
          );
        }

        ownerId = data.createdBy;
      } else if (data.createdByRole === 'admin') {
        if (data.role === 'operator' && !ownerId) {
          throw new ClientError(
            'Operator must have an owner',
            400
          );
        }

        if (data.role === 'owner' && ownerId) {
          throw new ClientError(
            'Owner cannot have an owner ID',
            400
          );
        }
      } else {
        throw new ClientError('Access denied', 403);
      }

      // Validasi Owner untuk Operator.
      if (data.role === 'operator') {
        const ownerResult = await client.query(
          `
            SELECT user_id
            FROM pandora.users
            WHERE user_id = $1
              AND role = 'owner'
              AND is_active = TRUE
            FOR SHARE
          `,
          [ownerId]
        );

        if (!ownerResult.rows[0]) {
          throw new ClientError(
            'Owner not found or inactive',
            400
          );
        }

        // Semua group Operator harus dimiliki Owner.
        const ownerGroups = await client.query(
          `
            SELECT group_id
            FROM pandora.user_kiosk_group
            WHERE user_id = $1
              AND group_id = ANY($2::uuid[])
          `,
          [ownerId, groupIds]
        );

        if (ownerGroups.rows.length !== groupIds.length) {
          throw new ClientError(
            'All operator groups must belong to the selected owner',
            403
          );
        }
      } else if (ownerId) {
        throw new ClientError(
          'Owner cannot have an owner ID',
          400
        );
      }

      // Buat user.
      const userResult = await client.query(
        `
          INSERT INTO pandora.users (
            full_name,
            email,
            password_hash,
            role,
            owner_id,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            $1,
            LOWER($2),
            $3,
            $4,
            $5,
            $6,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          RETURNING *
        `,
        [
          data.fullName,
          data.email,
          data.passwordHash,
          data.role,
          ownerId,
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

      // Gunakan toJSON agar passwordHash tidak terekspos.
      return {
        ...mapDBtoModel(user).toJSON(),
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
    const result = await this.pool.query(
      `
        SELECT *
        FROM pandora.users
        ORDER BY created_at DESC
      `
    );

    return result.rows.map(mapDBtoModel);
  }

  async findById(userId) {
    const result = await this.pool.query(
      `
        SELECT *
        FROM pandora.users
        WHERE user_id = $1
        LIMIT 1
      `,
      [userId]
    );

    return mapDBtoModel(result.rows[0]);
  }

  /**
   * Digunakan untuk proses authentication.
   * Mengembalikan raw row karena membutuhkan password_hash.
   */
  async findByEmail(email) {
    const result = await this.pool.query(
      `
        SELECT *
        FROM pandora.users
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1
      `,
      [email]
    );

    return result.rows[0] || null;
  }

  /**
   * Update profile.
   * Role tidak boleh diubah melalui method ini.
   */
  async update(userId, data) {
    const allowedFields = {
      fullName: 'full_name',
      email: 'email',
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
        key === 'email'
          ? String(value).trim().toLowerCase()
          : value
      );

      return `${allowedFields[key]} = $${index + 1}`;
    });

    values.push(new Date());
    setClauses.push(`updated_at = $${values.length}`);

    values.push(userId);

    const result = await this.pool.query(
      `
        UPDATE pandora.users
        SET ${setClauses.join(', ')}
        WHERE user_id = $${values.length}
        RETURNING user_id
      `,
      values
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.findById(userId);
  }

  async updateStatus(userId, isActive) {
    const result = await this.pool.query(
      `
        UPDATE pandora.users
        SET
          is_active = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $2
        RETURNING user_id
      `,
      [isActive, userId]
    );

    if (!result.rows[0]) {
      return null;
    }

    return this.findById(userId);
  }

  async updatePassword(userId, passwordHash) {
    const result = await this.pool.query(
      `
        UPDATE pandora.users
        SET
          password_hash = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $2
        RETURNING user_id
      `,
      [passwordHash, userId]
    );

    return result.rows[0] || null;
  }

  async updateLastLogin(userId) {
    await this.pool.query(
      `
        UPDATE pandora.users
        SET
          last_login_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $1
      `,
      [userId]
    );
  }

  /**
   * Update group assignments.
   *
   * Admin:
   * - Can update groups for Owner and Operator.
   *
   * Owner:
   * - Can update groups for their own Operators only.
   *
   * Rules:
   * - Operator groups must belong to their Owner.
   * - Owner groups cannot be removed while still assigned
   *   to one of their Operators.
   */
  async updateGroups(userId, groupIds, actor) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const targetResult = await client.query(
        `
          SELECT user_id, role, owner_id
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

      if (!actor || !['admin', 'owner'].includes(actor.role)) {
        throw new ClientError('Access denied', 403);
      }

      const uniqueGroupIds = [...new Set(groupIds || [])];

      if (uniqueGroupIds.length === 0) {
        throw new ClientError(
          'At least one kiosk group is required',
          400
        );
      }

      // Owner hanya boleh mengelola Operator miliknya sendiri.
      if (target.role === 'operator') {
        if (
          actor.role === 'owner' &&
          target.owner_id !== actor.userId
        ) {
          throw new ClientError('User not found', 404);
        }

        if (!target.owner_id) {
          throw new InvariantError(
            'Operator must have an owner'
          );
        }

        /*
         * Lock Owner dengan FOR SHARE.
         * Ini mencegah perubahan group Owner secara bersamaan
         * ketika assignment group Operator sedang diperbarui.
         */
        const ownerResult = await client.query(
          `
            SELECT user_id
            FROM pandora.users
            WHERE user_id = $1
              AND role = 'owner'
              AND is_active = TRUE
            FOR SHARE
          `,
          [target.owner_id]
        );

        if (!ownerResult.rows[0]) {
          throw new ClientError(
            'Operator owner not found or inactive',
            400
          );
        }
      } else if (target.role === 'owner') {
        // Hanya Admin yang boleh mengubah group Owner.
        if (actor.role !== 'admin') {
          throw new ClientError('Access denied', 403);
        }
      } else {
        throw new ClientError(
          'Groups can only be updated for owners or operators',
          400
        );
      }

      // Pastikan seluruh group aktif.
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

      if (target.role === 'operator') {
        // Group Operator harus berasal dari Owner-nya.
        const ownerGroups = await client.query(
          `
            SELECT group_id
            FROM pandora.user_kiosk_group
            WHERE user_id = $1
              AND group_id = ANY($2::uuid[])
          `,
          [target.owner_id, uniqueGroupIds]
        );

        if (ownerGroups.rows.length !== uniqueGroupIds.length) {
          throw new ClientError(
            'All operator groups must belong to the operator owner',
            403
          );
        }
      }

      if (target.role === 'owner') {
        /*
         * Cegah penghapusan group Owner yang masih digunakan
         * oleh salah satu Operator miliknya.
         */
        const assignedOperatorGroup = await client.query(
          `
            SELECT opg.group_id
            FROM pandora.users op
            INNER JOIN pandora.user_kiosk_group opg
              ON opg.user_id = op.user_id
            WHERE op.role = 'operator'
              AND op.owner_id = $1
              AND NOT (opg.group_id = ANY($2::uuid[]))
            LIMIT 1
          `,
          [userId, uniqueGroupIds]
        );

        if (assignedOperatorGroup.rows[0]) {
          throw new ClientError(
            'Cannot remove a group that is still assigned to an operator. Update the operator groups first.',
            409
          );
        }
      }

      // Hapus assignment sebelumnya.
      await client.query(
        `
          DELETE FROM pandora.user_kiosk_group
          WHERE user_id = $1
        `,
        [userId]
      );

      // Simpan assignment baru.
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
            COALESCE(
              ARRAY_AGG(ukg.group_id)
                FILTER (WHERE ukg.group_id IS NOT NULL),
              ARRAY[]::uuid[]
            ) AS group_ids
          FROM pandora.users u
          LEFT JOIN pandora.user_kiosk_group ukg
            ON ukg.user_id = u.user_id
          WHERE u.user_id = $1
          GROUP BY u.user_id
        `,
        [userId]
      );

      await client.query('COMMIT');

      const row = updatedResult.rows[0];

      return {
        ...mapDBtoModel(row).toJSON(),
        groupIds: row.group_ids || [],
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Transfer Operator to another Owner.
   *
   * Hanya Admin yang boleh melakukan transfer.
   * Update owner_id dan group assignments bersifat atomic.
   */
  async updateOwner(userId, ownerId, groupIds, actor) {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      if (!actor || actor.role !== 'admin') {
        throw new ClientError(
          'Only admin can transfer operator ownership',
          403
        );
      }

      const targetResult = await client.query(
        `
          SELECT user_id, role, owner_id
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

      if (target.role !== 'operator') {
        throw new ClientError(
          'Only operators can be transferred',
          400
        );
      }

      if (!ownerId) {
        throw new ClientError(
          'Operator must have an owner',
          400
        );
      }

      // Validasi Owner tujuan.
      const ownerResult = await client.query(
        `
          SELECT user_id
          FROM pandora.users
          WHERE user_id = $1
            AND role = 'owner'
            AND is_active = TRUE
          FOR SHARE
        `,
        [ownerId]
      );

      if (!ownerResult.rows[0]) {
        throw new ClientError(
          'Owner not found or inactive',
          400
        );
      }

      const uniqueGroupIds = [...new Set(groupIds || [])];

      if (uniqueGroupIds.length === 0) {
        throw new ClientError(
          'At least one kiosk group is required',
          400
        );
      }

      // Validasi group aktif.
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

      // Validasi group harus dimiliki Owner tujuan.
      const ownerGroups = await client.query(
        `
          SELECT group_id
          FROM pandora.user_kiosk_group
          WHERE user_id = $1
            AND group_id = ANY($2::uuid[])
        `,
        [ownerId, uniqueGroupIds]
      );

      if (ownerGroups.rows.length !== uniqueGroupIds.length) {
        throw new ClientError(
          'All operator groups must belong to the destination owner',
          403
        );
      }

      // Pindahkan Operator ke Owner baru.
      await client.query(
        `
          UPDATE pandora.users
          SET
            owner_id = $1,
            updated_at = CURRENT_TIMESTAMP
          WHERE user_id = $2
        `,
        [ownerId, userId]
      );

      // Hapus seluruh group lama.
      await client.query(
        `
          DELETE FROM pandora.user_kiosk_group
          WHERE user_id = $1
        `,
        [userId]
      );

      // Masukkan group milik Owner baru.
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
            COALESCE(
              ARRAY_AGG(ukg.group_id)
                FILTER (WHERE ukg.group_id IS NOT NULL),
              ARRAY[]::uuid[]
            ) AS group_ids
          FROM pandora.users u
          LEFT JOIN pandora.user_kiosk_group ukg
            ON ukg.user_id = u.user_id
          WHERE u.user_id = $1
          GROUP BY u.user_id
        `,
        [userId]
      );

      await client.query('COMMIT');

      const row = updatedResult.rows[0];

      return {
        ...mapDBtoModel(row).toJSON(),
        groupIds: row.group_ids || [],
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Admin melihat semua user.
   * Owner hanya melihat Operator dengan owner_id miliknya.
   */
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
            ARRAY_AGG(DISTINCT ukg.group_id)
              FILTER (WHERE ukg.group_id IS NOT NULL),
            ARRAY[]::uuid[]
          ) AS group_ids
        FROM pandora.users u
        LEFT JOIN pandora.user_kiosk_group ukg
          ON ukg.user_id = u.user_id
        WHERE u.role = 'operator'
          AND u.owner_id = $1
        GROUP BY u.user_id
        ORDER BY u.created_at DESC
      `;

      values = [actor.userId];
    } else {
      throw new ClientError('Access denied', 403);
    }

    const result = await this.pool.query(query, values);

    return result.rows.map((row) => ({
      ...mapDBtoModel(row).toJSON(),
      groupIds: row.group_ids || [],
    }));
  }

  /**
   * Admin dapat melihat semua user.
   * Owner hanya dapat melihat Operator miliknya sendiri.
   */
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
          COALESCE(
            ARRAY_AGG(DISTINCT ukg.group_id)
              FILTER (WHERE ukg.group_id IS NOT NULL),
            ARRAY[]::uuid[]
          ) AS group_ids
        FROM pandora.users u
        LEFT JOIN pandora.user_kiosk_group ukg
          ON ukg.user_id = u.user_id
        WHERE u.user_id = $1
          AND u.role = 'operator'
          AND u.owner_id = $2
        GROUP BY u.user_id
        LIMIT 1
      `;

      values = [userId, actor.userId];
    } else {
      throw new ClientError('Access denied', 403);
    }

    const result = await this.pool.query(query, values);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    return {
      ...mapDBtoModel(row).toJSON(),
      groupIds: row.group_ids || [],
    };
  }

  /**
   * Memastikan actor memiliki hak untuk mengelola target user.
   */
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
          SELECT user_id
          FROM pandora.users
          WHERE user_id = $1
            AND role = 'operator'
            AND owner_id = $2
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
