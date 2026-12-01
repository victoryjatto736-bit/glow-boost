import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#2A1220',
        plum: '#4A2038',
        blush: '#FFF6F8',
        petal: '#FCE1EA',
        soft: '#FFF0F5',
        line: '#F6D5E1',
        field: '#F0C9D8',
        rose: { DEFAULT: '#C2255C', dark: '#A01D4C', deep: '#8C1A47', light: '#F7A8C4' },
        muted: '#5A3848',
        sub: '#7A5566',
        mist: '#E8CBD7',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 30px 60px -30px rgba(176,34,90,0.35)',
        card: '0 1px 2px rgba(42,18,32,0.04), 0 8px 24px -12px rgba(176,34,90,0.15)',
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        fadeup: { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        marquee: 'marquee 30s linear infinite',
        float: 'float 6s ease-in-out infinite',
        fadeup: 'fadeup .5s ease-out both',
      },
    },
  },
  plugins: [],
};
export default config;
