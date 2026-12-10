import { useEffect, useRef, useState, Suspense } from 'react';
import { NavLink, Outlet, Link } from 'react-router';

import {
  Activity,
  Clapperboard,
  Bot,
  MessagesSquare,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';

import ThemeToggle from '../components/ThemeToggle.jsx';
import AuthButton from '../components/AuthButton.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';

import styles from './AppLayout.module.css';

const navigation = [
  {
    to: '/reels',
    label: 'Evidence Reels',
    icon: Clapperboard,
  },
  {
    to: '/copilot',
    label: 'AI Copilot',
    icon: Bot,
  },
  {
    to: '/chat',
    label: 'Community Chat',
    icon: MessagesSquare,
  },
];

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  function handleNavigation() {
    setMenuOpen(false);
    mainRef.current?.focus();
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }

  return (
    <div className={styles.shell}>
      <a
        href="#main-content"
        className={styles.skipLink}
      >
        Skip to main content
      </a>

      <header className={styles.header}>
        <div className={styles.brandGroup}>
          <button
            ref={menuButtonRef}
            type="button"
            className={`${styles.iconButton} ${styles.menuButton}`}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen
              ? <X size={22} aria-hidden="true" />
              : <Menu size={22} aria-hidden="true" />}
          </button>

          <Link to="/reels" className={styles.brand} onClick={handleNavigation}>
            <span className={styles.brandIcon}>
              <Activity size={24} aria-hidden="true" />
            </span>

            <span>
              <strong>Evidence Hub</strong>
              <small>Telemetry &amp; Community</small>
            </span>
          </Link>
        </div>

        <div className={styles.headerActions}>
          <span className={styles.labLabel}>
            UIT · S3T · LAB 5
          </span>

          <ThemeToggle />
          <AuthButton compact />
        </div>
      </header>

      <aside
        className={`${styles.sidebar} ${
          menuOpen ? styles.sidebarOpen : ''
        }`}
      >
        <p className={styles.navHeading}>Workspace</p>

        <nav
          id="main-navigation"
          aria-label="Main navigation"
        >
          <ul className={styles.navList}>
            {navigation.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `${styles.navLink} ${
                      isActive ? styles.active : ''
                    }`
                  }
                  onClick={handleNavigation}
                >
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.sidebarFooter}>
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Evidence first</strong>
            <p>Verify with engineering.</p>
          </div>
        </div>
      </aside>

      <main
        ref={mainRef}
        id="main-content"
        className={styles.main}
        tabIndex={-1}
      >
        <Suspense fallback={<LoadingSkeleton />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className={styles.footer}>
        UIT · VNU-HCM · Smart Software System Team
      </footer>
    </div>
  );
}
