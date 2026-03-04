import type { BrandSeed, BrandConfig, BrandFonts } from "./types";
import { adjustLightness, hexToRgbObj, rgbToHsl, rgbToHex, hslToRgb } from "./utils";

const DEFAULT_FONTS: BrandFonts = {
  display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
  body: ["DM Sans", "system-ui", "sans-serif"],
  googleFontsUrl:
    "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap",
};

const SCALE_LIGHTNESS: Record<number, number> = {
  50: 0.96,
  100: 0.90,
  200: 0.82,
  300: 0.71,
  400: 0.60,
  // 500 = base color lightness
  600: -0.06, // relative: base - 6%
  700: -0.16,
  800: -0.24,
  900: -0.32,
};

function generateScale(hex: string) {
  const { r, g, b } = hexToRgbObj(hex);
  const { h, s, l: baseL } = rgbToHsl(r, g, b);

  const shade = (level: number): string => {
    const target = SCALE_LIGHTNESS[level];
    if (level <= 400) {
      // Absolute lightness for light shades
      return adjustLightness(hex, target);
    }
    // Relative darkening for dark shades
    const newL = Math.max(0, baseL + target);
    const rgb = hslToRgb(h, s, newL);
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  };

  return {
    50: shade(50),
    100: shade(100),
    200: shade(200),
    300: shade(300),
    400: shade(400),
    500: hex.toUpperCase(),
    600: shade(600),
    700: shade(700),
    800: shade(800),
    900: shade(900),
  };
}

function generateChartColors(primaryHex: string, secondaryHex: string): string[] {
  const { r: pr, g: pg, b: pb } = hexToRgbObj(primaryHex);
  const { h: ph, s: ps, l: pl } = rgbToHsl(pr, pg, pb);

  // Generate 10 chart colors: variations of primary + secondary + neutrals
  const colors: string[] = [
    primaryHex.toUpperCase(),
  ];

  // Darker primary
  const dark1 = hslToRgb(ph, ps, Math.max(0, pl - 0.06));
  colors.push(rgbToHex(dark1.r, dark1.g, dark1.b));

  // Lighter primary
  const light1 = hslToRgb(ph, ps, Math.min(1, pl + 0.12));
  colors.push(rgbToHex(light1.r, light1.g, light1.b));

  // Darker primary 2
  const dark2 = hslToRgb(ph, ps, Math.max(0, pl - 0.16));
  colors.push(rgbToHex(dark2.r, dark2.g, dark2.b));

  // Shifted hue primary
  const shifted1 = hslToRgb((ph + 0.05) % 1, ps, pl);
  colors.push(rgbToHex(shifted1.r, shifted1.g, shifted1.b));

  // Very dark primary
  const dark3 = hslToRgb(ph, ps, Math.max(0, pl - 0.24));
  colors.push(rgbToHex(dark3.r, dark3.g, dark3.b));

  // Secondary and neutrals
  colors.push(secondaryHex.toUpperCase());

  const { r: sr, g: sg, b: sb } = hexToRgbObj(secondaryHex);
  const { h: sh, s: ss, l: sl } = rgbToHsl(sr, sg, sb);

  const secLight1 = hslToRgb(sh, ss, Math.min(1, sl + 0.12));
  colors.push(rgbToHex(secLight1.r, secLight1.g, secLight1.b));

  colors.push("#6B7280");
  colors.push("#9CA3AF");

  return colors;
}

export function generateBrand(seed: BrandSeed): BrandConfig {
  const scale = generateScale(seed.primaryColor);

  return {
    id: seed.id,
    name: seed.name,

    colors: {
      primary: {
        DEFAULT: seed.primaryColor.toUpperCase(),
        hover: adjustLightness(seed.primaryColor, Math.max(0, rgbToHsl(...Object.values(hexToRgbObj(seed.primaryColor)) as [number, number, number]).l - 0.10)),
        light: adjustLightness(seed.primaryColor, 0.90),
        ...scale,
      },
      accent: {
        DEFAULT: seed.secondaryColor.toUpperCase(),
        light: adjustLightness(seed.secondaryColor, 0.96),
        dark: adjustLightness(seed.secondaryColor, 0.15),
      },
      background: {
        app: "#F5F5F7",
        content: "#FFFFFF",
        sidebar: "#FAFAFA",
        header: "#FFFFFF",
      },
      text: {
        primary: "#1A1A2E",
        secondary: "#6B7280",
        muted: "#9CA3AF",
      },
      state: {
        positive: "#10B981",
        negative: "#EF4444",
        warning: "#F59E0B",
        rating: "#FFC107",
      },
      border: {
        light: "#E5E7EB",
        medium: "#D1D5DB",
      },
    },

    fonts: seed.fonts ?? DEFAULT_FONTS,

    shadows: {
      soft: "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)",
      card: "0 4px 24px -4px rgba(0, 0, 0, 0.08)",
      elevated: "0 8px 32px -8px rgba(0, 0, 0, 0.12)",
      search: "0 4px 12px rgba(0, 0, 0, 0.08)",
      glow: "",
    },

    assets: {
      logo: seed.logo,
      icon: seed.favicon ?? "",
    },

    metadata: {
      title: "AI Search",
      description: "Buscador inteligente de fondos de inversión con IA",
      locale: seed.lang ?? "es",
    },

    chartColors: generateChartColors(seed.primaryColor, seed.secondaryColor),
  };
}
