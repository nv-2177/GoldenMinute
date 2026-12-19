/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
      colors: {
        canvas: '#FAF8F5',
        sage: '#DCEBE0',
        powder: '#DDEAF6',
        blush: '#F8E1DE',
        butter: '#FBF0CC',
        lavender: '#E8E3F4',
        ink: '#2B3340',
        muted: '#5B6575',
        tealbtn: '#3E7C78',
        borderSoft: '#E7E2DA',
      },
      boxShadow: {
        card: '0 1px 3px rgba(43, 51, 64, 0.04), 0 1px 2px rgba(43, 51, 64, 0.03)',
      },
    },
  },
  plugins: [],
};
