const { Pool } = require('pg');

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000
    })
  : null;

async function query(sql, values = []) {
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  return pool.query(sql, values);
}

module.exports = { query };
