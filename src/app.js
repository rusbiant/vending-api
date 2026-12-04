
require('dotenv').config();

const app = require('./infrastucture/http/server');
const pool = require('./infrastucture/database/postgres');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3001);

const server = app.listen(PORT, HOST, () => {
  console.log(
    `SVM API running at http://${HOST}:${PORT}`
  );

  console.log(
    `Environment: ${process.env.NODE_ENV || 'development'}`
  );
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  server.close(async () => {
    try {
      await pool.end();

      console.log('PostgreSQL connection closed');

      process.exit(0);
    } catch (error) {
      console.error('Shutdown error:', error);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
