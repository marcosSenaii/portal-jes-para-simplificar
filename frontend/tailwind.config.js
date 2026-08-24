/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta inicial do Portal JES — Azul / Verde Ciano.
        // Será refinada e documentada com o token system completo na Sprint 1.
        primary: {
          50: '#eaf1ff',
          100: '#d1e0ff',
          200: '#a3c1ff',
          300: '#6f9dff',
          400: '#3d78ff',
          500: '#1355d8', // azul principal
          600: '#0e42ad',
          700: '#0a3384',
          800: '#08265f',
          900: '#061a42',
        },
        accent: {
          50: '#e6fffa',
          100: '#b8fff0',
          200: '#7cffe3',
          300: '#3df0d1',
          400: '#17d9bb', // verde ciano principal
          500: '#0fb8a0',
          600: '#0b9483',
          700: '#087267',
          800: '#06544c',
          900: '#043a34',
        },
        surface: {
          light: '#f7f9fc',
          dark: '#0b1220', // fundo azulado no modo escuro
          'dark-elevated': '#111b30',
        },
        ink: {
          950: '#060b16', // base do hero / faixas escuras (mesmo no tema claro)
        },
        gold: {
          400: '#f2b705', // acento de troféu / MVP — uso pontual
          500: '#d99e00',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        soft: '0 4px 20px rgba(11, 18, 32, 0.08)',
        'soft-dark': '0 4px 20px rgba(0, 0, 0, 0.35)',
        glow: '0 0 0 1px rgba(23, 217, 187, 0.4), 0 8px 30px rgba(23, 217, 187, 0.15)',
      },
      backgroundImage: {
        'hero-grid':
          'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },
      keyframes: {
        pulseLive: {
          '0%, 100%': { opacity: 1, transform: 'scale(1)' },
          '50%': { opacity: 0.5, transform: 'scale(0.85)' },
        },
        rise: {
          '0%': { opacity: 0, transform: 'translateY(12px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        'pulse-live': 'pulseLive 1.6s ease-in-out infinite',
        rise: 'rise 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};
