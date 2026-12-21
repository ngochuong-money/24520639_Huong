import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  Outlet,
  useLocation,
} from 'react-router-dom';

import {
  Activity,
  Menu,
  Settings,
} from 'lucide-react';

import Navigation from
  '../components/navigation/Navigation';

import ThemeToggle from
  '../components/navigation/ThemeToggle';

import PreferencesDialog from
  '../components/navigation/PreferencesDialog';

import Button from '../components/ui/Button';

import Dialog from '../components/ui/Dialog';

import styles from './RootLayout.module.css';

import PendingSyncPanel from '../features/offline/PendingSyncPanel';
import { useOffline } from '../features/offline/offline.context';

export default function RootLayout() {
  const offline = useOffline();
  const [drawerOpen, setDrawerOpen] =
    useState(false);

  const [preferencesOpen, setPreferencesOpen] =
    useState(false);

  const location = useLocation();

  const mainRef = useRef<HTMLElement>(null);

  const previousPath = useRef(location.pathname);

  useEffect(() => {
    if (
      previousPath.current !== location.pathname
    ) {
      previousPath.current = location.pathname;

      mainRef.current?.focus({
        preventScroll: true,
      });

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    }
  }, [location.pathname]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(min-width: 1024px)',
    );

    function handleBreakpoint(
      event: MediaQueryListEvent,
    ): void {
      if (event.matches) {
        setDrawerOpen(false);
      }
    }

    mediaQuery.addEventListener(
      'change',
      handleBreakpoint,
    );

    return () => {
      mediaQuery.removeEventListener(
        'change',
        handleBreakpoint,
      );
    };
  }, []);

  function closePreferences(): void {
    setPreferencesOpen(false);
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
        <div className={styles.headerLeft}>
          <Button
            variant="ghost"
            className={styles.menuButton ?? ''}
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={22} aria-hidden="true" />
          </Button>

          <Link
            to="/"
            className={styles.brand}
          >
            <span className={styles.brandIcon}>
              <Activity
                size={24}
                aria-hidden="true"
              />
            </span>

            <span>S3T Pulse</span>
          </Link>
        </div>

        <div className={styles.headerActions}>
          <ThemeToggle />

          <button
            type="button"
            className={styles.settingsButton}
            aria-label="Display preferences"
            aria-haspopup="dialog"
            onClick={() =>
              setPreferencesOpen(true)
            }
          >
            <Settings
              size={20}
              aria-hidden="true"
            />
          </button>
        </div>
      </header>

      <div className={styles.workspace}>
        <aside className={styles.sidebar}>
          <Navigation />
        </aside>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className={styles.main}
        >
          <div className={styles.content}>
            {offline && <PendingSyncPanel items={offline.items} online={offline.online} onRetry={offline.retry} onDiscard={offline.discard} />}
            <Outlet />
          </div>

          <footer className={styles.footer}>
            S3T Pulse — Verified Civic &amp; Media Hub
          </footer>
        </main>
      </div>

      <Dialog
        open={drawerOpen}
        title="Navigation"
        variant="drawer"
        onClose={() => setDrawerOpen(false)}
      >
        <Navigation
          onNavigate={() => setDrawerOpen(false)}
        />
      </Dialog>

      {preferencesOpen && (
        <PreferencesDialog
          onClose={closePreferences}
        />
      )}
    </div>
  );
}
