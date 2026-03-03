export interface BrandFontsData {
  display: string[];
  body: string[];
  googleFontsUrl: string;
}

export interface BrandProfile {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  logo?: { src: string; width: number; height: number } | null;
  favicon?: string | null;
  entity?: string | null;
  lang?: string | null;
  fonts?: BrandFontsData | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandProfileListResponse {
  activeProfileId: string;
  profiles: BrandProfile[];
}

export interface BrandProfileCreate {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  entity?: string | null;
  lang?: string | null;
}

export type BrandProfileUpdate = Partial<BrandProfileCreate> & {
  logo?: { src: string; width: number; height: number } | null;
  favicon?: string | null;
  entity?: string | null;
  lang?: string | null;
  fonts?: BrandFontsData | null;
};
