# Component Architecture

## Component Hierarchy

```
MainLayout
├── Header
│   ├── Logo (Image)
│   ├── Decorative SearchBar
│   └── UserAvatar
├── Sidebar
│   ├── NavItems
│   └── CollapseButton
└── Content Area
    ├── AISuggestions (chips)
    ├── SearchBar
    │   ├── Input
    │   ├── FiltersButton → Opens AdvancedFiltersModal
    │   └── SearchButton
    ├── QuickFilters (horizontal scroll chips)
    ├── ActiveFilters (removable chips)
    ├── AIMessageBox (conditional)
    │   └── FollowUpSuggestions
    ├── DataTable
    │   ├── TableHeader (sortable)
    │   └── TableBody (paginated)
    └── Pagination
```

## Component Responsibilities

### Layout Components (`components/layout/`)

**MainLayout** - Root wrapper
- Manages sidebar offset based on collapse state
- Creates floating card effect for content

**Header** - Fixed top bar
- Brand identity (logo)
- Global search (decorative)
- User actions

**Sidebar** - Navigation
- Collapsible (240px ↔ 72px)
- Tooltips when collapsed
- Active state indicator

### Search Components (`components/search/`)

**SearchBar** - Main input
- Local state for input value
- Calls `executeSearch` on submit
- Opens advanced filters modal

**AISuggestions** - Quick prompts
- Static suggestions
- Click fills search and executes

**QuickFilters** - Toggle chips
- Horizontal scrollable
- Toggle `activeQuickFilters` in store

**ActiveFilters** - Applied filters display
- Flattens FilterGroup tree
- Remove individual or clear all

**AIMessageBox** - AI response display
- Shows only when `aiMessage` exists
- Follow-up suggestions clickable

### Table Components (`components/table/`)

**DataTable** - Main data display
- Single `<table>` with `table-fixed`
- Sortable headers (click to toggle)
- Loading skeleton state
- Row animations

**Pagination** - Page navigation
- Smart ellipsis for many pages
- Previous/Next buttons

### Filter Components (`components/filters/`)

**AdvancedFiltersModal** - Complex filter builder
- 3-column layout
- Category navigation
- Filter configuration form
- AND/OR group management

## State Flow

```
User Action → Store Action → State Update → Component Re-render
     ↓
  API Call (future) → Response → Store Update
```

### Key Store Actions

```typescript
// Search
setSearchQuery(query)     // Update input value
executeSearch(query?)     // Trigger search (simulated)

// Filters
addFilter(condition)      // Add to root group
removeFilter(id)          // Remove from any nested group
clearAllFilters()         // Reset to empty
updateFilters(group)      // Replace entire filter tree
toggleQuickFilter(id)     // Toggle quick filter chip

// Sort & Pagination
toggleSort(column)        // Toggle ASC/DESC or set new column
setPage(page)             // Change current page
setPageSize(size)         // Change items per page

// UI
toggleSidebar()           // Collapse/expand sidebar
setAdvancedFiltersOpen()  // Open/close modal
```

## Design Tokens

All colors are defined in `tailwind.config.ts`:

```typescript
colors: {
  primary: { DEFAULT: '#7C4DFF', hover: '#651FFF', light: '#EDE7F6' },
  accent: { DEFAULT: '#4DD0E1', light: '#E0F7FA' },
  background: { app: '#F5F5F7', content: '#FFFFFF', sidebar: '#FAFAFA' },
  text: { primary: '#1A1A2E', secondary: '#6B7280', muted: '#9CA3AF' },
  positive: '#10B981',
  negative: '#EF4444',
  rating: '#FFC107',
  border: { light: '#E5E7EB', medium: '#D1D5DB' }
}
```

## Adding New Components

1. Create in appropriate subdirectory
2. Use `"use client"` if client-side interactivity needed
3. Import `cn` from `@/lib/utils` for class merging
4. Use semantic color tokens, never hex values
5. Export from index.ts if creating UI primitive
