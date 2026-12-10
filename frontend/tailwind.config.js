/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f1f7f4',
          100: '#dcebe3',
          200: '#bad7c8',
          300: '#8dbba5',
          400: '#5c9a7e',
          500: '#397c60',
          600: '#27624b',
          700: '#1f4e3c',
          800: '#193f31',
          900: '#153429',
        },
        tealcalm: {
          50: '#eff9f8',
          100: '#d7f0ee',
          200: '#b1e1dd',
          300: '#7fcac4',
          400: '#49aba5',
          500: '#2e8f8a',
          600: '#247270',
          700: '#205b5b',
        },
        warmwhite: '#fafaf7',
        sand: '#f2f0ea',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(21, 52, 41, 0.08)',
        card: '0 2px 16px -4px rgba(21, 52, 41, 0.06)',
      },
    },
  },
  plugins: [],
}
