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
    pgm.alterColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    'sku_id',
    {
      notNull: false,
    }
  );

  pgm.alterColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    'product_name',
    {
      notNull: false,
    }
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.sql(`
    UPDATE pandora.transaction_detail
    SET
      sku_id = COALESCE(sku_id, 'UNKNOWN'),
      product_name = COALESCE(product_name, 'Unknown Product')
    WHERE sku_id IS NULL OR product_name IS NULL;
  `);

  pgm.alterColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    'sku_id',
    {
      notNull: true,
    }
  );

  pgm.alterColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    'product_name',
    {
      notNull: true,
    }
  );
};
