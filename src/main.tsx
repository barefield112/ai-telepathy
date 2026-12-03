import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { loadStore } from './state/store';
import './app/base.css';
import './chat/chat.css';

// Desktop testing aid: ?sat=47&sab=34 simulates iPhone safe areas.
const params = new URLSearchParams(location.search);
for (const [k, v] of [['sat', '--sat-fallback'], ['sab', '--sab-fallback']]) {
  const n = params.get(k);
  if (n) document.documentElement.style.setProperty(v, `${parseInt(n, 10)}px`);
}

// Enables :active styles on iOS Safari.
document.addEventListener('touchstart', () => {}, { passive: true });

loadStore()
  .catch((e) => console.error(e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });

if (import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
