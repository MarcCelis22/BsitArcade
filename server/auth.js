const jwt = require('jsonwebtoken');

const SESSION_COOKIE = 'bsit_arcade_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

function getJwtSecret(environment = process.env) {
  const secret = environment.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }
  return secret;
}

function cookieOptions(environment = process.env) {
  const production = environment.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? 'none' : 'lax',
    path: '/api',
    maxAge: SESSION_DURATION_SECONDS * 1000
  };
}

function setSessionCookie(res, user, secret = getJwtSecret()) {
  const token = jwt.sign(
    { email: user.email, name: user.user_name, role: user.role },
    secret,
    { subject: user.user_id, expiresIn: SESSION_DURATION_SECONDS }
  );
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}

function clearSessionCookie(res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(SESSION_COOKIE, options);
}

function readSession(req) {
  const token = req.cookies && req.cookies[SESSION_COOKIE];
  if (!token) return null;
  const payload = jwt.verify(token, getJwtSecret());
  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
  return {
    user_id: payload.sub,
    email: payload.email,
    user_name: typeof payload.name === 'string' ? payload.name : '',
    role: typeof payload.role === 'string' ? payload.role : 'Student'
  };
}

function requireAuth(req, res, next) {
  try {
    req.user = readSession(req);
    if (!req.user) {
      return res.status(401).json({ error: { message: 'Sign in to make changes.' } });
    }
    return next();
  } catch (error) {
    if (error.message.includes('JWT_SECRET')) {
      console.error('Authentication configuration error:', error);
      return res.status(503).json({ error: { message: 'Sign-in is temporarily unavailable.' } });
    }
    clearSessionCookie(res);
    return res.status(401).json({ error: { message: 'Your session has expired. Please sign in again.' } });
  }
}

function optionalAuth(req, res, next) {
  try {
    req.user = readSession(req);
  } catch (error) {
    if (error.message.includes('JWT_SECRET')) {
      console.error('Authentication configuration error:', error);
      return res.status(503).json({ error: { message: 'Sign-in is temporarily unavailable.' } });
    }
    clearSessionCookie(res);
    req.user = null;
  }
  return next();
}

function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin');
  if (!origin) return next();

  const allowedOrigins = new Set([
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ].filter(Boolean));

  if (!allowedOrigins.has(origin)) {
    return res.status(403).json({ error: { message: 'This request origin is not allowed.' } });
  }
  return next();
}

module.exports = {
  SESSION_COOKIE,
  clearSessionCookie,
  cookieOptions,
  getJwtSecret,
  optionalAuth,
  requireAuth,
  requireTrustedOrigin,
  setSessionCookie
};
