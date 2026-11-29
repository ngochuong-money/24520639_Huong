import { NavLink, Outlet, Link } from 'react-router'
import { Files, Film, MessageSquare, ShieldCheck } from 'lucide-react'
import ThemeToggle from './ThemeToggle.jsx'
import styles from './Workspace.module.css'

const navigation = [
  { to: '/', label: 'Evidence', Icon: Files, end: true },
  { to: '/reels', label: 'Reels', Icon: Film, end: false },
  { to: '/chat', label: 'Chat', Icon: MessageSquare, end: false },
]

function getNavigationClass({ isActive }) {
  return `${styles.navLink} ${isActive ? styles.active : ''}`
}

export default function WorkspaceLayout() {
  return (
    <section className={styles.workspace} aria-label="Evidence workspace">
      <a className={styles.skipLink} href="#workspace-main">
        Skip to main content
      </a>

      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Evidence Hub home">
          <span className={styles.brandIcon}>
            <ShieldCheck size={23} aria-hidden="true" />
          </span>
          <span>
            <strong className={styles.brandName}>Evidence Hub</strong>
            <span className={styles.brandCaption}>Himass &amp; TanVuu</span>
          </span>
        </Link>

        <ThemeToggle />
      </header>

      <nav className={styles.navigation} aria-label="Main navigation">
        <ul>
          {navigation.map((item) => {
            const { to, label, Icon, end } = item
            return (
            <li key={to}>
              <NavLink to={to} end={end} className={getNavigationClass}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            </li>
            )
          })}
        </ul>
        <span className={styles.workspaceLabel}>Community workspace</span>
      </nav>

      <main id="workspace-main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p>Evidence, context, and conversation.</p>
        <nav aria-label="Previous lab">
          <Link to="/gallery">Lab 4 Gallery</Link>
          <Link to="/deck">Lab 4 Deck</Link>
        </nav>
      </footer>
    </section>
  )
}
