import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

// Path routes like /sources are served as the SPA shell (Cloudflare Pages _redirects).
// Lift them into the hash router so the right page renders, then normalize the URL to /#/sources.
if (!window.location.hash && window.location.pathname !== '/') {
  const route = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (route && !route.includes('.')) {
    const search = window.location.search;
    window.history.replaceState(null, '', '/' + search);
    window.location.hash = '/' + route;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support (production only). The service worker caches this app's own files; it never sees your mailbox.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker.register(swUrl).catch(() => {
      /* offline mode unavailable; app still works online */
    });
  });
}
