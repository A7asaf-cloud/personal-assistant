import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#080810",
        surface: "#161625",
        accent: "#7c6fff",
      },
      maxWidth: {
        app: "430px",
      },
      boxShadow: {
        glow: "0 0 12px rgba(124, 111, 255, 0.45)",
        "glow-sm": "0 0 8px rgba(124, 111, 255, 0.35)",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 8px rgba(124, 111, 255, 0.5)" },
          "50%": { opacity: "0.65", boxShadow: "0 0 14px rgba(124, 111, 255, 0.85)" },
        },
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "pulse-glow": "pulseGlow 2.2s ease-in-out infinite",
        "fade-in": "fadeIn 0.35s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
