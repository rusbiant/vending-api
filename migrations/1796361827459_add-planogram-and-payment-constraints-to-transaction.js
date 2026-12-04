
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  // Simpan versi planogram yang digunakan ketika transaksi dibuat.
  // Nullable untuk mempertahankan transaksi historis.
  pgm.addColumn(
    { schema: 'pandora', name: 'transaction' },
    {
      planogram_id: {
        type: 'bigint',
        notNull: false,
        references: {
          schema: 'pandora',
          name: 'planogram',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },
    },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'transaction' },
    ['planogram_id'],
    { name: 'idx_transaction_planogram_id' },
  );

  // Pastikan voucher yang sudah tercatat tidak melebihi total transaksi.
  pgm.sql(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1
        FROM pandora.transaction
        WHERE voucher_amount > total_amount
      ) THEN
        RAISE EXCEPTION
          'Migration aborted: voucher_amount exceeds total_amount';
      END IF;
    END
    $$;
  `);

  // Hitung ulang sisa pembayaran untuk transaksi lama.
  pgm.sql(`
    UPDATE pandora.transaction
    SET remaining_amount = total_amount - voucher_amount;
  `);

  // Nilai voucher tidak boleh melebihi total transaksi.
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_voucher_amount_limit_check',
    {
      check: `
        voucher_amount >= 0
        AND voucher_amount <= total_amount
      `,
    },
  );

  // Sisa pembayaran tidak boleh melebihi total transaksi.
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_remaining_amount_limit_check',
    {
      check: `
        remaining_amount >= 0
        AND remaining_amount <= total_amount
      `,
    },
  );

  // Nilai voucher yang diterapkan + sisa pembayaran harus sama
  // dengan total transaksi.
  pgm.addConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_payment_amount_consistency_check',
    {
      check: `
        voucher_amount + remaining_amount = total_amount
      `,
    },
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_payment_amount_consistency_check',
  );

  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_remaining_amount_limit_check',
  );

  pgm.dropConstraint(
    { schema: 'pandora', name: 'transaction' },
    'transaction_voucher_amount_limit_check',
  );

  pgm.dropIndex(
    { schema: 'pandora', name: 'transaction' },
    'idx_transaction_planogram_id',
  );

  pgm.dropColumn(
    { schema: 'pandora', name: 'transaction' },
    'planogram_id',
  );
};
