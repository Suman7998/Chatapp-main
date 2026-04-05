/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["'DM Sans'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        display: ["'Clash Display'", "sans-serif"],
      },
      colors: {
        surface: {
          900: "#0d0f14",
          800: "#13161e",
          700: "#1a1e29",
          600: "#222739",
          500: "#2c3347",
          400: "#3d4560",
        },
        accent: {
          DEFAULT: "#7c6af7",
          hover: "#9585f9",
          muted: "#7c6af720",
        },
        brand: {
          teal: "#2dd4bf",
          pink: "#f472b6",
          amber: "#fbbf24",
        },
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-out",
        "slide-up": "slideUp 0.25s ease-out",
        "slide-in-right": "slideInRight 0.25s ease-out",
        "bounce-dot": "bounceDot 1.2s infinite",
        "pulse-ring": "pulseRing 2s ease-out infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        slideUp: {
          from: { opacity: 0, transform: "translateY(12px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        slideInRight: {
          from: { opacity: 0, transform: "translateX(20px)" },
          to: { opacity: 1, transform: "translateX(0)" },
        },
        bounceDot: {
          "0%, 80%, 100%": { transform: "scale(0.6)", opacity: 0.4 },
          "40%": { transform: "scale(1)", opacity: 1 },
        },
        pulseRing: {
          "0%": { transform: "scale(0.85)", opacity: 1 },
          "70%": { transform: "scale(1.3)", opacity: 0 },
          "100%": { transform: "scale(0.85)", opacity: 0 },
        },
      },
    },
  },
  plugins: [],
};
