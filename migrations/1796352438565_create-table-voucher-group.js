
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  // Voucher group
  pgm.createTable(
    { schema: 'pandora', name: 'voucher_group' },
    {
      voucher_group_id: {
        type: 'bigserial',
        primaryKey: true,
      },
      group_name: {
        type: 'varchar(150)',
        notNull: true,
      },
      description: {
        type: 'text',
        notNull: false,
      },
      status: {
        type: 'varchar(20)',
        notNull: true,
        default: 'active',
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
    { schema: 'pandora', name: 'voucher_group' },
    'voucher_group_status_check',
    { check: "status IN ('active', 'inactive')" },
  );

  // Kiosk registration to voucher group
  pgm.createTable(
    { schema: 'pandora', name: 'kiosk_voucher_group' },
    {
      kiosk_id: {
        type: 'varchar(100)',
        notNull: true,
        references: '"pandora"."kiosk"(kiosk_id)',
        onDelete: 'CASCADE',
      },
      voucher_group_id: {
        type: 'bigint',
        notNull: true,
        references: '"pandora"."voucher_group"(voucher_group_id)',
        onDelete: 'CASCADE',
      },
      created_at: {
        type: 'timestamp',
        notNull: true,
        default: pgm.func('CURRENT_TIMESTAMP'),
      },
    },
  );

  pgm.addConstraint(
    { schema: 'pandora', name: 'kiosk_voucher_group' },
    'kiosk_voucher_group_pkey',
    'PRIMARY KEY (kiosk_id, voucher_group_id)',
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'kiosk_voucher_group' },
    ['voucher_group_id'],
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'kiosk_voucher_group',
  });

  pgm.dropTable({
    schema: 'pandora',
    name: 'voucher_group',
  });
};
