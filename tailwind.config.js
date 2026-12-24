/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        ink: {
          900: '#0F172A',
          700: '#334155',
          500: '#64748B',
          300: '#CBD5E1',
        },
        surface: {
          50: '#FAF9F7',
          100: '#F4F2EE',
        },
        brand: {
          600: '#1D4ED8',
          700: '#1E40AF',
          50: '#EFF6FF',
        },
      },
    },
  },
  plugins: [],
};