const { Pool } = require('pg');

function getDatabaseSSLOptions(environment = process.env) {
  if (environment.NODE_ENV !== 'production') return undefined;

  const ca = environment.DATABASE_CA_CERT;
  if (!ca || !ca.trim()) {
    throw new Error('DATABASE_CA_CERT is required in production.');
  }

  return {
    ca: ca.replace(/\\n/g, '\n').trim(),
    rejectUnauthorized: true
  };
}

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: getDatabaseSSLOptions(),
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000
    })
  : null;

async function query(sql, values = []) {
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  return pool.query(sql, values);
}

module.exports = { query, getDatabaseSSLOptions };
