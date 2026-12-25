// Brand: AlumShift (alumshift.com not purchased). Change BRAND here and in public/manifest.webmanifest + index.html <title> (run `npm run build` after).
// Public origin is SITE_URL. Override at build time with VITE_SITE_URL (no trailing slash), e.g. VITE_SITE_URL=https://alumshift.com npm run build.
export const BRAND = {
  name: 'AlumShift',
  tagline: 'Leave school without losing your accounts or files.',
  storageKey: 'alumshift:v1',
} as const;

/** Public site origin, no trailing slash. Default is the current hosting subdomain. */
export const SITE_URL = String(import.meta.env.VITE_SITE_URL ?? 'https://alumshift.vexel.wtf').replace(/\/$/, '');

/** Public corrections inbox. Change this when moving to alumshift.com (e.g. corrections@alumshift.com). */
export const CORRECTIONS_EMAIL = 'corrections@vexel.wtf';

