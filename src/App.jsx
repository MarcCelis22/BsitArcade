import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Gamepad2, Layers3, LogOut, Plus, Search, Sparkles, User } from 'lucide-react';
import { createGame, deleteGame, getCategories, getCurrentUser, getDevelopers, getGame, getGames, logoutAccount, updateGame } from './api.js';
import AuthDialog from './components/AuthDialog.jsx';
import GameDetails from './components/GameDetails.jsx';
import GameForm from './components/GameForm.jsx';
import GameList from './components/GameList.jsx';

const EMPTY_SORT = { field: 'created_at', direction: 'desc' };

export default function App() {
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formGame, setFormGame] = useState(null);
  const [detailsGame, setDetailsGame] = useState(null);
  const [notice, setNotice] = useState(null);
  const [sort, setSort] = useState(EMPTY_SORT);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(user => {
        if (active) setCurrentUser(user);
      })
      .catch(error => {
        if (active) setNotice({ type: 'error', text: error.message });
      });
    return () => {
      active = false;
    };
  }, []);

  const loadLookups = useCallback(async () => {
    const [categoryRows, developerRows] = await Promise.all([getCategories(), getDevelopers()]);
    setCategories(categoryRows);
    setDevelopers(developerRows);
  }, []);

  const loadGames = useCallback(async ({ showLoading = true } = {}) => {
    if (showLoading) setLoading(true);
    setLoadError('');
    try {
      setGames(await getGames({ query, categoryId }));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [query, categoryId]);

  useEffect(() => {
    loadLookups()
      .then(() => setLookupError(''))
      .catch(error => setLookupError(error.message));
  }, [loadLookups]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    getGames({ query, categoryId })
      .then(rows => {
        if (active) setGames(rows);
      })
      .catch(error => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, categoryId]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setFormGame(null);
        setDetailsGame(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleGames = useMemo(() => {
    const sorted = [...games];
    sorted.sort((a, b) => {
      const aValue = a[sort.field] ?? '';
      const bValue = b[sort.field] ?? '';
      const comparison = String(aValue).localeCompare(String(bValue), undefined, { numeric: true, sensitivity: 'base' });
      return sort.direction === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [games, sort]);

  async function submitGame(values, setFieldErrors) {
    setSaving(true);
    try {
      if (formGame) {
        await updateGame(formGame.id, values);
        setNotice({ type: 'success', text: 'Game details updated.' });
      } else {
        await createGame(values);
        setNotice({ type: 'success', text: 'Game published successfully.' });
      }
      setFormGame(null);
      await loadGames({ showLoading: false });
    } catch (error) {
      if (Object.keys(error.fields || {}).length) {
        setFieldErrors(error.fields);
        throw new Error('Please fix the highlighted fields.');
      }
      throw error;
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(game) {
    try {
      setDetailsGame(await getGame(game.id));
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
  }

  async function removeGame(game) {
    if (!currentUser) {
      setAuthDialogOpen(true);
      return;
    }
    if (!window.confirm(`Delete “${game.title}”? This can’t be undone.`)) return;
    try {
      await deleteGame(game.id);
      setNotice({ type: 'success', text: 'Game deleted.' });
      await loadGames({ showLoading: false });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    }
  }

  function exportGamesCsv() {
    const headers = ['Game ID', 'Title', 'Developer', 'Category', 'Description', 'Platform', 'Release Status', 'Created At'];
    const rows = visibleGames.map(game => [
      game.id,
      game.title,
      game.developer_name,
      game.category_name,
      game.description,
      game.platform,
      game.release_status,
      game.created_at ? new Date(game.created_at).toISOString() : ''
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bsit-arcade-games.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ type: 'success', text: 'Game list exported as CSV.' });
  }

  function beginEdit(game) {
    if (!currentUser) {
      setAuthDialogOpen(true);
      return;
    }
    setDetailsGame(null);
    setFormGame(game);
  }

  function toggleSort(field) {
    setSort(current => current.field === field
      ? { field, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      : { field, direction: 'asc' });
  }

  async function signOut() {
    try {
      await logoutAccount();
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }
    setCurrentUser(null);
  }

  const publishedCount = games.filter(game => game.release_status === 'Published').length;
  const categoryCount = new Set(games.map(game => game.category_id)).size;

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#" aria-label="BSIT Arcade home">
          <span className="brand-mark"><Gamepad2 size={21} /></span>
          <span>BSIT <strong>ARCADE</strong><small>Student game library</small></span>
        </a>
        <div className="header-actions">
          <span className="community-label"><span className="online-dot" />ParSU BSIT Community</span>
          {currentUser ? (
            <button className="button button-quiet account-button" onClick={signOut} type="button" title={currentUser.email || 'Account'}>
              <User size={16} /><span>{currentUser.user_name || currentUser.email}</span><LogOut size={15} />
            </button>
          ) : (
            <button className="button button-quiet" onClick={() => setAuthDialogOpen(true)} type="button">
              <User size={16} /> Sign in
            </button>
          )}
          <button className="button button-primary" onClick={() => currentUser ? setFormGame(false) : setAuthDialogOpen(true)} type="button">
            <Plus size={17} /> Publish a game
          </button>
        </div>
      </header>

      <main className="page-content">
        <section className="hero-panel">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow"><Sparkles size={14} /> MADE ON CAMPUS</span>
            <h1>Find your next <span>campus-made game.</span></h1>
            <p>Discover games from BSIT creators, explore new releases, and help student developers improve their work.</p>
            <a className="hero-link" href="#gameLibrary">Explore the library <ArrowRight size={16} /></a>
          </div>
          <div className="hero-illustration" aria-hidden="true">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-gamepad"><Gamepad2 size={96} strokeWidth={1.2} /></div>
            <span className="float-chip chip-one"><Layers3 size={15} /> Student releases</span>
            <span className="float-chip chip-two">Play · Share · Build</span>
          </div>
        </section>

        <section className="stats-row" aria-label="Game library summary">
          <article className="stat-card"><span className="stat-icon purple"><Gamepad2 size={18} /></span><span><small>Games in library</small><strong>{games.length}</strong></span></article>
          <article className="stat-card"><span className="stat-icon green"><Sparkles size={18} /></span><span><small>Published releases</small><strong>{publishedCount}</strong></span></article>
          <article className="stat-card"><span className="stat-icon gold"><Layers3 size={18} /></span><span><small>Categories represented</small><strong>{categoryCount}</strong></span></article>
        </section>

        <section className="library-section" id="gameLibrary">
          <div className="section-heading">
            <div><p className="eyebrow">THE COMMUNITY CATALOG</p><h2>Explore the games</h2><p>Browse student projects and find something new to play.</p></div>
            <span className="result-count">{games.length} {games.length === 1 ? 'game' : 'games'}</span>
          </div>

          <div className="catalog-controls">
            <label className="search-box">
              <Search size={17} />
              <span className="sr-only">Search games</span>
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title or description…" />
              {query && <button type="button" className="clear-search" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
            </label>
            <label className="filter-select">
              <span className="sr-only">Filter by category</span>
              <select value={categoryId} onChange={event => setCategoryId(event.target.value)}>
                <option value="">All categories</option>
                {categories.map(category => <option key={category.category_id} value={category.category_id}>{category.category_name}</option>)}
              </select>
            </label>
            <button type="button" className="button button-quiet export-button" onClick={exportGamesCsv} disabled={!visibleGames.length}>
              Export CSV
            </button>
          </div>

          {(loadError || lookupError) && <div className="error-panel" role="alert"><AlertCircle size={18} /><div><strong>Unable to load the library</strong><p>{loadError || lookupError}</p></div><button className="button button-quiet" onClick={() => { loadLookups().then(() => setLookupError('')).catch(error => setLookupError(error.message)); loadGames(); }} type="button">Try again</button></div>}
          {loading && <div className="loading-panel" role="status"><span className="spinner" />Loading the library…</div>}
          {!loading && !loadError && !lookupError && (
            <>
              {visibleGames.length > 0
                ? <GameList games={visibleGames} onView={openDetails} onEdit={beginEdit} onDelete={removeGame} sort={sort} onSort={toggleSort} canManage={Boolean(currentUser)} />
                : <div className="empty-state"><span className="empty-icon"><Gamepad2 size={26} /></span><h3>No games found</h3><p>Try changing your search or category filter.</p>{(query || categoryId) && <button className="button button-quiet" type="button" onClick={() => { setQuery(''); setCategoryId(''); }}>Clear filters</button>}</div>}
            </>
          )}
        </section>

        <footer className="site-footer">
          <a className="brand footer-brand" href="#"><span className="brand-mark"><Gamepad2 size={18} /></span><span>BSIT <strong>ARCADE</strong></span></a>
          <span>Built by the ParSU BSIT community</span>
        </footer>
      </main>

      {notice && <div className={`toast toast-${notice.type}`} role="status">{notice.text}</div>}
      {formGame !== null && <GameForm game={formGame || null} categories={categories} developers={developers} saving={saving}
        onClose={() => setFormGame(null)} onSubmit={submitGame} />}
      {detailsGame && <GameDetails game={detailsGame} onClose={() => setDetailsGame(null)} onEdit={beginEdit} canManage={Boolean(currentUser)} />}
      {authDialogOpen && <AuthDialog
        onClose={() => setAuthDialogOpen(false)}
        onAuthenticated={user => {
          setCurrentUser(user);
          setAuthDialogOpen(false);
          setNotice({ type: 'success', text: 'Signed in successfully.' });
        }} />}
    </div>
  );
}
