const FEATURES = [
  {
    title: 'Player & Ball Tracking',
    description:
      'Detect and track every player on the field, then map camera pixels to real-world meter coordinates.',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    ),
  },
  {
    title: 'Freeze-Frame Decisions',
    description:
      'Capture the exact moment a player receives the ball and compare their choice against open alternatives.',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <polyline points="8 12 11 15 16 9" />
      </svg>
    ),
  },
  {
    title: 'Spatial Pitch Control',
    description:
      'Measure the exact open space around the ball carrier with Voronoi cells clipped cleanly to the touchlines.',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 3 21 9 18 20 6 20 3 9" />
        <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      </svg>
    ),
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Upload match footage',
    description:
      'Add game film from a sideline or tactical camera angle to start building your match library.',
  },
  {
    number: '02',
    title: 'Map the pitch',
    description:
      'Player and ball coordinates are projected onto a standardized 105m × 68m top-down pitch view.',
  },
  {
    number: '03',
    title: 'Review match insights',
    description:
      'Explore pass difficulty, decision quality, shot chances, and space control in one clean workspace.',
  },
];

const METRICS = [
  {
    code: 'xPC',
    name: 'Expected Pass Completion',
    description: 'Estimates pass success from distance and nearest defender pressure.',
  },
  {
    code: 'DQS',
    name: 'Decision Quality Score',
    description: 'Scores the chosen action relative to the best available option at ball receipt.',
  },
  {
    code: 'xG',
    name: 'Expected Goals',
    description: 'Evaluates shot quality using distance, angle, blockers, and goalkeeper position.',
  },
  {
    code: 'SPACE',
    name: 'Dribble Space Score',
    description: 'Normalizes controlled Voronoi cell area to show when to carry or release.',
  },
];

export default function LandingPage({ onEnterApp }) {
  return (
    <div className="landing-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          aria-label="PitchVision"
          onClick={() => {
            if (window.location.hash) {
              window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <img
            src="/PitchVisionLogo.png"
            alt="PitchVision"
            className="brand-logo"
          />
        </button>

        <nav className="top-nav" aria-label="Landing navigation">
          <a href="#features" className="nav-link">Features</a>
          <a href="#how-it-works" className="nav-link">How it works</a>
          <a href="#metrics" className="nav-link">Metrics</a>
        </nav>

        <div className="auth-actions">
          <button type="button" className="btn btn-ghost" onClick={onEnterApp}>
            Log in
          </button>
          <button type="button" className="btn btn-primary" onClick={onEnterApp}>
            Sign up
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="landing-hero">
          <div className="hero-content">
            <span className="hero-eyebrow">Soccer Video &amp; Spatial Analytics</span>
            <h1>Turn match footage into smarter decisions on the pitch.</h1>
            <p className="hero-description">
              PitchVision transforms game film into real-world spatial data, helping coaches
              and analysts evaluate passing choices, controlled space, and shot quality.
            </p>
            <div className="hero-cta-row">
              <button type="button" className="btn btn-primary btn-lg" onClick={onEnterApp}>
                Get started free
              </button>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">
                See how it works
              </a>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <svg viewBox="0 0 420 276" className="hero-pitch-svg">
              <rect x="0" y="0" width="420" height="276" rx="14" fill="#111318" />
              <rect x="18" y="18" width="384" height="240" rx="4" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
              <line x1="210" y1="18" x2="210" y2="258" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              <circle cx="210" cy="138" r="36" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              <circle cx="210" cy="138" r="2.5" fill="rgba(255,255,255,0.45)" />
              <rect x="18" y="66" width="58" height="144" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              <rect x="344" y="66" width="58" height="144" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              <rect x="380" y="104" width="22" height="68" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              <rect x="18" y="104" width="22" height="68" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />

              {/* Controlled Voronoi space highlight */}
              <polygon
                points="178,76 268,62 292,150 236,204 166,166"
                fill="rgba(184, 0, 0, 0.24)"
                stroke="#ef4444"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />

              {/* Pass vector */}
              <line
                x1="226"
                y1="128"
                x2="318"
                y2="92"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
              <circle cx="318" cy="92" r="6" fill="#ffffff" />
              <circle cx="318" cy="92" r="10" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />

              {/* Shot cone preview */}
              <polygon
                points="226,128 402,124 402,152"
                fill="rgba(255,255,255,0.06)"
                stroke="rgba(255,255,255,0.2)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />

              {/* Defenders */}
              <circle cx="280" cy="140" r="5.5" fill="#475467" stroke="#e4e7ec" strokeWidth="1.5" />
              <circle cx="192" cy="88" r="5.5" fill="#475467" stroke="#e4e7ec" strokeWidth="1.5" />
              <circle cx="188" cy="184" r="5.5" fill="#475467" stroke="#e4e7ec" strokeWidth="1.5" />
              <circle cx="342" cy="158" r="5.5" fill="#475467" stroke="#e4e7ec" strokeWidth="1.5" />

              {/* Ball carrier */}
              <circle cx="226" cy="128" r="13" fill="rgba(184, 0, 0, 0.32)" />
              <circle cx="226" cy="128" r="7" fill="#dc2626" stroke="#ffffff" strokeWidth="2" />
            </svg>
          </div>
        </section>

        {/* Features */}
        <section className="landing-section" id="features">
          <div className="section-intro">
            <span className="section-kicker">Features</span>
            <h2>Built for modern match analysis</h2>
            <p>Everything you need to move from raw game video to clear tactical insight.</p>
          </div>

          <div className="three-col-grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="info-card">
                <div className="info-icon" aria-hidden="true">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="landing-section section-band" id="how-it-works">
          <div className="section-inner">
            <div className="section-intro">
              <span className="section-kicker">How it works</span>
              <h2>From footage to feedback in three steps</h2>
            </div>

            <div className="three-col-grid">
              {STEPS.map((step) => (
                <article key={step.number} className="step-card">
                  <span className="step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Metrics */}
        <section className="landing-section" id="metrics">
          <div className="section-intro">
            <span className="section-kicker">Metrics</span>
            <h2>Analytics grounded in real match geometry</h2>
            <p>Quantify execution and decision-making using consistent spatial models.</p>
          </div>

          <div className="metrics-grid">
            {METRICS.map((metric) => (
              <article key={metric.code} className="metric-overview-card">
                <span className="metric-code">{metric.code}</span>
                <h3>{metric.name}</h3>
                <p>{metric.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="landing-section cta-section">
          <div className="cta-banner">
            <div>
              <h2>Ready to analyze your next match?</h2>
              <p>Create your account to start organizing footage and reviewing team decisions.</p>
            </div>
            <button type="button" className="btn btn-primary btn-lg" onClick={onEnterApp}>
              Create free account
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <img src="/PitchVisionLogo.png" alt="PitchVision" className="footer-logo" />
            <span>© 2026 PitchVision</span>
          </div>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#metrics">Metrics</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
