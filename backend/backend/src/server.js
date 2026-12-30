'use strict';

const { env, validateEnv } = require('./config/env');
const { closePool } = require('./config/db');
const app = require('./app');

validateEnv();
process.env.TZ = env.tz;

const server = app.listen(env.port, () => {
  console.log(
    `[KANTINKU API] Berjalan di http://localhost:${env.port}/api/v1 (${env.nodeEnv}, TZ=${env.tz})`
  );
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[KANTINKU API] Menerima ${signal}, menutup server...`);

  server.close(async () => {
    try {
      await closePool();
      console.log('[KANTINKU API] Pool database ditutup dengan aman.');
      process.exit(0);
    } catch (err) {
      console.error('[KANTINKU API] Gagal menutup pool database:', err.message);
      process.exit(1);
    }
  });

  setTimeout(() => {
    console.error('[KANTINKU API] Paksa keluar setelah timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err);
  shutdown('uncaughtException');
});
