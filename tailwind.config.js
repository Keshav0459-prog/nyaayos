/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'canvas': '#F7F7F4',
        'surface': '#FFFFFF',
        'surface-subtle': '#F0F4F2',
        'surface-high': '#E2ECE7',
        'surface-border': '#E4E6E1',
        'text-primary': '#182321',
        'text-secondary': '#68716D',
        'brand-primary': '#245D51',
        'brand-dark': '#02453A',
        'brand-secondary': '#397C6B',
        'brand-light': '#E8F0EB',
        'accent-warm': '#C38A53',
        'accent-warm-light': '#F8F1EB',
        'status-success': '#2E7D32',
        'status-success-bg': '#E8F5E9',
        'status-warning': '#B76E00',
        'status-warning-bg': '#FFF3E0',
        'status-danger': '#BA1A1A',
        'status-danger-bg': '#FFDAD6'
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif']
      }
    },
  },
  plugins: [],
}

