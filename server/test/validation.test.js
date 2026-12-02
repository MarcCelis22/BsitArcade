const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGameId, validateGameInput } = require('../validation');

test('accepts a complete game that follows the schema rules', () => {
  const { game, fields } = validateGameInput({
    title: 'Campus Quest',
    developer_id: 'usr001',
    category_id: 'cat001',
    description: 'A student-made exploration game.',
    platform: 'Windows',
    release_status: 'Published'
  });
  assert.deepEqual(fields, {});
  assert.equal(game.title, 'Campus Quest');
});

test('rejects missing and invalid game fields', () => {
  const { fields } = validateGameInput({
    title: '  ',
    developer_id: '',
    category_id: '',
    description: '',
    platform: 'Console',
    release_status: 'Released'
  });
  assert.ok(fields.title);
  assert.ok(fields.developer_id);
  assert.ok(fields.category_id);
  assert.ok(fields.description);
  assert.ok(fields.platform);
  assert.ok(fields.release_status);
});

test('enforces title and description length limits at the API boundary', () => {
  const valid = {
    title: 'T'.repeat(150),
    developer_id: 'usr001',
    category_id: 'cat001',
    description: 'D'.repeat(1000),
    platform: 'Web',
    release_status: 'In development'
  };
  assert.deepEqual(validateGameInput(valid).fields, {});
  const invalid = validateGameInput({
    ...valid,
    title: `${valid.title}T`,
    description: `${valid.description}D`
  });
  assert.ok(invalid.fields.title);
  assert.ok(invalid.fields.description);
});

test('accepts the platform and status values already allowed by Supabase', () => {
  const valid = {
    title: 'Campus Quest',
    developer_id: 'usr001',
    category_id: 'cat001',
    description: 'A student-made exploration game.',
    platform: 'Other',
    release_status: 'Planning'
  };
  assert.deepEqual(validateGameInput(valid).fields, {});
  assert.ok(validateGameInput({ ...valid, platform: 'PC' }).fields.platform);
  assert.ok(validateGameInput({ ...valid, release_status: 'Beta' }).fields.release_status);
});

test('accepts existing game IDs and rejects invalid route IDs', () => {
  assert.equal(parseGameId('gam001'), 'gam001');
  assert.equal(parseGameId('550e8400-e29b-41d4-a716-446655440000'), '550e8400-e29b-41d4-a716-446655440000');
  for (const id of ['', ' game ', 'x'.repeat(37)]) {
    assert.equal(parseGameId(id), null);
  }
});
