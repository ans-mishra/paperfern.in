import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fern: { 950: '#0E1F17', 900: '#14291F', 800: '#1B3A2B', 700: '#24503A', 600: '#2F6649', 500: '#3F7F5C', 300: '#8DB79A', 100: '#DCE9DF' },
        kraft: { 900: '#5A3D22', 800: '#6E4C2C', 700: '#8A5F36', 600: '#A67845', 500: '#BE8F5A', 400: '#CFA674', 300: '#DEBF94', 100: '#F1E3CC' },
        // Light surfaces come from the active theme (see THEMES in src/index.css).
        ivory: {
          DEFAULT: 'rgb(var(--ivory) / <alpha-value>)',
          50: 'rgb(var(--ivory-50) / <alpha-value>)',
          200: 'rgb(var(--ivory-200) / <alpha-value>)',
          300: 'rgb(var(--ivory-300) / <alpha-value>)',
        },
        charcoal: { DEFAULT: '#1D1E1C', 800: '#2A2B28', 700: '#3A3B37', 500: '#5E5F59', 400: '#7D7E77' },
        danger: '#9B2C1F',
      },
      fontFamily: {
        // Families come from the active font set (FONT SETS in src/index.css, VITE_FONTS).
        display: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: { label: '0.18em' },

    },
  },
  plugins: [
    // Height-based variants. Defined as variants, not `screens`, because raw
    // screens would disable Tailwind's max-* breakpoint variants.
    plugin(({ addVariant }) => {
      addVariant('short', '@media (max-height: 640px) and (orientation: portrait)'); // iPhone SE-size phones
      addVariant('lphone', '@media (max-height: 500px) and (orientation: landscape)'); // phones held sideways
    }),
  ],
} satisfies Config;
