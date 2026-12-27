import { useState } from 'react';
import LandingPage from './components/LandingPage.jsx';
import SignUpPage from './components/SignUpPage.jsx';
import LoginPage from './components/LoginPage.jsx';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'matches', label: 'Matches' },
  { id: 'insights', label: 'Insights' },
];

export default function App() {
  const [view, setView] = useState('landing');
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);

  if (view === 'landing') {
    return (
      <LandingPage
        onLogin={() => {
          window.scrollTo({ top: 0 });
          setView('login');
        }}
        onSignUp={() => {
          window.scrollTo({ top: 0 });
          setView('signup');
        }}
      />
    );
  }

  if (view === 'login') {
    return (
      <LoginPage
        onBack={() => {
          window.scrollTo({ top: 0 });
          setView('landing');
        }}
        onSignUp={() => {
          window.scrollTo({ top: 0 });
          setView('signup');
        }}
        onComplete={(account) => {
          setUser(account);
          setPage('home');
          setView('app');
        }}
      />
    );
  }

  if (view === 'signup') {
    return (
      <SignUpPage
        onBack={() => {
          window.scrollTo({ top: 0 });
          setView('landing');
        }}
        onLogin={() => {
          window.scrollTo({ top: 0 });
          setView('login');
        }}
        onComplete={(account) => {
          setUser(account);
          setPage('home');
          setView('app');
        }}
      />
    );
  }

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ')
    : 'Account';
  const greetingName = user?.firstName ? `, ${user.firstName}` : '';
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U'
    : 'U';

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => setPage('home')}
          aria-label="PitchVision Home"
        >
          <img
            src="/PitchVisionLogo.png"
            alt="PitchVision"
            className="brand-logo"
          />
        </button>

        <nav className="top-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${page === item.id ? 'active' : ''}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="auth-actions">
          <div className="profile-chip" aria-label="Signed-in account">
            <span className="avatar" aria-hidden="true">{initials}</span>
            <span className="profile-name">{displayName}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setUser(null);
              setView('landing');
            }}
          >
            Log out
          </button>
        </div>
      </header>

      <main className="page-main">
        {page === 'home' && (
          <>
            <section className="page-header">
              <div>
                <h1>Welcome to PitchVision{greetingName}</h1>
                <p className="subtitle">
                  Your match analytics workspace is ready. Upload footage to get started.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled
                title="Video upload coming soon"
              >
                + Upload Footage
              </button>
            </section>

            <section className="empty-state" aria-label="Upload your first match footage">
              <div className="empty-card">
                <div className="empty-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </div>
                <h2>No match footage yet</h2>
                <p>
                  Upload your first match clip to start breaking down player space,
                  passing decisions, and shooting chances.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled
                  title="Video upload coming soon"
                >
                  + Add Your First Match
                </button>
                <span className="empty-hint">
                  Footage upload will be enabled in an upcoming update.
                </span>
              </div>
            </section>
          </>
        )}

        {page === 'matches' && (
          <>
            <section className="page-header">
              <div>
                <h1>Matches</h1>
                <p className="subtitle">
                  All of your uploaded and analyzed matches will live here.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled
                title="Video upload coming soon"
              >
                + Upload Footage
              </button>
            </section>

            <section className="empty-state" aria-label="No matches yet">
              <div className="empty-card">
                <div className="empty-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <h2>No matches yet</h2>
                <p>
                  Once you upload match footage, each fixture will appear here with
                  its freeze-frame breakdown and metrics.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setPage('home')}
                >
                  Back to Home
                </button>
              </div>
            </section>
          </>
        )}

        {page === 'insights' && (
          <>
            <section className="page-header">
              <div>
                <h1>Insights</h1>
                <p className="subtitle">
                  Team and player trends generated from your analyzed matches.
                </p>
              </div>
            </section>

            <section className="empty-state" aria-label="No insights yet">
              <div className="empty-card">
                <div className="empty-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                </div>
                <h2>No insights yet</h2>
                <p>
                  Analyze your first match to start unlocking performance trends and
                  decision-making highlights.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setPage('home')}
                >
                  Back to Home
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
