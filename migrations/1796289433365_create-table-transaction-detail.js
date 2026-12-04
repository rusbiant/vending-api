
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.createTable(
    {
      schema: 'pandora',
      name: 'transaction_detail',
    },
    {
      transaction_detail_id: {
        type: 'bigserial',
        primaryKey: true,
        notNull: true,
      },
      trans_id: {
        type: 'varchar(150)',
        notNull: true,
        references: '"pandora"."transaction"(trans_id)',
        onDelete: 'CASCADE',
      },
      column_number: {
        type: 'integer',
        notNull: true,
      },
      sku_id: {
        type: 'varchar(100)',
        notNull: true,
      },
      product_name: {
        type: 'varchar(255)',
        notNull: true,
      },
      price: {
        type: 'numeric(12,2)',
        notNull: true,
      },
      quantity: {
        type: 'integer',
        notNull: true,
      },
      subtotal: {
        type: 'numeric(12,2)',
        notNull: true,
      },
      created_at: {
        type: 'timestamp',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
  );

  // Column number must be positive
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_column_number_check',
    {
      check: 'column_number >= 1',
    },
  );

  // Price cannot be negative
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_price_check',
    {
      check: 'price >= 0',
    },
  );

  // Quantity must be greater than zero
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_quantity_check',
    {
      check: 'quantity > 0',
    },
  );

  // Subtotal must equal price multiplied by quantity
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_subtotal_check',
    {
      check: 'subtotal = price * quantity',
    },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'transaction_detail' },
    ['trans_id'],
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'transaction_detail' },
    ['sku_id'],
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'transaction_detail',
  });
};
