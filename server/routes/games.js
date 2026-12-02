const express = require('express');
const { query } = require('../db');
const { parseGameId, validateGameInput } = require('../validation');
const { requireAuth } = require('../auth');

const router = express.Router();

const GAME_SELECT = `
  SELECT g.game_id AS id, g.game_id, g.title, g.description, g.platform, g.release_status,
         g.developer_id, u.user_name AS developer_name,
         g.category_id, c.category_name, g.created_at
  FROM games g
  JOIN users u ON u.user_id = g.developer_id
  JOIN categories c ON c.category_id = g.category_id
`;

function sendDatabaseError(error, res) {
  if (error.code === '23503') {
    return res.status(400).json({
      error: {
        message: 'Choose a developer and category that exist.',
        fields: { developer_id: 'Choose a valid developer.', category_id: 'Choose a valid category.' }
      }
    });
  }
  if (error.code === '23505') {
    return res.status(400).json({ error: { message: 'A game with those details already exists.' } });
  }
  console.error('Games API database error:', error);
  return res.status(500).json({ error: { message: 'The game service could not complete the request.' } });
}

function validateBody(req, res) {
  const { game, fields } = validateGameInput(req.body || {});
  if (Object.keys(fields).length) {
    res.status(400).json({ error: { message: 'Please correct the highlighted fields.', fields } });
    return null;
  }
  return game;
}

async function validateReferences(game, res) {
  const result = await query(
    `SELECT
       EXISTS (SELECT 1 FROM users WHERE user_id = $1 AND role = $3) AS developer_exists,
       EXISTS (SELECT 1 FROM categories WHERE category_id = $2) AS category_exists`,
    [game.developer_id, game.category_id, 'Developer']
  );
  const row = result.rows[0];
  const fields = {};
  if (!row.developer_exists) fields.developer_id = 'Choose an existing developer.';
  if (!row.category_exists) fields.category_id = 'Choose an existing category.';
  if (Object.keys(fields).length) {
    res.status(400).json({ error: { message: 'Choose valid lookup values.', fields } });
    return false;
  }
  return true;
}

router.get('/', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const categoryId = typeof req.query.category_id === 'string' ? req.query.category_id.trim() : '';
  const conditions = [];
  const values = [];

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(g.title ILIKE $${values.length} OR g.description ILIKE $${values.length})`);
  }
  if (categoryId) {
    values.push(categoryId);
    conditions.push(`g.category_id = $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  try {
    const result = await query(`${GAME_SELECT} ${where} ORDER BY g.created_at DESC, g.game_id DESC`, values);
    res.json(result.rows);
  } catch (error) {
    sendDatabaseError(error, res);
  }
});

router.get('/:id', async (req, res) => {
  const id = parseGameId(req.params.id);
  if (id === null) return res.status(400).json({ error: { message: 'Game ID is invalid.' } });

  try {
    const result = await query(`${GAME_SELECT} WHERE g.game_id = $1`, [id]);
    if (!result.rows[0]) return res.status(404).json({ error: { message: 'Game not found.' } });
    return res.json(result.rows[0]);
  } catch (error) {
    return sendDatabaseError(error, res);
  }
});

router.post('/', requireAuth, async (req, res) => {
  const game = validateBody(req, res);
  if (!game) return;

  const sql = `
    INSERT INTO games (title, developer_id, category_id, description, platform, release_status)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING game_id
  `;
  try {
    if (!(await validateReferences(game, res))) return;
    const result = await query(sql, [
      game.title,
      game.developer_id,
      game.category_id,
      game.description,
      game.platform,
      game.release_status
    ]);
    const created = await query(`${GAME_SELECT} WHERE g.game_id = $1`, [result.rows[0].game_id]);
    return res.status(201).json(created.rows[0]);
  } catch (error) {
    return sendDatabaseError(error, res);
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  const id = parseGameId(req.params.id);
  if (id === null) return res.status(400).json({ error: { message: 'Game ID is invalid.' } });
  const game = validateBody(req, res);
  if (!game) return;

  const sql = `
    UPDATE games
    SET title = $1, developer_id = $2, category_id = $3, description = $4,
        platform = $5, release_status = $6
    WHERE game_id = $7
    RETURNING game_id
  `;
  try {
    if (!(await validateReferences(game, res))) return;
    const result = await query(sql, [
      game.title,
      game.developer_id,
      game.category_id,
      game.description,
      game.platform,
      game.release_status,
      id
    ]);
    if (!result.rowCount) return res.status(404).json({ error: { message: 'Game not found.' } });
    const updated = await query(`${GAME_SELECT} WHERE g.game_id = $1`, [id]);
    return res.json(updated.rows[0]);
  } catch (error) {
    return sendDatabaseError(error, res);
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  const id = parseGameId(req.params.id);
  if (id === null) return res.status(400).json({ error: { message: 'Game ID is invalid.' } });

  try {
    const result = await query('DELETE FROM games WHERE game_id = $1', [id]);
    if (!result.rowCount) return res.status(404).json({ error: { message: 'Game not found.' } });
    return res.status(204).end();
  } catch (error) {
    return sendDatabaseError(error, res);
  }
});

module.exports = router;
