/** CSS 变量、高亮主题名与浏览器地址栏共用这份配色定义。 */
export const THEMES = {
  light: {
    name: 'github-light',
    colors: {
      bg: '#fcfcfd',
      paper: '#ffffff',
      'bg-soft': '#f2f3f6',
      text: '#15171b',
      secondary: '#454952',
      muted: '#676d78',
      border: '#dce0e6',
      rule: '#dce0e6',
      accent: '#2563eb',
      'accent-weak': '#eff4ff',
      shadow: '0 6px 32px rgba(16, 19, 34, 0.07)',
    },
  },
  dark: {
    name: 'github-dark',
    colors: {
      bg: '#1c1d20',
      paper: '#26282d',
      'bg-soft': '#25272b',
      text: '#f2f3f5',
      secondary: '#c6cad2',
      muted: '#aaafb8',
      border: '#393c42',
      rule: '#393c42',
      accent: '#86adff',
      'accent-weak': '#263044',
      shadow: '0 6px 30px rgba(0, 0, 0, 0.2)',
    },
  },
} as const;

export const THEME_MODES = ['auto', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export const THEME_LABELS = { auto: '跟随系统', light: '浅色', dark: '深色' } as const;

export const themeCss = Object.entries(THEMES).map(([mode, theme]) => {
  const selector = `${mode === 'light' ? ':root, ' : ''}[data-theme='${theme.name}']`;
  // color-scheme 让滚动条、表单控件和 UA 默认底色跟着配色走
  const vars = [`color-scheme: ${mode};`, ...Object.entries(theme.colors).map(([key, value]) => `--${key}: ${value};`)];
  return `${selector} { ${vars.join(' ')} }`;
}).join('\n');
