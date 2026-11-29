// Writes sitemap.xml, robots.txt, CNAME (if CUSTOM_DOMAIN is set) and a .nojekyll
// marker into dist/ after `vite build`. Runs automatically via `npm run build`.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const env = { ...process.env };
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2];
  }
}
const site = (env.VITE_SITE_URL || 'https://www.paperfern.in').replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>\n</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
writeFileSync('dist/.nojekyll', '');
if (env.CUSTOM_DOMAIN) writeFileSync('dist/CNAME', env.CUSTOM_DOMAIN.trim() + '\n');
console.log(`postbuild: sitemap/robots for ${site}${env.CUSTOM_DOMAIN ? `, CNAME ${env.CUSTOM_DOMAIN}` : ''}`);
