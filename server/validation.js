const PLATFORMS = new Set(['Windows', 'Android', 'Web', 'Other']);
const RELEASE_STATUSES = new Set(['Planning', 'In development', 'Published', 'Archived']);

function validateGameInput(body) {
  const fields = {};
  const game = {
    title: typeof body.title === 'string' ? body.title.trim() : '',
    developer_id: typeof body.developer_id === 'string' ? body.developer_id.trim() : '',
    category_id: typeof body.category_id === 'string' ? body.category_id.trim() : '',
    description: typeof body.description === 'string' ? body.description.trim() : '',
    platform: typeof body.platform === 'string' ? body.platform.trim() : '',
    release_status: typeof body.release_status === 'string' ? body.release_status.trim() : ''
  };

  if (!game.title) fields.title = 'Enter a game title.';
  else if (game.title.length > 150) fields.title = 'Keep the title under 151 characters.';

  if (!game.developer_id) fields.developer_id = 'Choose a developer.';
  else if (game.developer_id.length > 36) fields.developer_id = 'Choose a valid developer.';

  if (!game.category_id) fields.category_id = 'Choose a category.';
  else if (game.category_id.length > 36) fields.category_id = 'Choose a valid category.';

  if (!game.description) fields.description = 'Add a short description.';
  else if (game.description.length > 1000) fields.description = 'Keep the description under 1001 characters.';

  if (!PLATFORMS.has(game.platform)) fields.platform = 'Choose a supported platform.';
  if (!RELEASE_STATUSES.has(game.release_status)) fields.release_status = 'Choose a supported release status.';

  return { game, fields };
}

function parseGameId(value) {
  if (typeof value !== 'string' || !value || value.length > 36 || value.trim() !== value) return null;
  return value;
}

module.exports = { validateGameInput, parseGameId, PLATFORMS, RELEASE_STATUSES };
