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
          forest: "#18312B",
          forestDark: "#11241F",
          cream: "#F7F4ED",
          sand: "#EFECE3",
          gold: "#C89B3C",
          sage: "#DCE3DF",
          ink: "#162621",
          muted: "#53645E",
        },
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        arabic: ["Amiri", "Scheherazade New", "Traditional Arabic", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
