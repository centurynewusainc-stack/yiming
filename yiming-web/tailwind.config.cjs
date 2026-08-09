/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'brand-black': '#000000',
        'brand-white': '#FFFFFF',
        'brand-gray': '#CCCCCC',
        'brand-orange': '#FF9900',
        void: { 950: '#050507', 900: '#0A0A0E', 850: '#101018', 800: '#16161F', 750: '#1E1E2A' },
        lan: { 900: '#141B33', 700: '#22305C', 500: '#3D55A0', 300: '#7C8FD4', 100: '#C7D0F2' },
        xi: { 700: '#B36A00', 600: '#FF7A00', 500: '#FF9900', 400: '#FFAD33', 100: '#FFE9C7' },
      },
      fontFamily: {
        serif: ['Noto Serif SC', 'Songti SC', 'STSong', 'serif'],
      },
    },
  },
  plugins: [],
}
