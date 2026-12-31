
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

if (typeof window !== 'undefined') {
  const scrollTimers = new WeakMap<HTMLElement, number>();
  window.addEventListener(
    'scroll',
    (event) => {
      const rawTarget = event.target;
      const target =
        rawTarget === document ||
        rawTarget === document.documentElement ||
        rawTarget === document.body
          ? document.documentElement
          : rawTarget instanceof HTMLElement
            ? rawTarget
            : null;
      if (!target) return;

      target.classList.add('is-scrolling');
      const prevTimer = scrollTimers.get(target);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      scrollTimers.set(
        target,
        window.setTimeout(() => {
          target.classList.remove('is-scrolling');
          scrollTimers.delete(target);
        }, 800)
      );
    },
    { passive: true, capture: true }
  );
}

createRoot(document.getElementById('root')!).render(
  <App />
)
