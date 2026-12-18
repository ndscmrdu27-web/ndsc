import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import './ThemeToggle.css';

export function ThemeToggle({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className={`ndsc-theme-toggle ${
        compact ? 'ndsc-theme-toggle--compact' : ''
      } ${className}`.trim()}
      role="group"
      aria-label="Theme switcher"
    >
      <button
        type="button"
        className={`ndsc-theme-toggle__btn ${
          theme === 'light' ? 'ndsc-theme-toggle__btn--active' : ''
        }`}
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        aria-label="Switch to Light theme"
        title="Light theme"
      >
        <Sun size={14} aria-hidden="true" />
        <span className="ndsc-theme-toggle__label">Light</span>
      </button>

      <button
        type="button"
        className={`ndsc-theme-toggle__btn ${
          theme === 'dark' ? 'ndsc-theme-toggle__btn--active' : ''
        }`}
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        aria-label="Switch to Dark theme"
        title="Dark theme"
      >
        <Moon size={14} aria-hidden="true" />
        <span className="ndsc-theme-toggle__label">Dark</span>
      </button>
    </div>
  );
}
