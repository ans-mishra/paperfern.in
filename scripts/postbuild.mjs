// Writes sitemap.xml, robots.txt, 404.html, CNAME (if CUSTOM_DOMAIN is set) and a .nojekyll
// marker into dist/ after `vite build`. Runs automatically via `npm run build`.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const env = { ...process.env };
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2];
  }
}
let site = (env.VITE_SITE_URL || 'https://paperfern.in').replace(/\/+$/, '');
if (/^http:\/\/(?!localhost|127\.)/.test(site)) site = site.replace(/^http:/, 'https:'); // same rule as vite.config.ts
const today = new Date().toISOString().slice(0, 10);
const base = (env.BASE_PATH || '/').replace(/\/?$/, '/');

writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${site}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
    <image:image><image:loc>${site}/og-image.jpg</image:loc></image:image>
    <image:image><image:loc>${site}/brand/paperfern-logo-green.png</image:loc></image:image>
  </url>
</urlset>
`,
);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);

// GitHub Pages serves 404.html for unknown paths: a small branded page that links home.
writeFileSync(
  'dist/404.html',
  `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found — Paperfern Packaging</title><meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F7F6F2;color:#1D1E1C;font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:1.5rem}
img{width:180px;height:auto}h1{font:400 2.4rem/1.1 Georgia,serif;margin:2rem 0 .5rem}a{display:inline-block;margin-top:1.5rem;background:#1B3A2B;color:#fff;padding:.85rem 1.6rem;border-radius:999px;text-decoration:none}</style>
</head><body><main><img src="${base}brand/paperfern-logo-green.svg" alt="Paperfern"><h1>Page not found</h1>
<p>The page you were looking for has moved or doesn’t exist.</p><a href="${base}">Go to the Paperfern home page</a></main></body></html>
`,
);
writeFileSync('dist/.nojekyll', '');
if (env.CUSTOM_DOMAIN) writeFileSync('dist/CNAME', env.CUSTOM_DOMAIN.trim() + '\n');
console.log(`postbuild: sitemap/robots for ${site}${env.CUSTOM_DOMAIN ? `, CNAME ${env.CUSTOM_DOMAIN}` : ''}`);
