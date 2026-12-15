import { THEMES, THEME_MODES, type ThemeMode } from './theme.ts';

interface BootstrapConfig {
  modes: readonly ThemeMode[];
  themes: typeof THEMES;
}

/** 自包含的首帧脚本；只通过参数传入配置，不能引用模块作用域变量。 */
function bootstrap({ modes, themes }: BootstrapConfig) {
  if (window.__applyTheme) { window.__applyTheme(); return; }
  let mode: ThemeMode = 'auto';
  try {
    const saved = localStorage.getItem('theme') as ThemeMode;
    if (modes.includes(saved)) mode = saved;
  } catch {}
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const palette = () => themes[mode === 'dark' || (mode === 'auto' && system.matches) ? 'dark' : 'light'];
  const apply = (doc: Document = document) => {
    const theme = palette();
    doc.documentElement.dataset.theme = theme.name;
    doc.documentElement.dataset.mode = mode;
    doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.colors.bg);
  };
  // 模式立即生效，只有实际配色改变时才对整页做一次淡变。
  const root = document.documentElement;
  let active: ViewTransition | undefined;
  const commit = () => {
    apply();
    document.dispatchEvent(new CustomEvent('themechange'));
  };
  const cancel = () => {
    if (!active) return;
    active.skipTransition();
    active = undefined;
    delete root.dataset.themeSwitching;
  };
  const update = () => {
    root.dataset.mode = mode;
    if (active || root.dataset.theme === palette().name || !document.startViewTransition ||
        root.dataset.astroTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cancel();
      commit();
      return;
    }
    root.dataset.themeSwitching = '';
    const transition = active = document.startViewTransition(() => {
      if (active === transition) commit();
    });
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (active !== transition) return;
      active = undefined;
      delete root.dataset.themeSwitching;
    }).catch(() => {});
  };
  document.addEventListener('astro:before-preparation', () => {
    if (!active) return;
    cancel();
    if (root.dataset.theme !== palette().name) commit();
  });
  window.__applyTheme = apply;
  window.__setTheme = (next) => {
    if (!modes.includes(next)) return;
    mode = next;
    try { localStorage.setItem('theme', mode); } catch {}
    update();
  };
  apply();
  document.addEventListener('astro:before-swap', (event) => {
    apply((event as Event & { newDocument: Document }).newDocument);
  });
  system.addEventListener('change', () => {
    if (mode !== 'auto') return;
    update();
  });
}

/** 输出经典内联脚本，避免模块脚本推迟到首帧之后才执行。 */
export function themeBootstrapScript(): string {
  return `(${bootstrap.toString()})(${JSON.stringify({ modes: THEME_MODES, themes: THEMES })});`;
}
