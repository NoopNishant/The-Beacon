/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-elevated': 'rgb(var(--c-surface-elevated) / <alpha-value>)',
        'border-subtle': 'rgb(var(--c-border-subtle) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--c-ink-muted) / <alpha-value>)',
        'beacon-accent': 'rgb(var(--c-beacon-accent) / <alpha-value>)',
        'beacon-glow': 'rgb(var(--c-beacon-glow) / <alpha-value>)',
        'pastel-red': 'rgb(var(--c-pastel-red) / <alpha-value>)',
        'pastel-green': 'rgb(var(--c-pastel-green) / <alpha-value>)',
        'pastel-yellow': 'rgb(var(--c-pastel-yellow) / <alpha-value>)',
        'pastel-beige': 'rgb(var(--c-pastel-beige) / <alpha-value>)',
        'highlight-gold': 'var(--c-highlight-gold)',
        'highlight-clay': 'var(--c-highlight-clay)',
        'highlight-sage': 'var(--c-highlight-sage)',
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
        editorial: '3px 4px 0px var(--c-sketch-shadow), 0 8px 24px -6px rgba(36, 30, 27, 0.08)',
        dock: '4px 5px 0px var(--c-sketch-shadow), 0 12px 36px -8px rgba(36, 30, 27, 0.16)',
        sketch: '3px 4px 0px var(--c-sketch-shadow)',
        'sketch-sm': '2px 2.5px 0px var(--c-sketch-shadow)',
      },
    },
  },
  plugins: [],
};
