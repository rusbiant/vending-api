const pool = require('../../database/postgres');
const UserRepository = require('../../../domain/user/user-repository');
const mapDBtoModel = require('../../util/user');

class UserRepositoryPostgres extends UserRepository {
  constructor(database = pool) {
    super();
    this.pool = database;
  }

  async create(data) {
    const query = `
      INSERT INTO pandora.users (
        full_name,
        email,
        password_hash,
        role,
        is_active,
        created_at,
        updated_at
      )
      VALUES ($1, LOWER($2), $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      data.fullName,
      data.email,
      data.passwordHash,
      data.role,
      data.isActive ?? true,
      new Date(),
      new Date(),
    ];

    const result = await this.pool.query(query, values);

    return mapDBtoModel(result.rows[0]);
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
}

module.exports = UserRepositoryPostgres;