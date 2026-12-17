import {
  Moon,
  Sun,
} from 'lucide-react';

import {
  useUIState,
  useUIDispatch,
} from '../../hooks/useUI';

import Button from '../ui/Button';

export default function ThemeToggle() {
  const { theme } = useUIState();

  const dispatch = useUIDispatch();

  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      aria-label="Dark theme"
      aria-pressed={isDark}
      title={
        isDark
          ? 'Switch to light theme'
          : 'Switch to dark theme'
      }
      onClick={() => {
        dispatch({
          type: 'TOGGLE_THEME',
        });
      }}
    >
      {isDark ? (
        <Sun size={20} aria-hidden="true" />
      ) : (
        <Moon size={20} aria-hidden="true" />
      )}
    </Button>
  );
}
