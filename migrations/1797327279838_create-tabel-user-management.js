/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
     pgm.createTable(
    {
      schema: 'pandora',
      name: 'users',
    },
    {
      user_id: {
        type: 'UUID',
        primaryKey: true,
        notNull: true,
        default: pgm.func('gen_random_uuid()'),
      },

      full_name: {
        type: 'VARCHAR(150)',
        notNull: true,
      },

      email: {
        type: 'VARCHAR(255)',
        notNull: true,
      },

      password_hash: {
        type: 'VARCHAR(255)',
        notNull: true,
      },

      role: {
        type: 'VARCHAR(50)',
        notNull: true,
        default: 'operator',
      },

      is_active: {
        type: 'BOOLEAN',
        notNull: true,
        default: true,
      },

      last_login_at: {
        type: 'TIMESTAMP',
        notNull: false,
      },

      created_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },

      updated_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    }
  );

  // Email unique tanpa membedakan huruf besar/kecil.
  pgm.createIndex(
    { schema: 'pandora', name: 'users' },
    'LOWER(email)',
    {
      name: 'users_email_unique_idx',
      unique: true,
    }
  );

  // =========================================================
  // 2. KIOSK GROUP
  // =========================================================
  pgm.createTable(
    {
      schema: 'pandora',
      name: 'kiosk_group',
    },
    {
      group_id: {
        type: 'UUID',
        primaryKey: true,
        notNull: true,
        default: pgm.func('gen_random_uuid()'),
      },

      group_name: {
        type: 'VARCHAR(150)',
        notNull: true,
      },

      description: {
        type: 'TEXT',
        notNull: false,
      },

      is_active: {
        type: 'BOOLEAN',
        notNull: true,
        default: true,
      },

      created_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },

      updated_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    }
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'kiosk_group' },
    'group_name',
    {
      name: 'kiosk_group_name_unique_idx',
      unique: true,
    }
  );

  // =========================================================
  // 3. USER KIOSK GROUP
  // Many-to-Many: User <-> Kiosk Group
  // =========================================================
  pgm.createTable(
    {
      schema: 'pandora',
      name: 'user_kiosk_group',
    },
    {
      user_id: {
        type: 'UUID',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'users',
        },
        onDelete: 'CASCADE',
      },

      group_id: {
        type: 'UUID',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'kiosk_group',
        },
        onDelete: 'CASCADE',
      },

      created_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
    {
      constraints: {
        primaryKey: ['user_id', 'group_id'],
      },
    }
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'user_kiosk_group' },
    'group_id',
    {
      name: 'user_kiosk_group_group_id_idx',
    }
  );

  // =========================================================
  // 4. KIOSK GROUP KIOSK
  // Many-to-Many: Kiosk Group <-> Kiosk
  // =========================================================
  pgm.createTable(
    {
      schema: 'pandora',
      name: 'kiosk_group_kiosk',
    },
    {
      group_id: {
        type: 'UUID',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'kiosk_group',
        },
        onDelete: 'CASCADE',
      },

      kiosk_id: {
        type: 'VARCHAR(50)',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'kiosk',
        },
        onDelete: 'CASCADE',
      },

      created_at: {
        type: 'TIMESTAMP',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
    {
      constraints: {
        primaryKey: ['group_id', 'kiosk_id'],
      },
    }
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'kiosk_group_kiosk' },
    'kiosk_id',
    {
      name: 'kiosk_group_kiosk_kiosk_id_idx',
    }
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    // Drop berdasarkan urutan dependency.
  pgm.dropTable({
    schema: 'pandora',
    name: 'kiosk_group_kiosk',
  });

  pgm.dropTable({
    schema: 'pandora',
    name: 'user_kiosk_group',
  });

  pgm.dropTable({
    schema: 'pandora',
    name: 'kiosk_group',
  });

  pgm.dropTable({
    schema: 'pandora',
    name: 'users',
  });
};
