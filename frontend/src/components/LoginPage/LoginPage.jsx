import { useMemo, useState } from 'react';

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function LoginPage({ onBack, onSignUp, onComplete }) {
  const [form, setForm] = useState({
    identifier: '',
    password: '',
    rememberMe: false,
  });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const errors = useMemo(() => {
    const next = {};
    if (!form.identifier.trim()) {
      next.identifier = 'Enter your email or username.';
    }
    if (!form.password) {
      next.password = 'Enter your password.';
    }
    return next;
  }, [form.identifier, form.password]);

  const updateField = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const markTouched = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const showError = (field) => (submitted || touched[field]) && errors[field];

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    const identifier = form.identifier.trim();
    const label = identifier.includes('@') ? identifier.split('@')[0] : identifier;
    onComplete({
      firstName: label,
      lastName: '',
      username: label,
      email: identifier.includes('@') ? identifier : '',
      rememberMe: form.rememberMe,
    });
  };

  return (
    <div className="auth-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={onBack}
          aria-label="Back to PitchVision"
        >
          <img
            src="/PitchVisionLogo.png"
            alt="PitchVision"
            className="brand-logo"
          />
        </button>

        <div className="auth-actions">
          <span className="auth-topbar-text">New to PitchVision?</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onSignUp}>
            Sign up
          </button>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card auth-card-compact" aria-labelledby="login-heading">
          <div className="auth-card-header">
            <h1 id="login-heading">Welcome back</h1>
            <p>Log in to access your match footage and analytics workspace.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label className="field-label" htmlFor="login-identifier">
                Email or username
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                className={`text-input ${showError('identifier') ? 'has-error' : ''}`}
                placeholder="you@example.com or John_Doe"
                value={form.identifier}
                onChange={updateField('identifier')}
                onBlur={markTouched('identifier')}
              />
              {showError('identifier') && (
                <span className="field-error">{errors.identifier}</span>
              )}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="login-password">Password</label>
              <div className="password-wrapper">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`text-input has-toggle ${showError('password') ? 'has-error' : ''}`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={updateField('password')}
                  onBlur={markTouched('password')}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {showError('password') && (
                <span className="field-error">{errors.password}</span>
              )}
            </div>

            <div className="auth-meta-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={updateField('rememberMe')}
                />
                Remember me
              </label>
              <button
                type="button"
                className="text-link"
                onClick={() => setResetNotice((prev) => !prev)}
              >
                Forgot password?
              </button>
            </div>

            {resetNotice && (
              <p className="auth-notice" role="status">
                Password reset will be available once account services are connected.
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-block">
              Log in
            </button>

            <p className="auth-footnote">
              This login preview runs locally without a backend database yet.
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
