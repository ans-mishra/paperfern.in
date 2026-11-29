import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH lets the same build run at a domain root ("/") or a GitHub Pages
// project path ("/repo-name/"). Set it in .env or the CI workflow.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // index.html uses %VITE_SITE_URL%; make sure it always resolves.
  if (!env.VITE_SITE_URL) process.env.VITE_SITE_URL = 'https://www.paperfern.in';
  // Colour theme for light surfaces: 'pearl' (default) or 'ivory' (original). See src/index.css.
  if (!env.VITE_THEME) process.env.VITE_THEME = 'pearl';
  // Font set: 'instrument' (default) or 'classic' (Fraunces + Inter). See src/lib/fonts.ts.
  if (!env.VITE_FONTS) process.env.VITE_FONTS = 'instrument';
  return {
    base: env.BASE_PATH || '/',
    plugins: [react()],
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
