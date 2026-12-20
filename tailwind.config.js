/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF7F7',
          100: '#D4ECEC',
          200: '#A9D9D9',
          500: '#167A7A',
          600: '#0F5C5C',
          700: '#0B4646',
          800: '#083535',
          900: '#062626',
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
          base: '#F8F6F1',
          card: '#FFFFFF',
          muted: '#F1EDE4',
          border: '#E2DDD2',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
