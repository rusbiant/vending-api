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
      name: 'transaction_sequence',
    },
    {
      machine_id: {
        type: 'varchar(100)',
        notNull: true,
      },
      transaction_date: {
        type: 'date',
        notNull: true,
      },
      last_sequence: {
        type: 'integer',
        notNull: true,
        default: 0,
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
    {
      schema: 'pandora',
      name: 'transaction_sequence',
    },
    'transaction_sequence_pkey',
    'PRIMARY KEY (machine_id, transaction_date)',
  );

  pgm.addConstraint(
    {
      schema: 'pandora',
      name: 'transaction_sequence',
    },
    'transaction_sequence_last_sequence_check',
    'CHECK (last_sequence >= 0 AND last_sequence <= 999999)',
  );
};

/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const down = (pgm) => {
  pgm.dropTable({
    schema: 'pandora',
    name: 'transaction_sequence',
  });
};