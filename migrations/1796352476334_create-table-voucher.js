
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.createTable(
    { schema: 'pandora', name: 'voucher' },
    {
      voucher_id: {
        type: 'bigserial',
        primaryKey: true,
      },
      voucher_group_id: {
        type: 'bigint',
        notNull: true,
        references: '"pandora"."voucher_group"(voucher_group_id)',
        onDelete: 'RESTRICT',
      },
      voucher_code: {
        type: 'varchar(100)',
        notNull: true,
        unique: true,
      },
      amount: {
        type: 'numeric(12,2)',
        notNull: true,
      },
      status: {
        type: 'varchar(20)',
        notNull: true,
        default: 'active',
      },
      expired_at: {
        type: 'timestamptz',
        notNull: false,
        default: null,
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
    { schema: 'pandora', name: 'voucher' },
    'voucher_amount_check',
    { check: 'amount > 0' },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'voucher' },
    'voucher_status_check',
    { check: "status IN ('active', 'inactive', 'redeemed')" },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'voucher' },
    ['voucher_group_id'],
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({ schema: 'pandora', name: 'voucher' });
};
