/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.addColumn(
    { schema: 'pandora', name: 'users' },
    {
      owner_id: {
        type: 'UUID',
        notNull: false,
        references: {
          schema: 'pandora',
          name: 'users',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },
    }
    );

  // Operator wajib memiliki Owner.
  // Admin dan Owner tidak boleh memiliki owner_id.
  pgm.addConstraint(
    { schema: 'pandora', name: 'users' },
    'users_owner_role_check',
    {
      check: `
        (
          role = 'operator'
          AND owner_id IS NOT NULL
          AND owner_id <> user_id
        )
        OR
        (
          role IN ('admin', 'owner')
          AND owner_id IS NULL
        )
      `,
    }
  );

  pgm.createIndex(
    { schema: 'pandora', name: 'users' },
    'owner_id',
    {
      name: 'users_owner_id_idx',
      where: 'owner_id IS NOT NULL',
    }
  );
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropConstraint(
    { schema: 'pandora', name: 'users' },
    'users_owner_role_check'
  );

  pgm.dropIndex(
    { schema: 'pandora', name: 'users' },
    'users_owner_id_idx'
  );

  pgm.dropColumn(
    { schema: 'pandora', name: 'users' },
    'owner_id'
  );
};
