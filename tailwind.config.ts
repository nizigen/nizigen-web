import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        shellBg: "#f8f8fc",
        cardBg: "#ffffff",
        primary: "#5a67d8",
        accent: "#f5b3c7",
        ink: "#1f2937",
      },
      borderRadius: {
        card: "16px",
      },
      boxShadow: {
        card: "0 8px 24px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
