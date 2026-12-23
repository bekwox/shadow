import './index.css';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { formatFriendlyError, isRateLimitError } from './game/netGuard.ts';

declare global {
  interface Window {
    __SHADOW_LEGENDS_MOUNTED__?: boolean;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    if (isRateLimitError(event.reason)) {
      event.preventDefault();
      console.warn('[Shadow Legends] Ignored external rate-limit rejection; core game runs locally.');
    }
  });
}

function renderMountFallback(rootEl: HTMLElement, err: unknown): void {
  const { title, message } = formatFriendlyError(err);
  rootEl.textContent = '';

  const backdrop = document.createElement('div');
  backdrop.style.cssText =
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#070609;color:#f3eee3;padding:24px;font-family:system-ui,-apple-system,sans-serif;text-align:center;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;padding:28px;border:1px solid rgba(212,162,76,0.4);background:rgba(18,14,22,0.96);';

  const kicker = document.createElement('div');
  kicker.style.cssText =
    'font-size:11px;letter-spacing:0.24em;color:#f2cf84;text-transform:uppercase;margin-bottom:8px;';
  kicker.textContent = 'Shadow Legends';

  const heading = document.createElement('h1');
  heading.style.cssText =
    'font-size:22px;margin:0 0 12px;color:#faf4e8;font-family:Georgia,serif;';
  heading.textContent = title;

  const desc = document.createElement('p');
  desc.style.cssText =
    'font-size:14px;line-height:1.5;color:rgba(232,225,213,0.85);margin:0 0 20px;';
  desc.textContent = message;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.style.cssText =
    'cursor:pointer;padding:10px 22px;border:1px solid rgba(242,207,132,0.7);background:rgba(212,162,76,0.28);color:#fff6e0;font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;';
  btn.textContent = 'Reload Game';
  btn.addEventListener('click', () => window.location.reload());

  card.append(kicker, heading, desc, btn);
  backdrop.appendChild(card);
  rootEl.appendChild(backdrop);
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
    window.__SHADOW_LEGENDS_MOUNTED__ = true;
  } catch (err) {
    console.error('[Shadow Legends] Failed to mount root application:', err);
    renderMountFallback(rootEl, err);
  }
}
