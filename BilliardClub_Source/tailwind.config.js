/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: "#2a0002",
        "primary-container": "#4a0e0e",
        secondary: "#735c00",
        "secondary-container": "#fed65b",
        "secondary-fixed": "#ffe088",
        "secondary-fixed-dim": "#e9c349",
        tertiary: "#011308",
        "tertiary-container": "#14291b",
        surface: "#fbfbe2",
        "surface-container": "#efefd7",
        "surface-variant": "#e4e4cc",
        "on-surface": "#1b1d0e",
        "on-primary": "#ffffff",
        "on-secondary": "#ffffff",
        outline: "#877270",
        "outline-variant": "#dac1bf",
      },
      fontFamily: {
        headline: ["Playfair Display", "serif"],
        body: ["Montserrat", "sans-serif"],
      },
    },
  },
  plugins: [],
}
