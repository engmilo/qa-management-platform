import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#48a43f",
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#f5f7f9",
          foreground: "#4f6174",
        },
        muted: {
          DEFAULT: "#64748b",
          foreground: "#64748b",
        },
        // Canonical QA tokens — use these, not raw hex in pages
        qa: {
          primary: "#48a43f",
          primaryHover: "#3d8c36",
          primaryActive: "#32722b",
          // Blue used today for "+ New" list buttons — kept as legacy, migrate to qa.primary over time
          blue: "#3B82F6",
          blueHover: "#2563EB",
          blueDark: "#276fbf",
          pageBg: "#f5f7f9",
          pageBgDark: "#101622",
          cardBg: "#ffffff",
          cardBgDark: "#182232",
          cardBgDarkAlt: "#1a2639",
          border: "#d8dee4",
          borderDark: "#28374d",
          borderMuted: "#cbd5e1",
          borderInput: "#b6c2cf",
          textMuted: "#4f6174",
          textFaint: "#6e7d8c",
          textTitle: "#1d2d3e",
        },
        testrail: {
          header: "#1d2d3e",
          headerHover: "#2b3d51",
          headerActive: "#141f2b",
          green: "#48a43f",
          greenHover: "#3c8b34",
          blue: "#276fbf",
          blueHover: "#1d5ea8",
          dark: "#1e293b",
          light: "#f5f7f9",
          border: "#d8dee4",
          passed: "#3c763d",
          passedBg: "#dff0d8",
          passedBorder: "#d6e9c6",
          failed: "#a94442",
          failedBg: "#f2dede",
          failedBorder: "#ebccd1",
          blocked: "#8a6d3b",
          blockedBg: "#fcf8e3",
          blockedBorder: "#faebcc",
          retest: "#7e22ce",
          retestBg: "#f3e8ff",
          retestBorder: "#e9d5ff",
          untested: "#5e6c84",
          untestedBg: "#f4f5f7",
          untestedBorder: "#dfe1e6",
        },
      },
       fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", '"SF Pro Text"', '"Segoe UI Variable Text"', '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ["ui-monospace", '"SF Mono"', "Menlo", '"Cascadia Mono"', "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;