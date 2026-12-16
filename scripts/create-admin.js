require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('../src/infrastucture/database/postgres');

async function main() {
  const fullName = process.env.INITIAL_ADMIN_NAME;
  const email = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!fullName || !email || !password) {
    throw new Error(
      'INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD are required'
    );
  }

  if (password.length < 8) {
    throw new Error('Admin password must be at least 8 characters');
  }

  const existing = await pool.query(
    `SELECT user_id FROM pandora.users WHERE LOWER(email) = LOWER($1)`,
    [email]
  );

  if (existing.rows.length) {
    console.log('Admin email already exists. No user created.');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool.query(
    `
      INSERT INTO pandora.users (
        full_name,
        email,
        password_hash,
        role,
        is_active
      )
      VALUES ($1, LOWER($2), $3, 'admin', TRUE)
    `,
    [fullName, email, passwordHash]
  );

  console.log('Initial admin created successfully.');
}

main()
  .catch((error) => {
    console.error('Failed to create initial admin:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });