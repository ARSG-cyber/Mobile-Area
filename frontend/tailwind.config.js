/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#08090D',
        charcoal: '#14151B',
        pearl: '#F5F5F7',
        muted: '#A0A0AA',
        lavender: {
          DEFAULT: '#A99AEF',
          soft: '#D6C8FF',
          deep: '#7E6CE0',
        },
        gain: '#42C98A',
        loss: '#F07878',
        navy: {
          950: '#08090D',
          900: '#0E1016',
          800: '#14151B',
          700: '#1E2029',
        },
        brand: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#D6C8FF',
          300: '#C4B5FD',
          400: '#A99AEF',
          500: '#8F7CE8',
          600: '#7661DB',
          700: '#5D48C4',
          800: '#49379E',
          900: '#2E2366',
        },
      },
      boxShadow: {
        card: '0 2px 10px rgba(8, 9, 13, 0.04), 0 1px 2px rgba(8, 9, 13, 0.03)',
        'card-hover': '0 20px 40px -15px rgba(8, 9, 13, 0.14), 0 4px 12px rgba(169, 154, 239, 0.12)',
        cinematic: '0 32px 64px -20px rgba(8, 9, 13, 0.75)',
        glass: '0 12px 32px rgba(8, 9, 13, 0.45)',
      },
      keyframes: {
        heroFloatIn: {
          '0%': { opacity: '0', transform: 'translateY(26px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        revealUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        ambientDrift: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-6px) rotate(0.6deg)' },
        },
      },
      animation: {
        'hero-in': 'heroFloatIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'reveal-up': 'revealUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'ambient-float': 'ambientDrift 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
