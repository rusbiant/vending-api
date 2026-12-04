/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
exports.shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.createTable(
    {
      schema: 'pandora',
      name: 'planogram',
    },
    {
      planogram_id: {
        type: 'BIGSERIAL',
        primaryKey: true,
      },

      kiosk_id: {
        type: 'VARCHAR(50)',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'kiosk',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },

      planogram_name: {
        type: 'VARCHAR(150)',
        notNull: true,
      },

      status: {
        type: 'VARCHAR(20)',
        notNull: true,
        default: 'active',
      },

      created_at: {
        type: 'TIMESTAMPTZ',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },

      updated_at: {
        type: 'TIMESTAMPTZ',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'planogram',
    },
    'planogram_status_check',
    {
      check: "status IN ('active', 'inactive')",
    },
  );

  pgm.createIndex(
    {
      schema: 'pandora',
      name: 'planogram',
    },
    'kiosk_id',
  );

  // Satu kiosk hanya boleh mempunyai satu planogram aktif.
  pgm.createIndex(
    {
      schema: 'pandora',
      name: 'planogram',
    },
    'kiosk_id',
    {
      name: 'planogram_one_active_per_kiosk',
      unique: true,
      where: "status = 'active'",
    },
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'planogram',
  });
};
