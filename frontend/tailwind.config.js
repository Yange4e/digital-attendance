/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#050505',
        brand: { DEFAULT: '#548CFF', 50: 'rgba(84,140,255,.07)', 100: 'rgba(84,140,255,.12)', 200: 'rgba(84,140,255,.2)', 300: 'rgba(84,140,255,.32)', 400: '#548CFF', 500: '#548CFF', 600: '#548CFF', 700: '#548CFF', 800: '#548CFF', 900: '#548CFF' },
        paper: '#FFFFFF',
        ok: '#548CFF', warn: '#050505', bad: '#050505',
      },
      fontFamily: {
        sans: ['"PT Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['"PT Serif"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glass: '0 18px 55px rgba(5,5,5,.08), inset 0 1px 0 rgba(255,255,255,.92)',
        glow: '0 7px 24px rgba(84,140,255,.26)',
      },
    },
  },
  plugins: [],
};
