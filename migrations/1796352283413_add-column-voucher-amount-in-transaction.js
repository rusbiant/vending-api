
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumn(
    { schema: 'pandora', name: 'transaction' },
    {
      voucher_amount: {
        type: 'numeric(12,2)',
        notNull: true,
        default: 0,
      },
      remaining_amount: {
        type: 'numeric(12,2)',
        notNull: true,
        default: 0,
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_voucher_amount_check',
    { check: 'voucher_amount >= 0' },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_remaining_amount_check',
    { check: 'remaining_amount >= 0' },
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_voucher_amount_check',
  );

  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_remaining_amount_check',
  );

  pgm.dropColumns(
    { schema: 'pandora', name: 'transaction' },
    ['voucher_amount', 'remaining_amount'],
  );
};
