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
        primary: {
          DEFAULT: "var(--color-primary, #6B46C1)",
          hover: "var(--color-primary-hover, #553C9A)",
          light: "var(--color-primary-light, #E9D8FD)",
          dark: "var(--color-primary-dark, #44337A)",
        },
        secondary: {
          DEFAULT: "var(--color-secondary, #D4C9EC)",
          hover: "var(--color-secondary-hover, #B794F4)",
          light: "var(--color-secondary-light, #FAF5FF)",
        },
        accent: {
          DEFAULT: "var(--color-accent, #FF7B9C)",
          hover: "var(--color-accent-hover, #F65B82)",
          light: "var(--color-accent-light, #FFE3EC)",
        },
        hug: {
          DEFAULT: "#E57373",
          hover: "#EF5350",
          glow: "rgba(255, 123, 156, 0.4)",
        },
        surface: {
          DEFAULT: "var(--color-surface, #FFFFFF)",
          solid: "var(--color-surface-solid, #FFFFFF)",
          muted: "var(--color-surface-muted, #F1F5F9)",
        },
        background: "var(--color-background, #F7FAFC)",
        border: "var(--color-border, #E2E8F0)",
        appText: {
          DEFAULT: "var(--color-text, #2D3748)",
          light: "var(--color-text-light, #718096)",
          muted: "#A0AEC0",
        },
        status: {
          success: "#48BB78",
          warning: "#ECC94B",
          error: "#F56565",
          info: "#4299E1",
        },
      },
      borderRadius: {
        sm: "4px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
      },
      spacing: {
        xxs: "4px",
        xs: "8px",
        sm: "12px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        xxl: "48px",
        xxxl: "64px",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 2px 8px rgba(0, 0, 0, 0.05)",
        modal: "0 8px 24px rgba(0, 0, 0, 0.15)",
        hug: "0 4px 16px rgba(255, 123, 156, 0.4)",
        floating: "0 4px 20px rgba(0, 0, 0, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;

