import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Public origin baked into canonical/og/sitemap/robots at build time.
// Override: VITE_SITE_URL=https://alumshift.com npm run build
const SITE_URL = (process.env.VITE_SITE_URL ?? 'https://alumshift.vexel.wtf').replace(/\/$/, '');

// Strict Content-Security-Policy, production build only (Vite dev needs a websocket for HMR).
// connect-src 'none' means the page cannot fetch/XHR/WebSocket/beacon anywhere, so mailbox data can't be sent.
// Keep this string identical to the Content-Security-Policy line in public/_headers.
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

const DESCRIPTION =
  'Graduating? See when your school email and files shut off and find the accounts tied to your school email. Runs entirely on your device.';
const TITLE = 'AlumShift · leave school without losing your accounts';

function siteMeta(): Plugin {
  return {
    name: 'site-meta',
    apply: 'build',
    transformIndexHtml(html) {
      const tags = [
        `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
        `<link rel="canonical" href="${SITE_URL}/" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="AlumShift" />`,
        `<meta property="og:title" content="${TITLE}" />`,
        `<meta property="og:description" content="${DESCRIPTION}" />`,
        `<meta property="og:url" content="${SITE_URL}/" />`,
        `<meta property="og:image" content="${SITE_URL}/icon-512.png" />`,
        `<meta name="twitter:card" content="summary" />`,
        `<meta name="twitter:title" content="${TITLE}" />`,
        `<meta name="twitter:description" content="${DESCRIPTION}" />`,
        `<meta name="twitter:image" content="${SITE_URL}/icon-512.png" />`,
      ].join('\n    ');
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${tags}`);
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          `  <url>\n    <loc>${SITE_URL}/</loc>\n  </url>\n` +
          `</urlset>\n`,
      });
    },
  };
}

// Generates sw.js with the exact list of built files so the app works offline after the first visit.
function serviceWorker(): Plugin {
  return {
    name: 'gen-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const shell = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/fonts/SourceSansPro-Regular.woff2', '/fonts/SourceSansPro-Semibold.woff2', '/fonts/SourceSansPro-Bold.woff2', '/fonts/SourceSansPro-It.woff2', '/fonts/SourceSerifPro-Regular.woff2', '/fonts/SourceSerifPro-Semibold.woff2', '/fonts/SourceSerifPro-Bold.woff2', ...files.map((f) => '/' + f)];
      const version = Date.now().toString(36);
      const src = `// Generated at build. Caches only this app's own files. Never touches user data.
const CACHE = 'shell-${version}';
const SHELL = ${JSON.stringify([...new Set(shell)])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('/index.html', { ignoreVary: true }).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreVary: true }).then((r) => r || fetch(req)));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  // Root-relative assets so SPA path fallbacks (e.g. /sources) still load JS/CSS.
  base: '/',
  plugins: [react(), siteMeta(), serviceWorker()],
  worker: { format: 'es' },
  // The school database (~120 schools with quotes) is bundled on purpose so nothing is fetched at runtime.
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 1000 },
  preview: { host: '0.0.0.0', port: 3300, strictPort: true },
});
