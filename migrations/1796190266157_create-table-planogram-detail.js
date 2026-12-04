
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
      name: 'planogram_detail',
    },
    {
      planogram_detail_id: {
        type: 'BIGSERIAL',
        primaryKey: true,
      },

      planogram_id: {
        type: 'BIGINT',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'planogram',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },

      column_number: {
        type: 'INTEGER',
        notNull: true,
      },

      sku_id: {
        type: 'VARCHAR(50)',
        notNull: true,
        references: {
          schema: 'pandora',
          name: 'product',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },

      price: {
        type: 'NUMERIC(15,2)',
        notNull: true,
        default: 0,
      },

      capacity: {
        type: 'INTEGER',
        notNull: true,
        default: 0,
      },

      inventory: {
        type: 'INTEGER',
        notNull: true,
        default: 0,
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
      name: 'planogram_detail',
    },
    'planogram_detail_column_unique',
    {
      unique: ['planogram_id', 'column_number'],
    },
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'planogram_detail_column_check',
    {
      check: 'column_number > 0',
    },
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'planogram_detail_capacity_check',
    {
      check: 'capacity >= 0',
    },
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'planogram_detail_inventory_check',
    {
      check: 'inventory >= 0 AND inventory <= capacity',
    },
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'planogram_detail_price_check',
    {
      check: 'price >= 0',
    },
  );

  pgm.createIndex(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'planogram_id',
  );

  pgm.createIndex(
    {
      schema: 'pandora',
      name: 'planogram_detail',
    },
    'sku_id',
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'planogram_detail',
  });
};
