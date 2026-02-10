export interface BrandProfile {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  logo?: { src: string; width: number; height: number } | null;
  favicon?: string | null;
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
}

export type BrandProfileUpdate = Partial<BrandProfileCreate> & {
  logo?: { src: string; width: number; height: number } | null;
  favicon?: string | null;
};
