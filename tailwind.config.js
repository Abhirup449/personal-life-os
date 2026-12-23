/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Tactile Product Showcase Semantic Tokens
        surface: {
          canvas: 'var(--bg-primary)',
          elevated: 'var(--bg-elevated)',
          subtle: 'var(--bg-subtle)',
          glass: 'var(--bg-glass)',
        },
        ink: {
          primary: 'var(--text-primary)',
          body: 'var(--text-body)',
          muted: 'var(--text-muted)',
          faint: 'var(--text-faint)',
        },
        hairline: {
          DEFAULT: 'var(--border-hairline)',
          strong: 'var(--border-strong)',
          specular: 'var(--border-specular)',
          accent: 'var(--accent-border)',
        },
        accent: {
          DEFAULT: 'var(--accent-primary)',
          contrast: 'var(--accent-contrast)',
          soft: 'var(--accent-soft)',
          border: 'var(--accent-border)',
        },
        status: {
          positive: 'var(--status-positive)',
          warning: 'var(--status-warning)',
          negative: 'var(--status-negative)',
        },

        // Unified Aliases for Backwards Compatibility
        obsidian: {
          canvas: 'var(--bg-primary)',
          surface: 'var(--bg-elevated)',
          elevated: 'var(--bg-subtle)',
          glass: 'var(--bg-glass)',
          border: 'var(--border-strong)',
          'border-subtle': 'var(--border-hairline)',
          'border-active': 'var(--accent-border)',
        },
        content: {
          high: 'var(--text-primary)',
          body: 'var(--text-body)',
          muted: 'var(--text-muted)',
          faint: 'var(--text-faint)',
        },
        telemetry: {
          mint: 'var(--accent-primary)',
          cyan: 'var(--accent-primary)',
          rose: 'var(--status-negative)',
          amber: 'var(--status-warning)',
          sky: 'var(--accent-primary)',
        },
        dark: {
          bg: 'var(--bg-primary)',
          surface: 'var(--bg-elevated)',
          card: 'var(--bg-subtle)',
          cardHover: 'var(--bg-hover)',
          border: 'var(--border-strong)',
          borderSubtle: 'var(--border-hairline)',
          muted: 'var(--text-muted)',
          text: 'var(--text-primary)',
        },
        brand: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: 'var(--accent-primary)',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          accent: 'var(--accent-primary)',
          mint: 'var(--accent-primary)',
          cyan: 'var(--accent-primary)',
          blue: 'var(--accent-primary)',
          dark: 'var(--accent-contrast)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        'hero': ['clamp(1.85rem, 3.2vw, 2.85rem)', { lineHeight: '1.08', letterSpacing: '-0.03em' }],
        'section': ['clamp(1.25rem, 2vw, 1.75rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
      },
      boxShadow: {
        'tactile': 'inset 0 1px 0 var(--border-specular), 0 12px 32px -12px rgba(0, 0, 0, 0.55)',
        'bento-card': 'inset 0 1px 0 var(--border-specular), 0 8px 24px -10px rgba(0, 0, 0, 0.45)',
        'glow-brand': '0 0 24px -6px var(--accent-soft)',
        'glow-mint': '0 0 20px -6px var(--accent-soft)',
        'glow-sm': '0 0 12px -4px var(--accent-soft)',
        'glow-cyan': '0 0 20px -6px var(--accent-soft)',
        'glow-rose': '0 0 20px -6px rgba(251, 113, 133, 0.25)',
        'card': 'inset 0 1px 0 var(--border-specular), 0 10px 30px -12px rgba(0, 0, 0, 0.45)',
        'hero': '0 14px 34px -10px var(--accent-soft)',
      },
      transitionTimingFunction: {
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
        spring: 'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring-snappy': 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        'spring-smooth': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        'spring-bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        springModalIn: {
          '0%': { opacity: '0', transform: 'scale(0.965) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        springFadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        springPopoverIn: {
          '0%': { opacity: '0', transform: 'scale(0.97) translateY(-6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        springCheckPop: {
          '0%': { transform: 'scale(0.8)' },
          '60%': { transform: 'scale(1.14)' },
          '100%': { transform: 'scale(1)' },
        },
        telemetryPulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.9)' },
        },
      },
      animation: {
        'spring-modal': 'springModalIn 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'spring-fade': 'springFadeIn 180ms ease forwards',
        'spring-popover': 'springPopoverIn 180ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'spring-pop': 'springCheckPop 240ms cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
        'telemetry-pulse': 'telemetryPulse 2.4s cubic-bezier(0.2, 0.8, 0.2, 1) infinite',
      },
    },
  },
  plugins: [],
};
