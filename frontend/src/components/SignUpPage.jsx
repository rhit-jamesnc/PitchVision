import { useMemo, useState } from 'react';

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 12 characters', test: (pw) => pw.length >= 12 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'number', label: 'One number (0-9)', test: (pw) => /\d/.test(pw) },
  { id: 'special', label: 'One special character (!@#$%^&*)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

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

export default function SignUpPage({ onBack, onLogin, onComplete }) {
  const [form, setForm] = useState({
    role: 'player',
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const ruleResults = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(form.password) })),
    [form.password]
  );
  const metCount = ruleResults.filter((r) => r.met).length;
  const passwordStrong = metCount === PASSWORD_RULES.length;

  const strengthInfo = useMemo(() => {
    if (!form.password) return { label: '', className: '' };
    if (metCount <= 2) return { label: 'Weak', className: 'strength-weak' };
    if (metCount <= 3) return { label: 'Fair', className: 'strength-fair' };
    if (metCount === 4) return { label: 'Good', className: 'strength-good' };
    return { label: 'Strong', className: 'strength-strong' };
  }, [form.password, metCount]);

  const errors = useMemo(() => {
    const next = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required.';
    if (!form.lastName.trim()) next.lastName = 'Last name is required.';
    if (!form.username.trim()) {
      next.username = 'Username is required.';
    } else if (!USERNAME_REGEX.test(form.username.trim())) {
      next.username = 'Use 3 to 24 letters, numbers, or underscores.';
    }
    if (!form.email.trim()) {
      next.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    } else if (!passwordStrong) {
      next.password = 'Password does not meet all security requirements.';
    }
    if (!form.confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    return next;
  }, [form, passwordStrong]);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const markTouched = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const showError = (field) => (submitted || touched[field]) && errors[field];

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    onComplete({
      role: form.role,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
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
          <span className="auth-topbar-text">Already have an account?</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogin}>
            Log in
          </button>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="signup-heading">
          <div className="auth-card-header">
            <h1 id="signup-heading">Create your account</h1>
            <p>
              Set up the basics now. You can add your team, position, and other details later in your profile.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Role selection */}
            <fieldset className="role-fieldset">
              <legend className="field-label">I am a</legend>
              <div className="role-grid">
                <button
                  type="button"
                  className={`role-option ${form.role === 'player' ? 'selected' : ''}`}
                  aria-pressed={form.role === 'player'}
                  onClick={() => setForm((prev) => ({ ...prev, role: 'player' }))}
                >
                  <span className="role-title">Player</span>
                  <span className="role-desc">Review your clips and decisions</span>
                </button>
                <button
                  type="button"
                  className={`role-option ${form.role === 'coach' ? 'selected' : ''}`}
                  aria-pressed={form.role === 'coach'}
                  onClick={() => setForm((prev) => ({ ...prev, role: 'coach' }))}
                >
                  <span className="role-title">Coach</span>
                  <span className="role-desc">Upload footage and analyze matches</span>
                </button>
              </div>
            </fieldset>

            {/* Name row */}
            <div className="field-row">
              <div className="field-group">
                <label className="field-label" htmlFor="firstName">First name</label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  className={`text-input ${showError('firstName') ? 'has-error' : ''}`}
                  placeholder="John"
                  value={form.firstName}
                  onChange={updateField('firstName')}
                  onBlur={markTouched('firstName')}
                />
                {showError('firstName') && <span className="field-error">{errors.firstName}</span>}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="lastName">Last name</label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  className={`text-input ${showError('lastName') ? 'has-error' : ''}`}
                  placeholder="Doe"
                  value={form.lastName}
                  onChange={updateField('lastName')}
                  onBlur={markTouched('lastName')}
                />
                {showError('lastName') && <span className="field-error">{errors.lastName}</span>}
              </div>
            </div>

            {/* Username */}
            <div className="field-group">
              <label className="field-label" htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                className={`text-input ${showError('username') ? 'has-error' : ''}`}
                placeholder="John_Doe"
                value={form.username}
                onChange={updateField('username')}
                onBlur={markTouched('username')}
              />
              {showError('username') && <span className="field-error">{errors.username}</span>}
            </div>

            {/* Email */}
            <div className="field-group">
              <label className="field-label" htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className={`text-input ${showError('email') ? 'has-error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField('email')}
                onBlur={markTouched('email')}
              />
              {showError('email') && <span className="field-error">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="field-group">
              <div className="field-label-row">
                <label className="field-label" htmlFor="password">Password</label>
                {strengthInfo.label && (
                  <span className={`strength-label ${strengthInfo.className}`}>
                    {strengthInfo.label}
                  </span>
                )}
              </div>
              <div className="password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`text-input has-toggle ${showError('password') ? 'has-error' : ''}`}
                  placeholder="Create a strong password"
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
              {showError('password') && <span className="field-error">{errors.password}</span>}

              <div className="strength-bars" aria-hidden="true">
                {PASSWORD_RULES.map((_, idx) => (
                  <span
                    key={idx}
                    className={`strength-bar ${idx < metCount ? strengthInfo.className : ''}`}
                  />
                ))}
              </div>

              <ul className="password-rules" aria-label="Password requirements">
                {ruleResults.map((rule) => (
                  <li key={rule.id} className={rule.met ? 'met' : ''}>
                    <span className="rule-dot" aria-hidden="true" />
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>

            {/* Confirm password */}
            <div className="field-group">
              <label className="field-label" htmlFor="confirmPassword">Confirm password</label>
              <div className="password-wrapper">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`text-input has-toggle ${showError('confirmPassword') ? 'has-error' : ''}`}
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={updateField('confirmPassword')}
                  onBlur={markTouched('confirmPassword')}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  <EyeIcon open={showConfirm} />
                </button>
              </div>
              {showError('confirmPassword') && (
                <span className="field-error">{errors.confirmPassword}</span>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block">
              Create account
            </button>

            <p className="auth-footnote">
              This sign up preview runs locally without a backend database yet.
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
