/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
exports.shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.createSchema('pandora', {
    ifNotExists: true,
  });

  pgm.createTable(
    {
      schema: 'pandora',
      name: 'kiosk',
    },
    {
      kiosk_id: {
        type: 'VARCHAR(50)',
        primaryKey: true,
        notNull: true,
      },

      kiosk_name: {
        type: 'VARCHAR(50)',
        notNull: true,
      },

      location: {
        type: 'VARCHAR(50)',
        notNull: true,
      },

      partner_id: {
        type: 'VARCHAR(11)',
        notNull: false,
      },

      machine_id: {
        type: 'VARCHAR(50)',
        notNull: true,
        unique: true,
      },

      payment_method: {
        type: 'JSONB',
        notNull: true,
        default: pgm.func(`'{"midtrans":true}'::jsonb`),
      },

      design_planogram: {
        type: 'TEXT',
        notNull: false,
      },

      kiosk_status: {
        type: 'INTEGER',
        notNull: true,
        default: 1,
      },

      last_transaction: {
        type: 'TIMESTAMP',
        notNull: false,
      },

      last_activity: {
        type: 'TIMESTAMP',
        notNull: false,
      },

      midtrans_id: {
        type: 'INTEGER',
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
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.down = (pgm) => {
  pgm.dropTable(
    {
      schema: 'pandora',
      name: 'kiosk',
    }
  );
};
