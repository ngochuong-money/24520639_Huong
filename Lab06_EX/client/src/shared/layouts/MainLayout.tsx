import { NavLink, Outlet } from "react-router";

import AuthButton from "../../exercises/exercise-0.1/components/AuthButton";

const navigation = [
  { to: "/", label: "Social Feed" },
  { to: "/media", label: "Media Upload" },
  { to: "/qa-agent", label: "QA Agent" },
  { to: "/career", label: "Career Readiness" },
];

export default function MainLayout() {
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="header">
        <NavLink to="/" className="brand">
          EvidenceHub
        </NavLink>

        <AuthButton />
      </header>

      <div className="app-layout">
        <aside className="sidebar">
          <nav aria-label="Main navigation">
            {navigation.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main id="main-content" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <footer className="footer">EvidenceHub — UIT Lab 6</footer>
    </div>
  );
}
