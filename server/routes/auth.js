const bcrypt = require('bcryptjs');
const express = require('express');
const { randomUUID } = require('node:crypto');
const { query, transaction } = require('../db');
const {
  clearSessionCookie,
  getJwtSecret,
  optionalAuth,
  requireTrustedOrigin,
  setSessionCookie
} = require('../auth');

const router = express.Router();
const BCRYPT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

function validateCredentials(body, registering) {
  const fields = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    fields.email = 'Enter a valid email address.';
  }
  if (Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    fields.password = 'Use a password of 8 to 72 bytes.';
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (registering && (name.length < 2 || name.length > 100)) {
    fields.name = 'Enter a name between 2 and 100 characters.';
  }

  return { email, password, name, fields };
}

function sendAuthError(error, res) {
  if (error.code === '23505') {
    return res.status(409).json({ error: { message: 'An account with that email already exists.' } });
  }
  console.error('Authentication request failed:', error);
  return res.status(500).json({ error: { message: 'Authentication could not be completed.' } });
}

router.post('/register', requireTrustedOrigin, async (req, res) => {
  const input = validateCredentials(req.body || {}, true);
  if (Object.keys(input.fields).length) {
    return res.status(400).json({ error: { message: 'Please correct the highlighted fields.', fields: input.fields } });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error('Authentication configuration error:', error);
    return res.status(503).json({ error: { message: 'Sign-in is temporarily unavailable.' } });
  }

  try {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await transaction(async client => {
      const userResult = await client.query(
        `INSERT INTO users (user_id, user_name, email, role)
         VALUES ($1, $2, $3, $4)
         RETURNING user_id, user_name, email, role`,
        [randomUUID(), input.name, input.email, 'Student']
      );
      await client.query(
        'INSERT INTO user_credentials (user_id, password_hash) VALUES ($1, $2)',
        [userResult.rows[0].user_id, passwordHash]
      );
      return userResult.rows[0];
    });

    setSessionCookie(res, user, secret);
    return res.status(201).json({ user });
  } catch (error) {
    return sendAuthError(error, res);
  }
});

router.post('/login', requireTrustedOrigin, async (req, res) => {
  const input = validateCredentials(req.body || {}, false);
  if (input.fields.email || input.fields.password) {
    return res.status(400).json({ error: { message: 'Enter a valid email and password.' } });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error('Authentication configuration error:', error);
    return res.status(503).json({ error: { message: 'Sign-in is temporarily unavailable.' } });
  }

  try {
    const result = await query(
      `SELECT u.user_id, u.user_name, u.email, u.role, c.password_hash
       FROM users u
       JOIN user_credentials c ON c.user_id = u.user_id
       WHERE lower(u.email) = $1`,
      [input.email]
    );
    const user = result.rows[0];
    const passwordMatches = user
      ? await bcrypt.compare(input.password, user.password_hash)
      : await bcrypt.hash(input.password, BCRYPT_ROUNDS).then(() => false);

    if (!passwordMatches) {
      return res.status(401).json({ error: { message: 'Email or password is incorrect.' } });
    }

    setSessionCookie(res, user, secret);
    return res.json({
      user: {
        user_id: user.user_id,
        user_name: user.user_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return sendAuthError(error, res);
  }
});

router.get('/me', optionalAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/logout', requireTrustedOrigin, (req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});

module.exports = { router, validateCredentials };
