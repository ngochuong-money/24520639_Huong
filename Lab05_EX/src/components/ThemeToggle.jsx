import { Moon, Sun } from 'lucide-react'
import { useAppDispatch, useAppState } from '../context/appContexts.js'
import styles from './Workspace.module.css'

export default function ThemeToggle() {
  const { theme } = useAppState()
  const dispatch = useAppDispatch()
  const isDark = theme === 'dark'

  function handleToggle() {
    dispatch({ type: 'theme/toggled' })
  }

  return (
    <button
      type="button"
      className={styles.themeButton}
      aria-label="Dark theme"
      aria-pressed={isDark}
      onClick={handleToggle}
    >
      {isDark ? (
        <Moon size={18} aria-hidden="true" />
      ) : (
        <Sun size={18} aria-hidden="true" />
      )}
      <span>{isDark ? 'Dark' : 'Light'}</span>
    </button>
  )
}
