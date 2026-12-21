/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF5F4',
          100: '#D8EAE8',
          200: '#B4D4D1',
          500: '#146F6F',
          600: '#0F5C5C',
          700: '#0B4646',
          800: '#083434',
          900: '#062626',
        },
        paper: {
          base: '#F7F4EE',
          card: '#FDFBF7',
          raised: '#EFE9DF',
          border: 'rgba(31, 27, 22, 0.10)',
          rule: 'rgba(31, 27, 22, 0.18)',
        },
        ink: {
          primary: '#1F1B16',
          secondary: '#5E554A',
          muted: '#6F665B',
        },
        saffron: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          500: '#D97706',
          600: '#B45309',
          700: '#92400E',
        },
        surface: {
          base: '#F7F4EE',
          card: '#FDFBF7',
          muted: '#EFE9DF',
          border: 'rgba(31, 27, 22, 0.10)',
        },
      },
      fontFamily: {
        sans: [
          '"Instrument Sans"',
          '"Noto Sans Devanagari"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      transitionTimingFunction: {
        passbook: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
