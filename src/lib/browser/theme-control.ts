import { THEME_MODES as MODES, THEME_LABELS as LABELS, type ThemeMode } from './theme';
export type { ThemeMode } from './theme';

export function initThemeButton() {
  const button = document.getElementById('theme-btn');
  if (!button) return;
  const current = (): ThemeMode => {
    const mode = document.documentElement.dataset.mode;
    return MODES.includes(mode as ThemeMode) ? mode as ThemeMode : 'auto';
  };
  const label = () => {
    const text = `主题：${LABELS[current()]}（点击切换）`;
    button.setAttribute('aria-label', text);
    button.title = text;
  };
  label();
  button.onclick = () => {
    button.classList.add('switched');
    window.__setTheme?.(MODES[(MODES.indexOf(current()) + 1) % MODES.length]);
    label();
  };
}
