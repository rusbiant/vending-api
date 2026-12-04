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
    pgm.createSchema('pandora', { ifNotExists: true });

  pgm.createTable(
    { schema: 'pandora', name: 'product' },
    {
      sku_id: {
        type: 'varchar(50)',
        primaryKey: true,
        notNull: true,
      },
      product_name: {
        type: 'varchar(150)',
        notNull: true,
      },
      unit: {
        type: 'varchar(30)',
        notNull: true,
      },
      brand: {
        type: 'varchar(100)',
        notNull: true,
      },
      category: {
        type: 'varchar(100)',
        notNull: true,
      },
      price: {
        type: 'numeric(15,2)',
        notNull: true,
        default: 0,
      },
      image_name: {
        type: 'varchar(255)',
        notNull: false,
      },
      created_at: {
        type: 'timestamptz',
        notNull: true,
        default: pgm.func('current_timestamp'),
      },
      updated_at: {
        type: 'timestamptz',
        notNull: true,
        default: pgm.func('current_timestamp'),
      },
    },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'product' },
    ['product_name'],
    { name: 'idx_product_product_name' },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'product' },
    ['category'],
    { name: 'idx_product_category' },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'product' },
    ['brand'],
    { name: 'idx_product_brand' },
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropTable({ schema: 'pandora', name: 'product' });
};
