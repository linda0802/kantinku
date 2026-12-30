'use strict';

const dotenv = require('dotenv');

dotenv.config();

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: toInt(process.env.PORT, 3000),
  tz: process.env.TZ || 'Asia/Jakarta',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'kantinku_db',
    connectionLimit: toInt(process.env.DB_CONNECTION_LIMIT, 10),
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_secret_kantinku_sdn_kebon_pedes_1_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
  },
};

function validateEnv() {
  if (env.isProduction) {
    const missing = [];
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
      missing.push('JWT_SECRET (min 16 chars)');
    }
    if (!process.env.DB_HOST) missing.push('DB_HOST');
    if (!process.env.DB_USER) missing.push('DB_USER');
    if (!process.env.DB_NAME) missing.push('DB_NAME');
    if (missing.length > 0) {
      throw new Error(`Konfigurasi .env produksi belum lengkap: ${missing.join(', ')}`);
    }
  }
}

module.exports = { env, validateEnv };
