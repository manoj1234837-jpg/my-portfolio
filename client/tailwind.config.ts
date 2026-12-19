import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        space: '#050816',
        panel: '#0B1220',
        cyan: {
          DEFAULT: '#00E5FF',
          glow: '#00E5FF',
        },
        purple: {
          neon: '#8B5CF6',
        },
        cyber: {
          blue: '#2563EB',
        },
        ice: '#F1F5F9',
        muted: '#94A3B8',
        digital: '#22C55E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 24px rgba(0, 229, 255, 0.25)',
        'glow-purple': '0 0 24px rgba(139, 92, 246, 0.25)',
        glass: '0 8px 32px rgba(2, 6, 23, 0.55)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.65' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 5s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
