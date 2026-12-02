/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#14213D', soft: '#5B6577', line: '#E2E6EC' },
        paper: '#F3F5F7',
        brand: { 50: '#E7F4F0', 100: '#C9E7DF', DEFAULT: '#0E7C66', 700: '#0A5E4D' },
      },
    },
  },
  plugins: [],
};
