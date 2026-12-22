const User = require('../../../domain/user/entity/user');

function mapDBtoModel(row) {
  if (!row) return null;

  return new User({
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    ownerId: row.owner_id || null,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    groupIds: row.group_ids || [],
  });
}

module.exports = mapDBtoModel;