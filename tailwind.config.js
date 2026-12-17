/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Cifras y titulares del diseño nuevo. Todavía ninguna clase `font-cond` la usa.
      fontFamily: {
        cond: ["'Barlow Condensed'", "'Arial Narrow'", 'system-ui', 'sans-serif'],
      },
      colors: {
        // Paleta Grafito del rediseño (Fase 3). Colores fijos: en el diseño nuevo el acento no es elegible.
        // Ninguna clase los usa todavía (Tailwind solo emite lo que se usa), así que el CSS no cambia.
        'ic-bg': '#101215', 'ic-surface': '#1A1D22', 'ic-line': '#2C3036',
        'ic-text': '#EDEFF2', 'ic-muted': '#9AA0A8', 'ic-faint': '#646A72',
        volt: '#C8F031', 'on-volt': '#101215', 'ic-cyan': '#4FD8E8',
        // Escala de intensidad
        'int-red': '#D7262B', 'int-blue': '#2563C9', 'int-yellow': '#E8B10E', 'int-green': '#2E9E4F',
        accent: {
          50: "rgb(var(--accent-50) / <alpha-value>)",
          400: "rgb(var(--accent-400) / <alpha-value>)",
          500: "rgb(var(--accent-500) / <alpha-value>)",
          600: "rgb(var(--accent-600) / <alpha-value>)",
          700: "rgb(var(--accent-700) / <alpha-value>)",
          900: "rgb(var(--accent-900) / <alpha-value>)",
        },
      },
    },
  },
  plugins: [],
}