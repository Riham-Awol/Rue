/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: '#09090B',
          surface: '#141419',
          card: '#1C1C23',
          border: '#2A2A33',
          accent: '#E50914',
          'accent-hover': '#F6121D',
          gold: '#D4AF37',
          text: '#FFFFFF',
          muted: '#A1A1AA',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(229, 9, 20, 0.55)',
        card: '0 20px 40px -20px rgba(0,0,0,0.8)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { shimmer: 'shimmer 1.6s infinite' },
    },
  },
  plugins: [],
};
