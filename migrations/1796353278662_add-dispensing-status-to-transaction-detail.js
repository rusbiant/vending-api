/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns(
    { schema: 'pandora', name: 'transaction_detail' },
    {
      dispensing_status: {
        type: 'varchar(30)',
        notNull: true,
        default: 'pending',
      },
      dispensed_quantity: {
        type: 'integer',
        notNull: true,
        default: 0,
      },
      dispensing_at: {
        type: 'timestamptz',
        notNull: false,
      },
      dispensing_message: {
        type: 'text',
        notNull: false,
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_dispensing_status_check',
    {
      check: `
        dispensing_status IN (
          'pending',
          'processing',
          'completed',
          'partially_completed',
          'failed'
        )
      `,
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_dispensed_quantity_check',
    {
      check: `
        dispensed_quantity >= 0
        AND dispensed_quantity <= quantity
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
    'transaction_detail_dispensed_quantity_check',
  );

  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction_detail' },
    'transaction_detail_dispensing_status_check',
  );

  pgm.dropColumns(
    { schema: 'pandora', name: 'transaction_detail' },
    [
      'dispensing_status',
      'dispensed_quantity',
      'dispensing_at',
      'dispensing_message',
    ],
  );
};