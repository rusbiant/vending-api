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
      name: 'transaction',
    },
    {
      trans_id: {
        type: 'varchar(150)',
        primaryKey: true,
        notNull: true,
      },
      kiosk_id: {
        type: 'varchar(100)',
        notNull: true,
        references: '"pandora"."kiosk"(kiosk_id)',
        onDelete: 'RESTRICT',
      },
      total_amount: {
        type: 'numeric(12,2)',
        notNull: true,
        default: 0,
      },
      payment_method: {
        type: 'varchar(50)',
        notNull: true,
        default: 'pending',
      },
      payment_status: {
        type: 'varchar(30)',
        notNull: true,
        default: 'pending',
      },
      transaction_status: {
        type: 'varchar(30)',
        notNull: true,
        default: 'pending',
      },
      created_at: {
        type: 'timestamp',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: 'timestamp',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_total_amount_check',
    'CHECK (total_amount >= 0)',
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'transaction' },
    ['kiosk_id', 'created_at'],
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({ schema: 'pandora', name: 'transaction' });
};