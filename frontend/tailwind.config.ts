import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand colors - Santander
        primary: {
          DEFAULT: "#EC0000",
          hover: "#CC0000",
          light: "#FEE2E2",
          50: "#FEF2F2",
          100: "#FEE2E2",
          200: "#FECACA",
          300: "#FCA5A5",
          400: "#F87171",
          500: "#EC0000",
          600: "#CC0000",
          700: "#B91C1C",
          800: "#991B1B",
          900: "#7F1D1D",
        },
        accent: {
          DEFAULT: "#374151",
          light: "#F3F4F6",
          dark: "#1F2937",
        },
        // Background colors
        background: {
          app: "#F5F5F7",
          content: "#FFFFFF",
          sidebar: "#FAFAFA",
          header: "#FFFFFF",
        },
        // Text colors
        text: {
          primary: "#1A1A2E",
          secondary: "#6B7280",
          muted: "#9CA3AF",
        },
        // State colors
        positive: "#10B981",
        negative: "#EF4444",
        warning: "#F59E0B",
        rating: "#FFC107",
        // Border colors
        border: {
          light: "#E5E7EB",
          medium: "#D1D5DB",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
        body: ["DM Sans", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },
      boxShadow: {
        soft: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)",
        card: "0 4px 24px -4px rgba(0, 0, 0, 0.08)",
        elevated: "0 8px 32px -8px rgba(0, 0, 0, 0.12)",
        search: "0 4px 12px rgba(0, 0, 0, 0.08)",
        glow: "0 0 20px rgba(236, 0, 0, 0.15)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      spacing: {
        "18": "4.5rem",
        "68": "17rem",
        "84": "21rem",
        "88": "22rem",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out forwards",
        "fade-in-up": "fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "slide-in": "slideIn 0.3s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "slide-up-spring": "slideUpSpring 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "scale-in": "scaleIn 0.2s ease-out",
        "scale-in-spring": "scaleInSpring 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "expand-in": "expandIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        shimmer: "shimmer 2s infinite linear",
        float: "float 3s ease-in-out infinite",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
        "glow-pulse": "glowPulse 2s ease-in-out infinite",
        "text-reveal": "textReveal 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "chip-in": "chipIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "row-in": "rowIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "thinking-dots": "thinkingDots 1.4s ease-in-out infinite",
        "skeleton-pulse": "skeletonPulse 1.5s ease-in-out infinite",
        "skeleton-shimmer": "skeletonShimmer 2s linear infinite",
        "suggestion-active": "suggestionActive 0.3s ease-out forwards",
        "loading-bar": "loadingBar 2s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideIn: {
          "0%": { transform: "translateX(-10px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideUpSpring: {
          "0%": { transform: "translateY(20px) scale(0.98)", opacity: "0" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.95)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        scaleInSpring: {
          "0%": { transform: "scale(0.9)", opacity: "0" },
          "50%": { transform: "scale(1.02)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        expandIn: {
          "0%": { transform: "scaleY(0.8) scaleX(0.95)", opacity: "0", transformOrigin: "top" },
          "100%": { transform: "scaleY(1) scaleX(1)", opacity: "1", transformOrigin: "top" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-5px)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        glowPulse: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(236, 0, 0, 0.15)" },
          "50%": { boxShadow: "0 0 30px rgba(236, 0, 0, 0.25)" },
        },
        textReveal: {
          "0%": { opacity: "0", transform: "translateY(4px)", filter: "blur(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        chipIn: {
          "0%": { opacity: "0", transform: "scale(0.8) translateY(8px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        rowIn: {
          "0%": { opacity: "0", transform: "translateX(-8px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        thinkingDots: {
          "0%, 80%, 100%": { opacity: "0.4" },
          "40%": { opacity: "1" },
        },
        skeletonPulse: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.7" },
        },
        skeletonShimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        suggestionActive: {
          "0%": { boxShadow: "0 0 0 0 rgba(236, 0, 0, 0.4)" },
          "100%": { boxShadow: "0 0 0 4px rgba(236, 0, 0, 0.1)" },
        },
        loadingBar: {
          "0%": { width: "0%", marginLeft: "0%" },
          "50%": { width: "60%", marginLeft: "20%" },
          "100%": { width: "0%", marginLeft: "100%" },
        },
      },
      transitionDuration: {
        "400": "400ms",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
