import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';
import { dropOffscreenTitles, markPageTurn, prepareTitleTransition, recordTitleSizes, setTitleScale } from './transitions';
document.addEventListener('astro:before-preparation', markPageTurn);
document.addEventListener('astro:before-preparation', prepareTitleTransition);
document.addEventListener('astro:after-preparation', dropOffscreenTitles);
document.addEventListener('astro:after-preparation', recordTitleSizes);
document.addEventListener('astro:after-swap', dropOffscreenTitles);
document.addEventListener('astro:after-swap', setTitleScale);
// 换页后把焦点交给正文容器：读屏得以播报新标题，跳转正文链接也有了落点。
document.addEventListener('astro:after-swap', () => {
  document.getElementById('main')?.focus({ preventScroll: true });
});
// 普通 Markdown 的仓库卡片按需加载；自定义元素自动接管后续站内跳转的新实例。
document.addEventListener('astro:page-load', () => {
  if (document.querySelector('github-repo-card')) {
    void import('./github-repo-card-client');
  }
});

// ===== 站内跳转进度条 =====
// 200ms 内完成的跳转不显示，避免每次点链接都闪一下。
// 增长用缓出曲线配递减增量，先快后慢；到达 100% 后整体淡出。
// 节奏数值全部来自 tokens.css 的 --motion-progress-*。
const PROGRESS_STEPS = [12, 26, 42, 58, 71, 81, 88, 92];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const progressBar = () => document.querySelector<HTMLElement>('.nav-progress');
// 自定义属性保留书写形式，不会归一化，所以单位要自己认。
const tokenTime = (name: string) => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  return Number.isFinite(value) ? (raw.endsWith('ms') ? value : value * 1000) : 0;
};
let progressTimers: number[] = [];
let progressVisible = false;
let progressSignal: AbortSignal | null = null;

const stopProgress = () => {
  progressTimers.forEach((t) => clearTimeout(t));
  progressTimers = [];
};
const resetProgress = (bar: HTMLElement) => {
  bar.classList.remove('is-visible');
  bar.style.transition = 'none';
  bar.style.transform = 'scaleX(0)';
  bar.style.opacity = '0';
};
const setProgress = (bar: HTMLElement, value: number, duration: string) => {
  bar.style.transition = `transform ${duration} var(--ease-progress), opacity var(--motion-fast) linear`;
  bar.style.transform = `scaleX(${value / 100})`;
};

function showStaticProgress(bar: HTMLElement) {
  stopProgress();
  bar.style.transition = 'none';
  bar.style.transform = 'scaleX(1)';
}

reducedMotion.addEventListener('change', () => {
  const bar = progressBar();
  if (!bar || !reducedMotion.matches) return;
  if (progressVisible) showStaticProgress(bar);
  else resetProgress(bar);
});

function startProgress(event: Event) {
  stopProgress();
  progressVisible = false;
  const bar = progressBar();
  if (bar) resetProgress(bar);
  const { signal } = event as TransitionBeforePreparationEvent;
  progressSignal = signal;
  // 页内锚点可取消正在加载的跳转，却不会触发 page-load；只复位属于这次导航的进度。
  const cancel = () => {
    if (progressSignal !== signal) return;
    progressSignal = null;
    stopProgress();
    progressVisible = false;
    const current = progressBar();
    if (current) resetProgress(current);
  };
  if (signal.aborted) return cancel();
  signal.addEventListener('abort', cancel, { once: true });
  const interval = tokenTime('--motion-progress-interval');
  const step = tokenTime('--motion-progress-step');
  const ramp = tokenTime('--motion-progress-ramp');
  progressTimers.push(
    window.setTimeout(() => {
      const el = progressBar();
      if (!el) return;
      progressVisible = true;
      el.classList.add('is-visible');
      el.style.opacity = '1';
      if (reducedMotion.matches) return showStaticProgress(el);
      setProgress(el, PROGRESS_STEPS[0], 'var(--motion-progress-interval)');
      PROGRESS_STEPS.slice(1).forEach((value, i) => {
        progressTimers.push(
          window.setTimeout(
            () => {
              const current = progressBar();
              if (current) setProgress(current, value, `${step + i * ramp}ms`);
            },
            (i + 1) * interval,
          ),
        );
      });
    }, tokenTime('--motion-progress-delay')),
  );
}

function finishProgress() {
  stopProgress();
  progressSignal = null;
  const bar = progressBar();
  if (!bar) return;
  const visible = progressVisible;
  progressVisible = false;
  if (!visible || reducedMotion.matches) return resetProgress(bar);
  // 只用 CSS 延迟淡出，不留下可能误关下一次导航的收尾定时器。
  bar.style.transition = 'transform var(--motion-progress-fill) var(--ease-progress), ' +
    'opacity var(--motion-progress-fade) linear var(--motion-progress-fill)';
  bar.style.transform = 'scaleX(1)';
  bar.style.opacity = '0';
}

document.addEventListener('astro:before-preparation', startProgress);
document.addEventListener('astro:page-load', finishProgress);
