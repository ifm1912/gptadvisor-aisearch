# Frontend Architecture

**Next.js 14 + TypeScript + Zustand + TanStack Query**

---

## Directory Structure

```
frontend/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # Root layout with providers
│   ├── page.tsx                # Main search page
│   └── globals.css             # Global styles + Tailwind
│
├── components/
│   ├── ui/                     # shadcn/ui primitives
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   ├── popover.tsx
│   │   ├── select.tsx
│   │   ├── checkbox.tsx
│   │   ├── tooltip.tsx
│   │   ├── scroll-area.tsx
│   │   ├── badge.tsx
│   │   ├── skeleton.tsx
│   │   └── index.ts            # Re-exports
│   │
│   ├── layout/                 # App shell
│   │   ├── Header.tsx          # Top navigation
│   │   ├── Sidebar.tsx         # Left sidebar
│   │   └── MainLayout.tsx      # Layout composition
│   │
│   ├── search/                 # Search-related
│   │   ├── SearchBar.tsx       # Quick search input
│   │   ├── AIMessageBox.tsx    # AI response display
│   │   ├── AISuggestions.tsx   # Follow-up suggestions
│   │   ├── ActiveFilters.tsx   # Current filter chips
│   │   └── QuickFilters.tsx    # One-click filters
│   │
│   ├── table/
│   │   └── DataTable.tsx       # Results table
│   │
│   └── filters/
│       ├── AdvancedFiltersModal.tsx  # Legacy modal
│       ├── filter-config.ts    # Filter category config
│       ├── filter-types.ts     # Filter type definitions
│       └── query-builder/      # Advanced filter builder
│           ├── QueryBuilder.tsx
│           ├── QueryBuilderContext.tsx
│           ├── QueryBuilderGroup.tsx
│           ├── QueryBuilderCondition.tsx
│           ├── QueryBuilderAddMenu.tsx
│           ├── DndComponents.tsx
│           └── value-inputs/   # Value editors by type
│               ├── ValueInput.tsx
│               ├── TextValueInput.tsx
│               ├── NumberValueInput.tsx
│               ├── RangeValueInput.tsx
│               ├── CategoryValueInput.tsx
│               ├── MultiSelectValueInput.tsx
│               ├── BooleanValueInput.tsx
│               ├── DateValueInput.tsx
│               └── ExposureValueInput.tsx
│
├── lib/
│   ├── store.ts                # Zustand store (QuerySpec state)
│   ├── api.ts                  # API client
│   ├── utils.ts                # Helpers (cn, formatters)
│   ├── providers/
│   │   └── QueryProvider.tsx   # TanStack Query provider
│   └── hooks/
│       ├── useSearchQuery.ts   # Structured search hook
│       ├── useNLSearch.ts      # NL search mutation
│       ├── useQuickSearch.ts   # Quick search hook
│       └── useFilterCategories.ts
│
├── types/
│   ├── index.ts                # Core types (QuerySpec, etc.)
│   └── api.ts                  # API response types
│
├── data/
│   └── mockFunds.ts            # Mock data (dev)
│
├── tailwind.config.ts          # Design tokens
├── package.json
└── tsconfig.json
```

---

## Core Concepts

### 1. QuerySpec State (Zustand)

Central state management in `lib/store.ts`:

```typescript
interface SearchState {
  // Query State
  querySpec: QuerySpec;           // Full query specification
  quickSearchTerm: string;        // Current search text

  // UI State
  isLoading: boolean;
  advancedFiltersOpen: boolean;

  // AI State
  aiMessage: string | null;
  followUps: string[];

  // Actions
  setQuickSearchTerm: (term: string) => void;
  addFilter: (filter: FilterCondition) => void;
  removeFilter: (filterId: string) => void;
  clearAllFilters: () => void;
  updateFilters: (filters: FilterGroup) => void;
  setSort: (sort: SortCriteria[]) => void;
  setPage: (page: number) => void;
  setQuerySpec: (querySpec: QuerySpec) => void;
}
```

### 2. Quick Search Logic

When user types in SearchBar:

```typescript
setQuickSearchTerm: (term) => {
  // Creates OR group searching:
  // - name (fuzzy)
  // - isin (contains)
  // - management_company_name (fuzzy)

  const searchGroup = {
    id: "search_text_group",
    logicalOperator: "OR",
    children: [
      { column: "name", operator: "fuzzy", value: term },
      { column: "isin", operator: "contains", value: term },
      { column: "management_company_name", operator: "fuzzy", value: term },
    ],
  };

  // Insert at beginning of filters
  updateFilters([searchGroup, ...otherFilters]);
}
```

