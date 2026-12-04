/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    {
      failed_quantity: {
        type: 'integer',
        notNull: true,
        default: 0,
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_failed_quantity_check',
    {
      check: `
        failed_quantity >= 0
        AND dispensed_quantity + failed_quantity <= quantity
      `,
    },
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_failed_quantity_check',
  );

  pgm.dropColumn(
    { schema: 'pandora', name: 'transaction_detail' },
    'failed_quantity',
  );
};