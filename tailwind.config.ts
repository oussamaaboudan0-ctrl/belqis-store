import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: '#B8924A', light: '#D9B96E', dark: '#8C6B2C' },
        ink: { DEFAULT: '#0B0B0B', soft: '#1C1C1C', muted: '#6B6760' },
        cream: { 50: '#FBF9F5', 100: '#F5F0E6', 200: '#E9E0CE' },
        sale: '#C8102E',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'var(--font-arabic)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: {
        'fade-up': 'fadeUp .7s ease-out both',
        'fade-in': 'fadeIn .4s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
