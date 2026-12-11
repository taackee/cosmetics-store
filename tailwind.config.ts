import type { Config } from "tailwindcss";

// Design tokens — warm ivory, cream, blush, champagne, warm brown text.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: "#FBF8F3", 50: "#FDFBF8", 100: "#FBF8F3", 200: "#F6F1E9" },
        cream: { DEFAULT: "#F3EBDF", 300: "#EDE3D3", 400: "#E4D6C1" },
        blush: { DEFAULT: "#F4E4E1", 100: "#FAF1EF", 200: "#F4E4E1", 300: "#E9CFCA", 400: "#D9B1A9" },
        champagne: { DEFAULT: "#C9A97A", 300: "#DCC4A0", 400: "#C9A97A", 500: "#B18F5F", 600: "#8E7047" },
        cocoa: { DEFAULT: "#3B2F2A", 400: "#7A6A61", 500: "#5C4B43", 600: "#3B2F2A", 700: "#2A211D" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { eyebrow: "0.22em" },
      boxShadow: {
        soft: "0 1px 2px rgba(59,47,42,0.04), 0 8px 24px -12px rgba(59,47,42,0.12)",
        lift: "0 2px 4px rgba(59,47,42,0.04), 0 18px 40px -18px rgba(59,47,42,0.22)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "none" } },
        "slide-in": { "0%": { transform: "translateX(100%)" }, "100%": { transform: "none" } },
      },
      animation: {
        "fade-up": "fade-up .5s ease-out both",
        "slide-in": "slide-in .3s ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
