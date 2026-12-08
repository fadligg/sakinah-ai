import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sakinah: {
          sageBg: "#E6F0EC",
          skyBg: "#E3EEF5",
          creamBg: "#F9F6F0",
          orbEmerald: "#A3C9B8",
          orbGold: "#E8D5B5",
          emerald: "#2C6E58",
          emeraldDark: "#215443",
          gold: "#C5A059",
          ink: "#1E2D2A",
          muted: "#4A5D58",
          // Semantic aliases preserved for compatibility
          forest: "#2C6E58",
          forestDark: "#215443",
          cream: "#F9F6F0",
          sand: "#E6F0EC",
          sage: "#A3C9B8",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        serif: ['"Playfair Display"', "Georgia", "serif"],
        display: ['"Playfair Display"', "Georgia", "serif"],
        arabic: ['"Amiri"', "Georgia", "serif"],
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(31, 38, 135, 0.05)",
        "glass-hover": "0 14px 40px 0 rgba(31, 38, 135, 0.08)",
        "emerald-glow": "0 10px 28px -6px rgba(44, 110, 88, 0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
