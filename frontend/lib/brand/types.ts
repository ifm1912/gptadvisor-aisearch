export interface BrandSeed {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  logo: { src: string; width: number; height: number; alt: string };
  favicon?: string;
  lang?: string;
  fonts?: BrandFonts;
}

export interface BrandColors {
  primary: {
    DEFAULT: string;
    hover: string;
    light: string;
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  accent: {
    DEFAULT: string;
    light: string;
    dark: string;
  };
  background: {
    app: string;
    content: string;
    sidebar: string;
    header: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  state: {
    positive: string;
    negative: string;
    warning: string;
    rating: string;
  };
  border: {
    light: string;
    medium: string;
  };
}

export interface BrandFonts {
  display: string[];
  body: string[];
  googleFontsUrl: string;
}

export interface BrandShadows {
  soft: string;
  card: string;
  elevated: string;
  search: string;
  glow: string;
}

export interface BrandAssets {
  logo: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
  icon: string;
}

export interface BrandMetadata {
  title: string;
  description: string;
  locale: string;
}

export interface BrandConfig {
  id: string;
  name: string;
  colors: BrandColors;
  fonts: BrandFonts;
  shadows: BrandShadows;
  assets: BrandAssets;
  metadata: BrandMetadata;
  chartColors: string[];
}
