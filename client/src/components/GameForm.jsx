import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

const EMPTY_GAME = {
  title: '',
  developer_id: '',
  category_id: '',
  description: '',
  platform: 'Windows',
  release_status: 'Published'
};

const PLATFORMS = ['Windows', 'Android', 'Web', 'Other'];
const STATUSES = ['Planning', 'In development', 'Published', 'Archived'];

function validate(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  if (!title) errors.title = 'Enter a game title.';
  else if (title.length > 150) errors.title = 'Keep the title under 151 characters.';
  if (!values.developer_id) errors.developer_id = 'Choose a developer.';
  if (!values.category_id) errors.category_id = 'Choose a category.';
  if (!description) errors.description = 'Add a short description.';
  else if (description.length > 1000) errors.description = 'Keep the description under 1001 characters.';
  if (!PLATFORMS.includes(values.platform)) errors.platform = 'Choose a supported platform.';
  if (!STATUSES.includes(values.release_status)) errors.release_status = 'Choose a supported release status.';
  return errors;
}

export default function GameForm({ game, categories, developers, saving, onClose, onSubmit }) {
  const [values, setValues] = useState(EMPTY_GAME);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setValues(game ? {
      title: game.title || '',
      developer_id: game.developer_id || '',
      category_id: game.category_id || '',
      description: game.description || '',
      platform: game.platform || 'Windows',
      release_status: game.release_status || 'Published'
    } : {
      ...EMPTY_GAME,
      developer_id: developers[0]?.user_id || '',
      category_id: categories[0]?.category_id || ''
    });
    setErrors({});
    setFormError('');
  }, [game, categories, developers]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: '' }));
    setFormError('');
  }

  async function submit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    setFormError('');
    if (Object.keys(validationErrors).length) {
      setFormError('Please fix the highlighted fields.');
      return;
    }
    try {
      await onSubmit(values, setErrors);
    } catch (error) {
      setFormError(error.message);
    }
  }

  const fieldClass = name => `form-control${errors[name] ? ' has-error' : ''}`;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="formTitle">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{game ? 'GAME DETAILS' : 'NEW RELEASE'}</p>
            <h2 id="formTitle">{game ? 'Edit game' : 'Publish a game'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} disabled={saving} aria-label="Close form">
            <X size={19} />
          </button>
        </div>

        {formError && <p className="form-error" role="alert"><AlertCircle size={16} />{formError}</p>}

        <form className="game-form" onSubmit={submit} noValidate>
          <label className="field">
            <span>Game title <span className="required">*</span></span>
            <input className={fieldClass('title')} name="title" value={values.title} onChange={updateField}
              maxLength={150} required autoFocus aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-error' : undefined} />
            {errors.title && <small id="title-error" className="field-error">{errors.title}</small>}
          </label>

          <div className="form-row">
            <label className="field">
              <span>Developer <span className="required">*</span></span>
              <select className={fieldClass('developer_id')} name="developer_id" value={values.developer_id}
                onChange={updateField} required aria-invalid={Boolean(errors.developer_id)}>
                <option value="">Choose developer</option>
                {developers.map(developer => <option key={developer.user_id} value={developer.user_id}>{developer.user_name}</option>)}
              </select>
              {errors.developer_id && <small className="field-error">{errors.developer_id}</small>}
            </label>
            <label className="field">
              <span>Category <span className="required">*</span></span>
              <select className={fieldClass('category_id')} name="category_id" value={values.category_id}
                onChange={updateField} required aria-invalid={Boolean(errors.category_id)}>
                <option value="">Choose category</option>
                {categories.map(category => <option key={category.category_id} value={category.category_id}>{category.category_name}</option>)}
              </select>
              {errors.category_id && <small className="field-error">{errors.category_id}</small>}
            </label>
          </div>

          <label className="field">
            <span>Description <span className="required">*</span></span>
            <textarea className={fieldClass('description')} name="description" value={values.description}
              onChange={updateField} rows={4} maxLength={1000} required aria-invalid={Boolean(errors.description)} />
            <small className={errors.description ? 'field-error' : 'field-hint'}>
              {errors.description || `${values.description.length}/1000 characters`}
            </small>
          </label>

          <div className="form-row">
            <label className="field">
              <span>Platform <span className="required">*</span></span>
              <select className={fieldClass('platform')} name="platform" value={values.platform} onChange={updateField}>
                {PLATFORMS.map(platform => <option key={platform}>{platform}</option>)}
              </select>
              {errors.platform && <small className="field-error">{errors.platform}</small>}
            </label>
            <label className="field">
              <span>Release status <span className="required">*</span></span>
              <select className={fieldClass('release_status')} name="release_status" value={values.release_status} onChange={updateField}>
                {STATUSES.map(status => <option key={status}>{status}</option>)}
              </select>
              {errors.release_status && <small className="field-error">{errors.release_status}</small>}
            </label>
          </div>

          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving…' : game ? 'Save changes' : 'Publish game'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
