
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.createTable(
    { schema: 'pandora', name: 'voucher_redemption' },
    {
      redemption_id: {
        type: 'bigserial',
        primaryKey: true,
      },
      voucher_id: {
        type: 'bigint',
        notNull: true,
        unique: true,
        references: '"pandora"."voucher"(voucher_id)',
        onDelete: 'RESTRICT',
      },
      voucher_group_id: {
        type: 'bigint',
        notNull: true,
        references: '"pandora"."voucher_group"(voucher_group_id)',
        onDelete: 'RESTRICT',
      },
      kiosk_id: {
        type: 'varchar(100)',
        notNull: true,
        references: '"pandora"."kiosk"(kiosk_id)',
        onDelete: 'RESTRICT',
      },
      trans_id: {
        type: 'varchar(150)',
        notNull: true,
        references: '"pandora"."transaction"(trans_id)',
        onDelete: 'RESTRICT',
      },
      voucher_code: {
        type: 'varchar(100)',
        notNull: true,
      },
      voucher_amount: {
        type: 'numeric(12,2)',
        notNull: true,
      },
      applied_amount: {
        type: 'numeric(12,2)',
        notNull: true,
      },
      forfeited_amount: {
        type: 'numeric(12,2)',
        notNull: true,
        default: 0,
      },
      redeemed_at: {
        type: 'timestamptz',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'voucher_redemption' },
    'voucher_redemption_amount_check',
    {
      check: `
        voucher_amount > 0
        AND applied_amount >= 0
        AND forfeited_amount >= 0
        AND applied_amount + forfeited_amount = voucher_amount
      `,
    },
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'voucher_redemption' },
    ['trans_id'],
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'voucher_redemption' },
    ['kiosk_id', 'redeemed_at'],
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'voucher_redemption',
  });
};
