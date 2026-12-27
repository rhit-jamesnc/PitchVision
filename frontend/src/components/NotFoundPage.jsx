export default function NotFoundPage({ path, onGoHome, onGoBack }) {
  return (
    <div className="auth-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={onGoHome}
          aria-label="PitchVision Home"
        >
          <img
            src="/PitchVisionLogo.png"
            alt="PitchVision"
            className="brand-logo"
          />
        </button>
      </header>

      <main className="auth-main">
        <section className="auth-card not-found-card" aria-labelledby="not-found-heading">
          <span className="not-found-code">404</span>
          <h1 id="not-found-heading">Page not found</h1>
          <p className="not-found-copy">
            We could not find <code className="not-found-path">{path}</code>. Check the URL or head back to PitchVision.
          </p>
          <div className="not-found-actions">
            <button type="button" className="btn btn-primary" onClick={onGoHome}>
              Back to Home
            </button>
            <button type="button" className="btn btn-secondary" onClick={onGoBack}>
              Go back
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
