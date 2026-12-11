import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1440px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'var(--color-bg)',
        foreground: 'var(--color-fg)',
        primary: {
          DEFAULT: 'rgb(var(--theme-primary) / <alpha-value>)',
          foreground: '#FFFFFF',
          50: '#F7F5F3',
          100: '#EFEBE7',
          200: '#DFD7CF',
          300: '#C7B8AA',
          400: '#A4907F',
          500: '#8A7363',
          600: '#6A5446',
          700: '#544136',
          800: '#3F3128',
          900: '#2B211C',
        },
        secondary: {
          DEFAULT: 'rgb(var(--theme-secondary) / <alpha-value>)',
          foreground: '#FFFFFF',
          50: '#FBF8F0',
          100: '#F5ECCF',
          200: '#EDDC9E',
          300: '#E1C769',
          400: '#CFAC42',
          500: '#B8924A',
          600: '#997334',
          700: '#755427',
          800: '#563D20',
          900: '#3D2A18',
        },
        cream: {
          DEFAULT: 'rgb(var(--theme-cream) / <alpha-value>)',
          light: '#FAF6EE',
          dark: '#E8DCC9',
        },
        espresso: {
          DEFAULT: 'rgb(var(--theme-espresso) / <alpha-value>)',
          light: '#3C2F28',
          dark: '#1C1512',
        },
        blush: {
          DEFAULT: 'rgb(var(--theme-blush) / <alpha-value>)',
          light: '#F3E8DF',
          dark: '#D8BCAF',
        },
        gold: {
          DEFAULT: 'rgb(var(--theme-secondary) / <alpha-value>)',
          bright: 'var(--gold-bright)',
          400: '#E6C687',
          500: '#B8924A',
          600: '#997334',
        },
        surface: {
          DEFAULT: 'var(--surface)',
          raised: 'var(--surface-raised)',
          sunken: 'var(--surface-sunken)',
        },
        ink: {
          DEFAULT: 'var(--ink)',
          muted: 'var(--ink-muted)',
          soft: 'var(--ink-soft)',
        },
        crimson: 'var(--crimson)',
        line: 'rgb(var(--line) / <alpha-value>)',
        // Retail storefront palette; values in globals.css (:root and .dark).
        rt: {
          text: 'rgb(var(--rt-text) / <alpha-value>)',
          price: 'rgb(var(--rt-price) / <alpha-value>)',
          btn: 'rgb(var(--rt-btn) / <alpha-value>)',
          'btn-hover': 'rgb(var(--rt-btn-hover) / <alpha-value>)',
          'btn-text': 'rgb(var(--rt-btn-text) / <alpha-value>)',
          announce: 'rgb(var(--rt-announce) / <alpha-value>)',
          badge: 'rgb(var(--rt-badge) / <alpha-value>)',
          save: 'rgb(var(--rt-save) / <alpha-value>)',
          bubble: 'rgb(var(--rt-bubble) / <alpha-value>)',
          muted: 'rgb(var(--rt-muted) / <alpha-value>)',
          soft: 'rgb(var(--rt-soft) / <alpha-value>)',
          bg: 'rgb(var(--rt-bg) / <alpha-value>)',
        },
        hairline: 'var(--hairline)',
      },
      maxWidth: {
        content: 'var(--content-max)',
      },
      fontSize: {
        display: ['var(--fs-display)', { lineHeight: '0.98', letterSpacing: '-0.025em' }],
        h2: ['var(--fs-h2)', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        eyebrow: ['var(--fs-eyebrow)', { lineHeight: '1', letterSpacing: '0.24em' }],
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      transitionDuration: {
        fast: '160ms',
        base: '320ms',
        slow: '600ms',
      },
      zIndex: {
        header: '40',
        overlay: '60',
        modal: '70',
        toast: '80',
      },
      fontFamily: {
        serif: ['var(--font-heading)', 'Playfair Display', 'Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['var(--font-body)', 'Jost', 'Inter', 'sans-serif'],
        script: ['var(--font-script)', 'Great Vibes', 'cursive'],
      },
      boxShadow: {
        'luxury': '0 20px 40px -15px rgba(43, 33, 28, 0.08), 0 0 20px -5px rgba(184, 146, 74, 0.12)',
        'luxury-dark': '0 20px 50px -10px rgba(0, 0, 0, 0.5), 0 0 25px -5px rgba(184, 146, 74, 0.25)',
        'gold-glow': '0 0 25px rgba(184, 146, 74, 0.35)',
        'glass': '0 8px 32px 0 rgba(106, 84, 70, 0.12)',
        card: 'var(--shadow-card)',
        float: 'var(--shadow-float)',
        gold: 'var(--shadow-gold)',
      },
      borderRadius: {
        brand: 'var(--radius, 0.75rem)',
      },
      keyframes: {
        'cloth-wave': {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-10px) rotate(1deg)' },
        },
        'shimmer': {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-subtle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
      animation: {
        'cloth-wave': 'cloth-wave 6s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s infinite',
        'pulse-subtle': 'pulse-subtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;

