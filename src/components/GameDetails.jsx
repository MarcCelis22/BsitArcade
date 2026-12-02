import { CalendarDays, Gamepad2, Pencil, X } from 'lucide-react';

export default function GameDetails({ game, onClose, onEdit, canManage }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="details-dialog" role="dialog" aria-modal="true" aria-labelledby="detailsTitle">
        <button type="button" className="icon-button details-close" onClick={onClose} aria-label="Close game details"><X size={19} /></button>
        <div className="details-art"><Gamepad2 size={36} /></div>
        <span className={`status-pill status-${game.release_status.toLowerCase().replaceAll(' ', '-')}`}>{game.release_status}</span>
        <h2 id="detailsTitle">{game.title}</h2>
        <p className="details-byline">By {game.developer_name} <span>·</span> {game.category_name}</p>
        <p className="details-description">{game.description || 'No description provided.'}</p>
        <dl className="details-facts">
          <div><dt>Platform</dt><dd>{game.platform}</dd></div>
          <div><dt>Added</dt><dd><CalendarDays size={14} />{game.created_at ? new Date(game.created_at).toLocaleDateString() : '—'}</dd></div>
          <div><dt>Game ID</dt><dd>{game.id}</dd></div>
        </dl>
        <div className="dialog-actions">
          <button type="button" className="button button-quiet" onClick={onClose}>Close</button>
          {canManage && <button type="button" className="button button-primary" onClick={() => onEdit(game)}><Pencil size={15} /> Edit game</button>}
        </div>
      </section>
    </div>
  );
}
