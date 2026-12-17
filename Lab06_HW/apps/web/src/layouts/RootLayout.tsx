import { NavLink, Outlet } from 'react-router-dom';

export default function RootLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <NavLink className="brand" to="/">
            S3T Pulse
          </NavLink>

          <nav aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <p>S3T Pulse — Verified Civic &amp; Media Hub</p>
      </footer>
    </div>
  );
}
