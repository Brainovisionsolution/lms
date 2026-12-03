/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bov: {
          sky: '#0ea5e9',
          skyLight: '#e0f2fe',
          skyDark: '#0284c7',
          blue: '#2563eb',
          blueDark: '#1d4ed8',
          navy: '#0369a1',
          surface: '#f0f9ff',
          card: '#ffffff',
          slate: '#334155',
          muted: '#64748b'
        }
      },
      fontFamily: {
        sans: ['Cambria', 'Georgia', 'Times New Roman', 'serif'],
        serif: ['Cambria', 'Georgia', 'Times New Roman', 'serif'],
        body: ['Cambria', 'Georgia', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        'bov-sky': '0 10px 30px -10px rgba(14, 165, 233, 0.25)',
        'bov-blue': '0 10px 30px -10px rgba(37, 99, 235, 0.25)',
      }
    },
  },
  plugins: [],
}
