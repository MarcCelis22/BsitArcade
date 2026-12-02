require('dotenv').config();

const cors = require('cors');
const cookieParser = require('cookie-parser');
const express = require('express');
const { query } = require('./db');
const { requireTrustedOrigin } = require('./auth');
const authRouter = require('./routes/auth').router;
const gamesRouter = require('./routes/games');

const app = express();
const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
].filter(Boolean));

app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  }
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', requireTrustedOrigin);

app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({ error: { message: 'The database is not available.' } });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/games', gamesRouter);

app.get('/api/categories', async (req, res) => {
  try {
    const result = await query('SELECT category_id, category_name FROM categories ORDER BY category_name');
    res.json(result.rows);
  } catch (error) {
    console.error('Category lookup failed:', error);
    res.status(500).json({ error: { message: 'Categories could not be loaded.' } });
  }
});

app.get('/api/developers', async (req, res) => {
  try {
    const result = await query(
      "SELECT user_id, user_name FROM users WHERE role = $1 ORDER BY user_name",
      ['Developer']
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Developer lookup failed:', error);
    res.status(500).json({ error: { message: 'Developers could not be loaded.' } });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: { message: 'The requested API route was not found.' } });
});

app.use((error, req, res, next) => {
  console.error('Unhandled API error:', error);
  res.status(500).json({ error: { message: 'The game service could not complete the request.' } });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`BSIT Arcade API listening on port ${port}`));
}

module.exports = app;
