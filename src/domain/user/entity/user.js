const VALID_ROLES = ['admin', 'owner', 'operator'];

class User {
  constructor({
    userId = null,
    fullName,
    email,
    passwordHash = null,
    role = 'operator',
    isActive = true,
    lastLoginAt = null,
    createdAt = null,
    updatedAt = null,
    groupIds = [],
    ownerId = null,
  }) {
    if (!fullName || !String(fullName).trim()) {
      throw new Error('USER.FULL_NAME_REQUIRED');
    }

    if (!email || !String(email).trim()) {
      throw new Error('USER.EMAIL_REQUIRED');
    }

    if (!VALID_ROLES.includes(role)) {
      throw new Error('USER.INVALID_ROLE');
    }

    this.userId = userId;
    this.fullName = String(fullName).trim();
    this.email = String(email).trim().toLowerCase();
    this.passwordHash = passwordHash;
    this.role = role;
    this.isActive = isActive;
    this.lastLoginAt = lastLoginAt;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.groupIds = [...new Set(groupIds)];
    this.ownerId = ownerId;
  }

  isAdmin() {
    return this.role === 'admin';
  }

  isOwner() {
    return this.role === 'owner';
  }

  isOperator() {
    return this.role === 'operator';
  }

  canManageUsers() {
    return this.isAdmin() || this.isOwner();
  }

  canCreateRole(role) {
    if (this.isAdmin()) {
      return ['owner', 'operator'].includes(role);
    }

    if (this.isOwner()) {
      return role === 'operator';
    }

    return false;
  }

  isActiveUser() {
    return this.isActive === true;
  }

  toJSON() {
    return {
      userId: this.userId,
      fullName: this.fullName,
      email: this.email,
      role: this.role,
      isActive: this.isActive,
      lastLoginAt: this.lastLoginAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      groupIds: this.groupIds,
      ownerId: this.ownerId,
    };
  }
}

module.exports = User;