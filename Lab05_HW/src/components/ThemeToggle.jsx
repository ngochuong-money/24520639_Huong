import { memo } from 'react';
import { Moon, Sun } from 'lucide-react';

import {
  useThemeState,
  useThemeDispatch,
} from '../context/useAppContext.js';

import styles from '../layouts/AppLayout.module.css';

const ThemeToggle = memo(function ThemeToggle() {
  const theme = useThemeState();
  const dispatch = useThemeDispatch();

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => dispatch({ type: 'TOGGLE_THEME' })}
    >
      {isDark
        ? <Sun size={20} aria-hidden="true" />
        : <Moon size={20} aria-hidden="true" />}
    </button>
  );
});

export default ThemeToggle;
