import { ArrowDown, ArrowUp, ArrowUpDown, Gamepad2, Pencil, Trash2 } from 'lucide-react';

function SortIcon({ field, sort }) {
  if (sort.field !== field) return <ArrowUpDown size={14} />;
  return sort.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
}

export default function GameList({ games, onView, onEdit, onDelete, sort, onSort, canManage }) {
  if (!games.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon"><Gamepad2 size={26} /></span>
        <h3>No games found</h3>
        <p>Try a different search or category, or publish the first game.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className={`games-table${canManage ? ' has-actions' : ''}`}>
        <thead>
          <tr>
            {[
              ['title', 'Game'],
              ['category_name', 'Category'],
              ['developer_name', 'Developer'],
              ['platform', 'Platform'],
              ['release_status', 'Status']
            ].map(([field, label]) => (
              <th key={field}>
                <button className="sort-button" type="button" onClick={() => onSort(field)}>
                  {label}<SortIcon field={field} sort={sort} />
                </button>
              </th>
            ))}
            {canManage && <th><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {games.map(game => (
            <tr key={game.id}>
              <td>
                <button type="button" className="game-title-link" onClick={() => onView(game)}>
                  {game.title}
                </button>
                <span className="table-subtitle">{game.description}</span>
              </td>
              <td>{game.category_name}</td>
              <td>{game.developer_name}</td>
              <td>{game.platform}</td>
              <td><span className={`status-pill status-${game.release_status.toLowerCase().replaceAll(' ', '-')}`}>{game.release_status}</span></td>
              {canManage && <td>
                <div className="row-actions">
                  <button className="icon-button" type="button" onClick={() => onEdit(game)} aria-label={`Edit ${game.title}`}><Pencil size={16} /></button>
                  <button className="icon-button danger-action" type="button" onClick={() => onDelete(game)} aria-label={`Delete ${game.title}`}><Trash2 size={16} /></button>
                </div>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
