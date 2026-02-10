# Runtime Branding System

Multi-brand theming via CSS variables + React context. Brand colors change at runtime without rebuild.

## How it works

1. **BrandSeed** (minimal input): `primaryColor`, `secondaryColor`, `logo`, `favicon` (~10 lines per brand)
2. **`generateBrand(seed)`** auto-derives the full `BrandConfig`: primary scale 50-900, hover, light, accent, chart colors — all via HSL math
3. **CSS variables** (`--color-primary: 236 0 0`) injected in `:root` — Tailwind references them as `rgb(var(--color-primary) / <alpha-value>)`
4. **`BrandProvider`** (React context) applies CSS vars on mount and on brand switch; inline `<style>` in `layout.tsx` prevents FOUC on SSR
5. **Static colors** (background, text, state, border) stay hardcoded in Tailwind — they don't change per brand

## Key files

| File | Purpose |
|------|---------|
| `lib/brand/types.ts` | `BrandSeed` + `BrandConfig` interfaces |
| `lib/brand/generator.ts` | `generateBrand(seed)` — derives full config from seed |
| `lib/brand/css-vars.ts` | `brandToCSSVars()`, `cssVarsToString()`, `applyCSSVars()` |
| `lib/brand/utils.ts` | Color math: `hexToRgb`, `rgbToHsl`, `hslToRgb`, `adjustLightness` |
| `lib/brand/BrandProvider.tsx` | React context provider, exposes `switchBrand()` |
| `lib/brand/useBrand.ts` | `useBrand()` hook → `{ config, switchBrand }` |
| `lib/brand/brands/santander.ts` | Santander seed (`#EC0000`) |
| `lib/brand/brands/bankinter.ts` | Bankinter seed (`#FF6200`) |
| `lib/brand/brand.config.ts` | Static brand selected by `NEXT_PUBLIC_BRAND` env var |

## Adding a new brand

Create `lib/brand/brands/<name>.ts` with a `BrandSeed`, add it to `brands/index.ts`.

```typescript
// lib/brand/brands/mybank.ts
import type { BrandSeed } from "../types";

export const mybankSeed: BrandSeed = {
  id: "mybank",
  name: "MyBank",
  primaryColor: "#0066CC",
  secondaryColor: "#2D3748",
  logo: { src: "/img/mybank-logo.png", width: 140, height: 32, alt: "MyBank" },
  favicon: "/img/mybank-icon.png",
};
```

Then in `brands/index.ts`, import and add to `brandSeeds`.

## Usage in components

- **40+ Tailwind components** (`bg-primary`, `text-accent`, etc.) work automatically via CSS vars — no code changes needed
- **Chart components** and **Header** use `useBrand()` hook for `chartColors` and `logo`
- **Server components** / `tailwind.config.ts` import from `lib/brand/brand.config` directly (not the barrel `lib/brand/index.ts`, which includes React client code)

## CSS Variables (16 total)

Primary scale:
- `--color-primary`, `--color-primary-hover`, `--color-primary-light`
- `--color-primary-50` through `--color-primary-900`

Accent:
- `--color-accent`, `--color-accent-light`, `--color-accent-dark`

All values are space-separated RGB (`236 0 0`) for Tailwind alpha compatibility.

## Color generation algorithm

From the seed's `primaryColor` hex:

| Scale | Lightness |
|-------|-----------|
| 50 | 96% |
| 100 | 90% |
| 200 | 82% |
| 300 | 71% |
| 400 | 60% |
| 500 | base color |
| 600 | base - 6% |
| 700 | base - 16% |
| 800 | base - 24% |
| 900 | base - 32% |

- `hover` = darken 10% from base
- `light` = lightness 90%
- `accent.light` = lightness 96%, `accent.dark` = lightness 15%
- Chart colors: 10 colors derived from primary + secondary variations + neutrals

## Runtime brand switching (dev)

```javascript
// Browser console
switchBrand('bankinter')  // Entire UI updates instantly
```

## Pending: Admin panel integration

The runtime switching infrastructure is ready but **not yet exposed in any admin UI**. Currently brand is selected via:
- `NEXT_PUBLIC_BRAND` env var (build-time default)
- `switchBrand()` console call (dev/debug only)

Future work: admin panel or settings page where users can select brand, or provide custom `primaryColor`/`secondaryColor` to generate a brand on the fly.
