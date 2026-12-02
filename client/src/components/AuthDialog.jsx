import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, LogIn, X } from 'lucide-react';
import { loginAccount, registerAccount } from '../api.js';

export default function AuthDialog({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('signin');
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [mode]);

  function update(event) {
    const { name, value } = event.target;
    setValues(current => ({ ...current, [name]: value }));
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (!values.email.trim() || values.password.length < 8) {
      setError('Enter a valid email and a password of at least 8 characters.');
      return;
    }

    if (mode === 'signup' && values.name.trim().length < 2) {
      setError('Enter your name.');
      return;
    }

    setSubmitting(true);
    try {
      const credentials = { email: values.email.trim(), password: values.password };
      const user = mode === 'signup'
        ? await registerAccount({ ...credentials, name: values.name.trim() })
        : await loginAccount(credentials);
      onAuthenticated(user);
    } catch (authError) {
      const fieldError = Object.values(authError.fields || {})[0];
      setError(fieldError || authError.message || 'Authentication could not be completed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget && !submitting) onClose();
    }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <button type="button" className="icon-button auth-close" onClick={onClose} disabled={submitting} aria-label="Close sign-in">
          <X size={19} />
        </button>
        <div className="auth-heading">
          <span className="auth-icon"><LogIn size={22} /></span>
          <p className="eyebrow">BSIT ARCADE ACCOUNT</p>
          <h2 id="authTitle">{mode === 'signin' ? 'Welcome back' : 'Create an account'}</h2>
          <p>{mode === 'signin' ? 'Sign in to continue to the campus game library.' : 'Join the BSIT Arcade community.'}</p>
        </div>

        {error && <p className="auth-error" role="alert"><AlertCircle size={16} />{error}</p>}

        <form className="auth-form" onSubmit={submit} noValidate>
          {mode === 'signup' && (
            <label className="field">
              <span>Name</span>
              <input className="form-control" name="name" value={values.name} onChange={update} maxLength={100} autoComplete="name" autoFocus />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input className="form-control" name="email" type="email" value={values.email} onChange={update}
              autoComplete="email" required autoFocus={mode === 'signin'} />
          </label>
          <label className="field">
            <span>Password</span>
            <span className="password-control">
              <input className="form-control" name="password" type={showPassword ? 'text' : 'password'}
                value={values.password} onChange={update} minLength={8} maxLength={72} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required />
              <button type="button" onClick={() => setShowPassword(current => !current)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          <button type="submit" className="button button-primary auth-submit" disabled={submitting}>
            {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'signin' ? 'New to BSIT Arcade?' : 'Already have an account?'}
          {' '}
          <button type="button" onClick={() => setMode(current => current === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'Create account' : 'Sign in'}
          </button>
        </p>
      </section>
    </div>
  );
}
