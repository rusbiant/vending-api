
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  // Pastikan data lama tidak memiliki metode pembayaran
  // selain nilai yang didukung.
  pgm.sql(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1
        FROM pandora.transaction
        WHERE payment_method NOT IN ('midtrans', 'voucher')
           OR payment_method IS NULL
      ) THEN
        RAISE EXCEPTION
          'Migration aborted: unsupported payment_method values exist';
      END IF;
    END
    $$;
  `);

  pgm.alterColumn(
    { schema: 'pandora', name: 'transaction' },
    'payment_method',
    {
      default: null,
    }
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_payment_method_check',
    {
      check: "payment_method IN ('midtrans', 'voucher')",
    }
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_payment_method_check'
  );

  pgm.alterColumn(
    { schema: 'pandora', name: 'transaction' },
    'payment_method',
    {
      default: 'pending',
    }
  );
};
