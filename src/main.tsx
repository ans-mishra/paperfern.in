import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fraunces with its optical-size axis: crisp high-contrast cuts at display sizes.
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/inter';
// Current set (Instrument Serif + Geist). Both sets are declared; browsers only download the faces in use.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/geist';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './index.css';
import App from './App';
import { quality } from './lib/quality';
import './lib/fonts';

quality();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
// Text renders straight away; 3D canvases wait for fonts on their own (see lib/fonts).
requestAnimationFrame(() => {
  document.getElementById('boot')?.classList.add('is-done');
  setTimeout(() => document.getElementById('boot')?.remove(), 500);
});
