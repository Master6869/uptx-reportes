/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        uptx: {
          red: '#A7250D',
          'red-dark': '#8B1F0B',
          'red-light': '#FDF2F0',
          gold: '#C39D55',
          'gold-light': '#F9F5EB',
          carbon: '#282521',
          ivory: '#F7F5F1',
          border: '#E3DED5',
          surface: '#FFFFFF',
          muted: '#6E6B65',
        },
        estado: {
          recibido: '#5F6368',
          revision: '#D97706',
          atencion: '#2563EB',
          resuelto: '#059669',
          aprobada: '#16A34A',
          rechazada: '#DC2626',
          plazo: '#DC2626',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'uptx': '12px',
      },
      minHeight: {
        'btn': '48px',
      }
    },
  },
  plugins: [],
}
