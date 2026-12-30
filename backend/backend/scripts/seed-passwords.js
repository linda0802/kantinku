'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const PJ_PASSWORD = process.env.DEMO_PJ_PASSWORD || 'pj123456';
const PIKET_PASSWORD = process.env.DEMO_PIKET_PASSWORD || 'piket123456';

const DEMO_ACCOUNTS = [
  { username: 'siti.pj', password: PJ_PASSWORD },
  { username: 'budi.piket', password: PIKET_PASSWORD },
  { username: 'aminah.piket', password: PIKET_PASSWORD },
];

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'kantinku_db',
  });

  try {
    const saltRounds = 10;
    for (const account of DEMO_ACCOUNTS) {
      const hash = await bcrypt.hash(account.password, saltRounds);
      const [result] = await connection.execute(
        'UPDATE users SET password_hash = ? WHERE username = ?',
        [hash, account.username]
      );
      if (result.affectedRows > 0) {
        console.log(`[OK] Password bcrypt diperbarui untuk: ${account.username}`);
      } else {
        console.warn(`[WARN] Akun tidak ditemukan di DB: ${account.username}`);
      }
    }
    console.log('Selesai mengisi hash bcrypt untuk akun demo.');
  } finally {
    await connection.end();
  }
}

run().catch((err) => {
  console.error('[ERROR] Gagal seed password:', err.message);
  process.exit(1);
});
