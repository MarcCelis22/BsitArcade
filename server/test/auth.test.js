const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCredentials } = require('../routes/auth');
const { cookieOptions, getJwtSecret } = require('../auth');

test('validates account registration fields and password byte limits', () => {
  const valid = validateCredentials({
    name: 'Jamie Student',
    email: 'JAMIE@example.com',
    password: 'a-secure-password'
  }, true);
  assert.deepEqual(valid.fields, {});
  assert.equal(valid.email, 'jamie@example.com');

  const invalid = validateCredentials({
    name: 'J',
    email: 'not-an-email',
    password: 'é'.repeat(37)
  }, true);
  assert.ok(invalid.fields.name);
  assert.ok(invalid.fields.email);
  assert.ok(invalid.fields.password);
});

test('requires a long signing secret and uses secure production cookies', () => {
  assert.throws(() => getJwtSecret({ JWT_SECRET: 'too-short' }), /at least 32 characters/);
  assert.equal(getJwtSecret({ JWT_SECRET: 'x'.repeat(32) }), 'x'.repeat(32));
  assert.deepEqual(cookieOptions({ NODE_ENV: 'production' }), {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/api',
    maxAge: 604800000
  });
});

test('uses non-production cookie settings for local development', () => {
  assert.equal(cookieOptions({ NODE_ENV: 'development' }).secure, false);
  assert.equal(cookieOptions({ NODE_ENV: 'development' }).sameSite, 'lax');
});

test('blocks game writes without a signed-in session', async () => {
  const app = require('../index');
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const { port } = server.address();

  try {
    const sessionResponse = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
    assert.equal(sessionResponse.status, 200);
    assert.deepEqual(await sessionResponse.json(), { user: null });

    for (const [method, path] of [
      ['POST', '/api/games'],
      ['PUT', '/api/games/game001'],
      ['DELETE', '/api/games/game001']
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'DELETE' ? undefined : JSON.stringify({})
      });
      assert.equal(response.status, 401, `${method} ${path} should require authentication`);
    }

    const crossOriginResponse = await fetch(`http://127.0.0.1:${port}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: 'https://attacker.example' }
    });
    assert.equal(crossOriginResponse.status, 403);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
  }
});
