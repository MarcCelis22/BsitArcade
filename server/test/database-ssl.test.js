const test = require('node:test');
const assert = require('node:assert/strict');
const { getDatabaseSSLOptions } = require('../db');

test('does not require a CA certificate outside production', () => {
  assert.equal(getDatabaseSSLOptions({ NODE_ENV: 'development' }), undefined);
});

test('requires a CA certificate for production database connections', () => {
  assert.throws(
    () => getDatabaseSSLOptions({ NODE_ENV: 'production' }),
    /DATABASE_CA_CERT is required in production/
  );
});

test('uses the production CA certificate while verifying the server certificate', () => {
  const ca = '-----BEGIN CERTIFICATE-----\\nexample\\n-----END CERTIFICATE-----';

  assert.deepEqual(
    getDatabaseSSLOptions({ NODE_ENV: 'production', DATABASE_CA_CERT: ca }),
    {
      ca: '-----BEGIN CERTIFICATE-----\nexample\n-----END CERTIFICATE-----',
      rejectUnauthorized: true
    }
  );
});
