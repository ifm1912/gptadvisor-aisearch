# GPTadvisor AI Search - Frontend

## Project Overview

Investment fund search application with natural language queries. Built with Next.js 14, TypeScript, Tailwind CSS, and shadcn/ui components.

**Brand**: GPTadvisor - Purple (#7C4DFF) and Turquoise (#4DD0E1) theme.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS with custom design tokens
- **Components**: shadcn/ui (Radix primitives)
- **State**: Zustand
- **Icons**: Lucide React

## Project Structure

```
app/                    # Next.js App Router pages
components/
├── ui/                 # Reusable primitives (Button, Input, Dialog, etc.)
├── layout/             # Header, Sidebar, MainLayout
├── search/             # SearchBar, QuickFilters, ActiveFilters, AISuggestions
├── table/              # DataTable with sorting and pagination
└── filters/            # AdvancedFiltersModal
lib/
├── utils.ts            # Helpers (cn, formatCurrency, formatPercent)
└── store.ts            # Zustand store (QuerySpec state management)
types/index.ts          # TypeScript interfaces
data/mockFunds.ts       # Mock fund data (20 entries)
```

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build
npm run lint     # ESLint
```

## Key Concepts

### QuerySpec
Central state object containing filters, columns, sort, and pagination. See `types/index.ts:44-54` for interface.

### Filter System
- **Column filters**: Direct table column filtering
- **Exposure filters**: Subquery-based filtering (countries, sectors)
- **FilterGroup**: AND/OR nested groups for complex queries

### Layout Rules
- Fixed header (64px)
- Collapsible sidebar (240px expanded, 72px collapsed)
- Main content: floating white card with internal scroll only
- NO page-level scroll

## Conventions

- Components use `"use client"` directive when needed
- All colors use semantic tokens from `tailwind.config.ts`
- Animations defined in Tailwind config, not inline
- Use `cn()` utility for conditional classes

## Important Files

- `lib/store.ts` - All state logic and actions
- `tailwind.config.ts` - Design tokens and theme
- `components/table/DataTable.tsx` - Main table component
- `components/filters/AdvancedFiltersModal.tsx` - Complex 3-column filter modal

## API Integration (Future)

Backend endpoints (not yet implemented):
- `POST /api/search/nl` - Natural language search (uses AI)
- `POST /api/search/structured` - Direct QuerySpec search (no AI)
- `GET /api/filters/categories` - Filter categories for modal

See `docs/api-integration.md` for details.
