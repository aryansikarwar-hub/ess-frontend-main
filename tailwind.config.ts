import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

/**
 * ESS Predictive Intelligence — design system configuration.
 *
 * All colour is expressed as CSS custom properties (HSL channels) declared in
 * `src/styles/tokens.css`, so the light and dark themes stay in lockstep and a
 * component never needs to know which theme is active.
 */
const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1600px' },
    },
    extend: {
      colors: {
        border: {
          DEFAULT: 'hsl(var(--border))',
          strong: 'hsl(var(--border-strong))',
        },
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        surface: {
          DEFAULT: 'hsl(var(--surface))',
          raised: 'hsl(var(--surface-raised))',
          sunken: 'hsl(var(--surface-sunken))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          soft: 'hsl(var(--primary-soft))',
          border: 'hsl(var(--primary-border))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--critical))',
          foreground: 'hsl(var(--critical-foreground))',
        },

        /* Domain semantics — never used decoratively. */
        healthy: {
          DEFAULT: 'hsl(var(--healthy))',
          foreground: 'hsl(var(--healthy-foreground))',
          soft: 'hsl(var(--healthy-soft))',
          border: 'hsl(var(--healthy-border))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
          soft: 'hsl(var(--warning-soft))',
          border: 'hsl(var(--warning-border))',
        },
        critical: {
          DEFAULT: 'hsl(var(--critical))',
          foreground: 'hsl(var(--critical-foreground))',
          soft: 'hsl(var(--critical-soft))',
          border: 'hsl(var(--critical-border))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))',
          foreground: 'hsl(var(--info-foreground))',
          soft: 'hsl(var(--info-soft))',
          border: 'hsl(var(--info-border))',
        },
        ai: {
          DEFAULT: 'hsl(var(--ai))',
          foreground: 'hsl(var(--ai-foreground))',
          soft: 'hsl(var(--ai-soft))',
          border: 'hsl(var(--ai-border))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar))',
          foreground: 'hsl(var(--sidebar-foreground))',
          muted: 'hsl(var(--sidebar-muted))',
          active: 'hsl(var(--sidebar-active))',
          'active-foreground': 'hsl(var(--sidebar-active-foreground))',
          border: 'hsl(var(--sidebar-border))',
        },
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
          6: 'hsl(var(--chart-6))',
        },
      },
      borderRadius: {
        lg: 'calc(var(--radius) + 2px)',
        md: 'var(--radius)',
        sm: 'calc(var(--radius) - 1px)',
      },
      fontFamily: {
        /* IBM Plex Sans, not Inter.
         *
         * Inter is the default "safe" interface face, and a technical product
         * wearing it looks like every template built this year. Plex was drawn
         * by IBM specifically for the point where people meet machines: squarer
         * terminals, a narrower lowercase, and a mono cut that shares its
         * skeleton — so an identifier set in Plex Mono sits inside a Plex Sans
         * sentence without the jump you get from mixing unrelated families. */
        sans: ['IBM Plex Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        /* Tightened one step across the board. This is a screen an engineer
         * reads for hours and compares values across — density is a feature,
         * and oversized headings just push the data below the fold. */
        '2xs': ['0.6875rem', { lineHeight: '0.9375rem', letterSpacing: '0.02em' }],
        xs: ['0.75rem', { lineHeight: '1.0625rem' }],
        sm: ['0.8125rem', { lineHeight: '1.1875rem' }],
        base: ['0.8125rem', { lineHeight: '1.25rem' }],
        md: ['0.875rem', { lineHeight: '1.3125rem' }],
        lg: ['0.9375rem', { lineHeight: '1.375rem' }],
        xl: ['1.0625rem', { lineHeight: '1.5rem', letterSpacing: '-0.011em' }],
        '2xl': ['1.25rem', { lineHeight: '1.625rem', letterSpacing: '-0.016em' }],
        '3xl': ['1.5rem', { lineHeight: '1.875rem', letterSpacing: '-0.021em' }],
        '4xl': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.024em' }],
        /* Metric readouts. Tight tracking and tabular figures so a row of six
         * tiles lines up on the decimal. */
        metric: ['1.5rem', { lineHeight: '1.75rem', letterSpacing: '-0.02em' }],
        'metric-lg': ['1.875rem', { lineHeight: '2.125rem', letterSpacing: '-0.025em' }],
      },
      spacing: {
        // 8px system, with 4px half-steps for dense table / control interiors.
        header: '3.5rem',
        sidebar: '15rem',
        'sidebar-collapsed': '3.75rem',
      },
      boxShadow: {
        /* Structure is carried by the hairline border, not by elevation. These
           exist only for surfaces that genuinely float above the page. */
        xs: 'none',
        sm: '0 1px 1px 0 hsl(var(--shadow-color) / 0.04)',
        md: '0 1px 2px 0 hsl(var(--shadow-color) / 0.05), 0 2px 8px -3px hsl(var(--shadow-color) / 0.07)',
        lg: '0 6px 20px -6px hsl(var(--shadow-color) / 0.13), 0 2px 5px -2px hsl(var(--shadow-color) / 0.07)',
        popover: '0 8px 28px -8px hsl(var(--shadow-color) / 0.20), 0 2px 6px -2px hsl(var(--shadow-color) / 0.09)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 hsl(var(--critical) / 0.45)' },
          '70%': { boxShadow: '0 0 0 6px hsl(var(--critical) / 0)' },
          '100%': { boxShadow: '0 0 0 0 hsl(var(--critical) / 0)' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(2px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.18s ease-out',
        'accordion-up': 'accordion-up 0.18s ease-out',
        shimmer: 'shimmer 1.6s infinite',
        'pulse-ring': 'pulse-ring 2s ease-out infinite',
        'fade-in': 'fade-in 0.18s ease-out',
      },
    },
  },
  plugins: [animate],
};

export default config;
