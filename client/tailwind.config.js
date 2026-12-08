/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--color-bg) / <alpha-value>)',
        navy: 'rgb(var(--color-surface) / <alpha-value>)',
        'navy-2': 'rgb(var(--color-surface2) / <alpha-value>)',
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        'primary-light': 'rgb(var(--color-primary-light) / <alpha-value>)',
        'primary-dark': 'rgb(var(--color-primary-dark) / <alpha-value>)',
        gold: 'rgb(var(--color-primary) / <alpha-value>)',
        'gold-light': 'rgb(var(--color-primary-light) / <alpha-value>)',
        'gold-dark': 'rgb(var(--color-primary-dark) / <alpha-value>)',
        text: 'rgb(var(--color-text) / <alpha-value>)',
        muted: 'rgb(var(--color-muted) / <alpha-value>)',
        success: 'rgb(var(--color-success) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        ivory: 'rgb(var(--color-surface) / <alpha-value>)',
        blue: {
          50: 'rgb(var(--color-surface2) / <alpha-value>)',
          100: 'rgb(var(--color-surface2) / <alpha-value>)',
          200: 'rgb(var(--color-border) / <alpha-value>)',
          300: 'rgb(var(--color-border) / <alpha-value>)',
          400: 'rgb(var(--color-primary-light) / <alpha-value>)',
          500: 'rgb(var(--color-primary-light) / <alpha-value>)',
          600: 'rgb(var(--color-primary) / <alpha-value>)',
          700: 'rgb(var(--color-primary-dark) / <alpha-value>)',
          800: 'rgb(var(--color-primary-dark) / <alpha-value>)',
          900: 'rgb(var(--color-primary-dark) / <alpha-value>)',
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'Sora', '"Noto Sans Tamil"', 'sans-serif'],
        sans: ['var(--font-body)', 'Inter', '"Noto Sans Tamil"', 'sans-serif'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        btn: 'var(--radius-btn)',
        input: 'var(--radius-input)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'gold-glow': '0 0 0 1px rgb(var(--color-primary)), 0 12px 32px rgb(var(--color-primary) / 0.18)',
      },
      maxWidth: {
        content: '1200px',
      },
    },
  },
  plugins: [],
};