### 3. API Integration (TanStack Query)

Located in `lib/hooks/`:

```typescript
// useSearchQuery.ts - Main structured search
export function useSearchQuery(querySpec: QuerySpec) {
  return useQuery({
    queryKey: ['search', querySpec],
    queryFn: () => api.searchStructured(querySpec),
    keepPreviousData: true,
  });
}

// useNLSearch.ts - Natural language mutation
export function useNLSearch() {
  return useMutation({
    mutationFn: (query: string) => api.searchNL(query),
    onSuccess: (data) => {
      // Apply returned QuerySpec to store
      useSearchStore.getState().setQuerySpec(data.querySpec);
      useSearchStore.getState().setAIMessage(data.aiMessage);
    },
  });
}
```

### 4. API Client

`lib/api.ts` provides typed API methods:

```typescript
export const api = {
  searchStructured: (querySpec) => fetch('/search/structured', ...),
  searchNL: (query) => fetch('/search/nl', ...),
  quickSearch: (term, page, pageSize) => fetch('/search/quick', ...),
  getFilterCategories: () => fetch('/filters/categories'),
  getExposureOptions: (type) => fetch('/filters/exposure-options', ...),
  getColumnOptions: (column) => fetch('/filters/column-options', ...),
  searchTextColumn: (column, query) => fetch('/filters/search-text', ...),
};
```

---

## Component Hierarchy

```
app/page.tsx
└── <MainLayout>
    ├── <Header />
    ├── <Sidebar />
    └── Main Content
        ├── <AISuggestions />      # Follow-up suggestions
        ├── <SearchBar />          # Quick search input
        ├── <AIMessageBox />       # AI response
        ├── <QuickFilters />       # One-click filters
        ├── <ActiveFilters />      # Filter chips
        └── <DataTable />          # Results

        <QueryBuilder />           # Modal (portal)
```

---

## Key Components

### SearchBar

```tsx
// Quick text search with debounce
const { quickSearchTerm, setQuickSearchTerm } = useSearchStore();

<Input
  value={quickSearchTerm}
  onChange={(e) => setQuickSearchTerm(e.target.value)}
  placeholder="Buscar por nombre, ISIN o gestora..."
/>
```

### DataTable

- Uses TanStack Table for sorting
- Virtual scrolling for performance
- Column visibility toggles
- Click-to-sort headers
- Pagination controls

### QueryBuilder

Advanced filter builder with:
- Drag & drop (dnd-kit)
- Nested AND/OR groups
- Type-specific value editors
- Live preview

---

## State Flow

### Quick Search Flow
```
User types → setQuickSearchTerm() → Update querySpec.filters
    → useSearchQuery re-runs → API call → Display results
```

### NL Search Flow
```
User enters NL query → useNLSearch.mutate() → POST /search/nl
    → Agent returns querySpec → setQuerySpec() → setAIMessage()
    → useSearchQuery runs with new querySpec → Display results
```

### Filter Change Flow
```
User adds filter → addFilter() → Update querySpec.filters
    → Reset page to 1 → useSearchQuery re-runs → Display results
```

---

## Type Definitions

### QuerySpec (types/index.ts)

```typescript
interface QuerySpec {
  base: string;
  filters: FilterGroup;
  columns: string[];
  sort: SortCriteria[];
  page: number;
  pageSize: number;
}

interface FilterGroup {
  id: string;
  logicalOperator: "AND" | "OR";
  children: (FilterCondition | FilterGroup)[];
}

interface FilterCondition {
  id: string;
  type: "column" | "exposure";
  column?: string;
  exposureType?: string;
  exposureSubtype?: string;
  exposureField?: "subtype" | "weight";
  operator: FilterOperator;
  value: any;
}
```

### API Responses (types/api.ts)

```typescript
interface SearchStructuredResponse {
  data: Record<string, any>[];
  querySpec: QuerySpec;
  pagination: Pagination;
}

interface SearchNLResponse {
  querySpec: QuerySpec;
  aiMessage: string;
  followUps: string[];
}
```

---

## Styling

### Tailwind Config

```typescript
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      primary: {
        DEFAULT: '#7C4DFF',  // Purple
        foreground: '#FFFFFF',
      },
      accent: {
        DEFAULT: '#4DD0E1',  // Turquoise
      },
    },
  },
}
```

### Component Styling

Uses shadcn/ui patterns:
- Radix primitives for accessibility
- `cn()` utility for conditional classes
- CSS variables for theming

---

## Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Lint
npm run lint

# Type check
npx tsc --noEmit
```

---

*See also: [Components Guide](./components.md) | [QuerySpec Reference](../shared/query-spec.md)*
