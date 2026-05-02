/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Space Grotesk'", "ui-sans-serif", "system-ui"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
        sans: ["'Inter'", "ui-sans-serif", "system-ui"],
      },
      colors: {
        ink: {
          950: "#07090d",
          900: "#0b0f15",
          800: "#11161f",
          700: "#1a212d",
          600: "#28303e",
        },
        ops: {
          DEFAULT: "#22d3ee",
          glow: "rgba(34, 211, 238, 0.35)",
        },
        hr: {
          DEFAULT: "#a78bfa",
          glow: "rgba(167, 139, 250, 0.35)",
        },
        accent: "#f59e0b",
      },
      animation: {
        "pulse-slow": "pulse 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-up": "fadeUp 0.4s ease-out forwards",
        flow: "flow 1.6s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        flow: {
          "0%": { "stroke-dashoffset": "24" },
          "100%": { "stroke-dashoffset": "0" },
        },
      },
    },
  },
  plugins: [],
};
