/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#6633EC', hover: '#5524D9', light: '#F3EEFF', deep: '#4B1DB5' },
        brand: { purple: '#6633EC', indigo: '#372BD8', blue: '#1E3BEB', deep: '#1B1466' },
        heading: '#17172B',
        body: '#4A4A63',
        muted: '#74748A',
        canvas: '#F7F8FC',
        success: '#16A36A',
        warning: '#E9A23B',
        danger: '#DC4C4C',
      },
      fontFamily: { sans: ['"DM Sans"', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 2px rgba(23,23,43,0.04), 0 1px 3px rgba(23,23,43,0.06)',
        lift: '0 18px 40px -18px rgba(55,43,216,0.35)',
      },
      keyframes: {
        fadeUp: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        shake: { '10%,90%': { transform: 'translateX(-1px)' }, '20%,80%': { transform: 'translateX(2px)' }, '30%,50%,70%': { transform: 'translateX(-4px)' }, '40%,60%': { transform: 'translateX(4px)' } },
      },
      animation: { fadeUp: 'fadeUp .45s ease-out both', shake: 'shake .4s ease-in-out' },
    },
  },
  plugins: [],
};
