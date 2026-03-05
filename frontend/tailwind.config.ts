import type { Config } from "tailwindcss";
import { brandConfig } from "./lib/brand/brand.config";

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
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
          light: "rgb(var(--color-primary-light) / <alpha-value>)",
          50: "rgb(var(--color-primary-50) / <alpha-value>)",
          100: "rgb(var(--color-primary-100) / <alpha-value>)",
          200: "rgb(var(--color-primary-200) / <alpha-value>)",
          300: "rgb(var(--color-primary-300) / <alpha-value>)",
          400: "rgb(var(--color-primary-400) / <alpha-value>)",
          500: "rgb(var(--color-primary-500) / <alpha-value>)",
          600: "rgb(var(--color-primary-600) / <alpha-value>)",
          700: "rgb(var(--color-primary-700) / <alpha-value>)",
          800: "rgb(var(--color-primary-800) / <alpha-value>)",
          900: "rgb(var(--color-primary-900) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--color-accent) / <alpha-value>)",
          light: "rgb(var(--color-accent-light) / <alpha-value>)",
          dark: "rgb(var(--color-accent-dark) / <alpha-value>)",
        },
        background: {
          app: "rgb(var(--color-bg-app) / <alpha-value>)",
          content: "rgb(var(--color-bg-content) / <alpha-value>)",
          sidebar: "rgb(var(--color-bg-sidebar) / <alpha-value>)",
          header: "rgb(var(--color-bg-header) / <alpha-value>)",
        },
        text: {
          primary: "rgb(var(--color-text-primary) / <alpha-value>)",
          secondary: "rgb(var(--color-text-secondary) / <alpha-value>)",
          muted: "rgb(var(--color-text-muted) / <alpha-value>)",
        },
        positive: "rgb(var(--color-state-positive) / <alpha-value>)",
        negative: "rgb(var(--color-state-negative) / <alpha-value>)",
        warning: "rgb(var(--color-state-warning) / <alpha-value>)",
        rating: "rgb(var(--color-state-rating) / <alpha-value>)",
        border: {
          light: "rgb(var(--color-border-light) / <alpha-value>)",
          medium: "rgb(var(--color-border-medium) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-display)"],
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },
      boxShadow: {
        soft: brandConfig.shadows.soft,
        card: brandConfig.shadows.card,
        elevated: brandConfig.shadows.elevated,
        search: brandConfig.shadows.search,
        glow: "0 0 20px rgb(var(--color-primary) / 0.15)",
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
        "curtain-reveal": "curtainReveal 0.4s cubic-bezier(0.33, 1, 0.68, 1) forwards",
        "row-in": "rowIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "drop-in": "dropIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "thinking-dots": "thinkingDots 1.4s ease-in-out infinite",
        "dot-pulse": "dotPulse 1.4s ease-in-out infinite",
        "progress-slide": "progressSlide 1.8s ease-in-out infinite",
        "sentence-reveal": "sentenceReveal 0.35s ease-out forwards",
        "border-draw": "borderDraw 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "content-reveal": "contentReveal 0.3s ease-out forwards",
        "filter-pop-in": "filterPopIn 0.25s ease-out forwards",
        "skeleton-pulse": "skeletonPulse 1.5s ease-in-out infinite",
        "skeleton-shimmer": "skeletonShimmer 2s linear infinite",
        "suggestion-active": "suggestionActive 0.3s ease-out forwards",
        "loading-bar": "loadingBar 2s ease-in-out infinite",
        "orb-pulse": "orbPulse 2.4s ease-in-out infinite",
        "orb-spin": "orbSpin 12s linear infinite",
        "orb-glow": "orbGlow 2s ease-in-out infinite",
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
          "0%, 100%": { boxShadow: "0 0 20px rgb(var(--color-primary) / 0.15)" },
          "50%": { boxShadow: "0 0 30px rgb(var(--color-primary) / 0.25)" },
        },
        textReveal: {
          "0%": { opacity: "0", transform: "translateY(4px)", filter: "blur(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)", filter: "blur(0)" },
        },
        chipIn: {
          "0%": { opacity: "0", transform: "scale(0.8) translateY(8px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        curtainReveal: {
          "0%": { opacity: "0", clipPath: "inset(0 100% 0 0)", transform: "translateX(-12px)" },
          "100%": { opacity: "1", clipPath: "inset(0 0 0 0)", transform: "translateX(0)" },
        },
        rowIn: {
          "0%": { opacity: "0", transform: "translateX(-8px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        dropIn: {
          "0%": { opacity: "0", clipPath: "inset(0 0 100% 0)", transform: "translateY(-6px)" },
          "100%": { opacity: "1", clipPath: "inset(0 0 0 0)", transform: "translateY(0)" },
        },
        thinkingDots: {
          "0%, 80%, 100%": { opacity: "0.4" },
          "40%": { opacity: "1" },
        },
        dotPulse: {
          "0%, 80%, 100%": { transform: "scale(0.6)", opacity: "0.3" },
          "40%": { transform: "scale(1)", opacity: "1" },
        },
        progressSlide: {
          "0%": { transform: "translateX(-100%)", width: "40%" },
          "50%": { transform: "translateX(80%)", width: "60%" },
          "100%": { transform: "translateX(350%)", width: "40%" },
        },
        sentenceReveal: {
          "0%": { opacity: "0", filter: "blur(3px)", transform: "translateY(2px)" },
          "100%": { opacity: "1", filter: "blur(0)", transform: "translateY(0)" },
        },
        borderDraw: {
          "0%": { clipPath: "polygon(0 0, 0 0, 0 0, 0 0)" },
          "50%": { clipPath: "polygon(0 0, 100% 0, 100% 0, 0 0)" },
          "100%": { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" },
        },
        contentReveal: {
          "0%": { opacity: "0", filter: "blur(4px)" },
          "100%": { opacity: "1", filter: "blur(0)" },
        },
        filterPopIn: {
          "0%": { opacity: "0", transform: "scaleY(0.9) translateY(-4px)" },
          "100%": { opacity: "1", transform: "scaleY(1) translateY(0)" },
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
          "0%": { boxShadow: "0 0 0 0 rgb(var(--color-primary) / 0.4)" },
          "100%": { boxShadow: "0 0 0 4px rgb(var(--color-primary) / 0.1)" },
        },
        loadingBar: {
          "0%": { width: "0%", marginLeft: "0%" },
          "50%": { width: "60%", marginLeft: "20%" },
          "100%": { width: "0%", marginLeft: "100%" },
        },
        orbPulse: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.08)" },
        },
        orbSpin: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        orbGlow: {
          "0%, 100%": { boxShadow: "0 0 8px 1px rgb(var(--color-primary) / 0.1)" },
          "50%": { boxShadow: "0 0 16px 4px rgb(var(--color-primary) / 0.18)" },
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
