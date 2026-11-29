import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH lets the same build run at a domain root ("/") or a GitHub Pages
// project path ("/repo-name/"). Set it in .env or the CI workflow.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // index.html uses %VITE_SITE_URL%; make sure it always resolves.
  // Canonical address: always https and without a trailing slash (GitHub Pages reports http until HTTPS is enforced).
  let siteUrl = (env.VITE_SITE_URL || 'https://paperfern.in').replace(/\/+$/, '');
  if (/^http:\/\/(?!localhost|127\.)/.test(siteUrl)) siteUrl = siteUrl.replace(/^http:/, 'https:');
  process.env.VITE_SITE_URL = siteUrl;
  // Colour theme for light surfaces: 'pearl' (default) or 'ivory' (original). See src/index.css.
  if (!env.VITE_THEME) process.env.VITE_THEME = 'pearl';
  // Font set: 'instrument' (default) or 'classic' (Fraunces + Inter). See src/lib/fonts.ts.
  if (!env.VITE_FONTS) process.env.VITE_FONTS = 'instrument';
  // Logo: 'leaf' (default, brand/leaf/) or 'fern' (previous). See src/lib/brand.ts.
  if (!env.VITE_LOGO) process.env.VITE_LOGO = 'leaf';
  // Favicon follows the logo; the previous fern icon is kept only for VITE_LOGO=fern.
  process.env.VITE_FAVICON = (env.VITE_LOGO || process.env.VITE_LOGO) === 'fern' ? 'brand/previous/favicon-fern.svg' : 'favicon.svg';
  return {
    base: env.BASE_PATH || '/',
    plugins: [
      react(),
      {
        // Optional search-console ownership tags (Google, Bing) from env.
        name: 'site-verification',
        transformIndexHtml(html) {
          const tags = [
            env.VITE_GOOGLE_SITE_VERIFICATION && `<meta name="google-site-verification" content="${env.VITE_GOOGLE_SITE_VERIFICATION}" />`,
            env.VITE_BING_SITE_VERIFICATION && `<meta name="msvalidate.01" content="${env.VITE_BING_SITE_VERIFICATION}" />`,
          ].filter(Boolean);
          return html.replace('<!--SITE_VERIFICATION-->', tags.join('\n    '));
        },
      },
    ],
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            r3f: ['@react-three/fiber', '@react-three/drei'],
            motion: ['gsap', 'lenis'],
          },
        },
      },
    },
  };
});
