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

async function transaction(callback) {
  if (!pool) throw new Error('DATABASE_URL is not configured.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('Database transaction rollback failed:', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { query, transaction, getDatabaseSSLOptions };
