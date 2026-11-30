/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F6F2EA',
        surface: '#EDE6D8',
        'surface-elevated': '#FAF7F2',
        'border-subtle': '#DDD3C2',
        ink: '#241E1B',
        'ink-muted': '#6B6056',
        'beacon-accent': '#C47347',
        'beacon-glow': '#D9A05B',
        'highlight-gold': 'rgba(243, 213, 141, 0.55)',
        'highlight-clay': 'rgba(232, 180, 160, 0.55)',
        'highlight-sage': 'rgba(197, 212, 184, 0.55)',
      },
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        editorial: '0 4px 24px -4px rgba(36, 30, 27, 0.06), 0 1px 4px -1px rgba(36, 30, 27, 0.04)',
        dock: '0 12px 36px -8px rgba(36, 30, 27, 0.14), 0 2px 8px -2px rgba(36, 30, 27, 0.06)',
      },
    },
  },
  plugins: [],
};
