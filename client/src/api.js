const API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 10000;

async function request(path, options = {}) {
  if (!import.meta.env.DEV && !API_URL) {
    throw new Error('The game service URL is not configured. Set VITE_API_URL in the client deployment and redeploy.');
  }

  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The game service took too long to respond. Please try again.');
    }
    throw new Error('Can’t reach the game service. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'The request could not be completed.');
    error.fields = data?.error?.fields || {};
    error.status = response.status;
    throw error;
  }
  return data;
}

export function getGames({ query = '', categoryId = '' } = {}) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (categoryId) params.set('category_id', categoryId);
  const suffix = params.size ? `?${params.toString()}` : '';
  return request(`/games${suffix}`);
}

export function getGame(id) {
  return request(`/games/${id}`);
}

export function createGame(game) {
  return request('/games', { method: 'POST', body: JSON.stringify(game) });
}

export function updateGame(id, game) {
  return request(`/games/${id}`, { method: 'PUT', body: JSON.stringify(game) });
}

export function deleteGame(id) {
  return request(`/games/${id}`, { method: 'DELETE' });
}

export function getCategories() {
  return request('/categories');
}

export function getDevelopers() {
  return request('/developers');
}

