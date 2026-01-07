# Frontend Components Guide

**Component Reference for GPTAdvisor AI Search**

---

## Layout Components

### MainLayout

**File**: `components/layout/MainLayout.tsx`

Main app shell with header, sidebar, and content area.

```tsx
<MainLayout>
  {children}  // Main content
</MainLayout>
```

Features:
- Fixed header (64px)
- Collapsible sidebar (240px → 72px)
- Responsive breakpoints
- No page-level scroll (content scrolls internally)

### Header

**File**: `components/layout/Header.tsx`

Top navigation bar with:
- Logo/brand
- Global actions

### Sidebar

**File**: `components/layout/Sidebar.tsx`

Left navigation with:
- Navigation items
- Collapse toggle
- User info (future)

---

## Search Components

### SearchBar

**File**: `components/search/SearchBar.tsx`

Quick search input with debounced updates.

```tsx
<SearchBar />
```

Behavior:
- Debounces input (300ms)
- Creates OR filter group (name + isin + management_company_name)
- Resets pagination on change
- Shows loading state

**Store Actions Used**:
- `setQuickSearchTerm(term)`
- `clearQuickSearch()`

### AIMessageBox

**File**: `components/search/AIMessageBox.tsx`

Displays AI agent response after NL search.

```tsx
<AIMessageBox />
```

Shows:
- AI explanation message
- Animated typing effect
- Dismiss button

**Store State Used**:
- `aiMessage`
- `setAIMessage(null)` to dismiss

### AISuggestions

**File**: `components/search/AISuggestions.tsx`

Follow-up suggestions from AI agent.

```tsx
<AISuggestions />
```

Features:
- Clickable suggestion chips
- Triggers new NL search on click
- Auto-hides when no suggestions

**Store State Used**:
- `followUps[]`

### ActiveFilters

**File**: `components/search/ActiveFilters.tsx`

Displays current filters as removable chips.

```tsx
<ActiveFilters />
```

Features:
- Shows all active filters
- Remove individual filters
- Clear all button
- Human-readable labels

**Store Actions Used**:
- `removeFilter(id)`
- `clearAllFilters()`

### QuickFilters

**File**: `components/search/QuickFilters.tsx`

One-click common filters.

```tsx
<QuickFilters />
```

Example filters:
- Asset types (Equity, Fixed Income, etc.)
- Management types (Active, Passive)
- Common thresholds

**Store Actions Used**:
- `addFilter(condition)`

---

## Table Component

### DataTable

**File**: `components/table/DataTable.tsx`

Main results table with sorting and pagination.

```tsx
<DataTable />
```

Features:
- Column sorting (click headers)
- Virtual scrolling (performance)
- Column visibility toggles
- Responsive columns
- Loading skeleton
- Empty state

**Data Source**:
- `useSearchQuery(querySpec)` hook
- Returns `{ data, pagination, isLoading }`

**Store Actions Used**:
- `toggleSort(column)`
- `setPage(page)`
- `setPageSize(size)`

---

## Filter Components

### SimpleFiltersModal (ACTIVE)

**File**: `components/filters/SimpleFiltersModal.tsx`

**This is the current active advanced filters modal.** Simplified UX for end users.

```tsx
<SimpleFiltersModal />  // Renders via portal when open
```

Features:
- **Tab-based categories** (9 categories matching filter-config.ts)
- **Simplified inputs by data type**:
  - Text: Single input with fuzzy search
  - Category: Multi-select checkboxes (OR logic internal)
  - Numeric/Percent: Range mode (from/to) or comparison (greater/less than)
  - Boolean: Three-state toggle (Yes/No/Any)
  - Exposure: Dropdown + exists or minimum weight
- **All filters combined with AND** (no user-facing AND/OR)
- **Multi-select creates OR groups automatically** (invisible to user)
- **Active filters summary bar** showing all applied filters
- **Real-time filter counting** per category tab

**Store State Used**:
- `advancedFiltersOpen`
- `querySpec.filters`
- `updateFilters()`

**Internal Logic**:
```typescript
// User selects multiple categories (e.g., Equity + Fixed Income)
// Internally generates:
{
  logicalOperator: "OR",
  children: [
    { operator: "equals", value: "Equity" },
    { operator: "equals", value: "Fixed Income" }
  ]
}
// This OR group is then ANDed with other filters
```

---

### QueryBuilder (DEPRECATED - Not in use)

**File**: `components/filters/query-builder/QueryBuilder.tsx`

> **Note**: This component is disabled and not used in the current UI.
> It was replaced by `SimpleFiltersModal` for better UX.
> The code is preserved for potential future use or advanced users.

Advanced filter builder modal with full AND/OR control.

```tsx
// Currently disabled in app/page.tsx
// import { QueryBuilder } from "@/components/filters/query-builder";
// <QueryBuilder />
```

Features (when enabled):
- Visual filter tree
- AND/OR group nesting
- Drag & drop reordering
- Category-based filter selection
- Type-specific value inputs
- Up to 4 levels of nesting

---

### QueryBuilderContext

**File**: `components/filters/query-builder/QueryBuilderContext.tsx`

React context for QueryBuilder state management.

```tsx
<QueryBuilderProvider>
  <QueryBuilder />
</QueryBuilderProvider>
```

Provides:
- Working copy of filters
- Add/remove/update operations
- Apply/cancel actions

### QueryBuilderGroup

**File**: `components/filters/query-builder/QueryBuilderGroup.tsx`

Renders a filter group (AND/OR).

```tsx
<QueryBuilderGroup group={filterGroup} />
```

Features:
- Toggle AND/OR operator
- Nested children rendering
- Add filter/group buttons

### QueryBuilderCondition

**File**: `components/filters/query-builder/QueryBuilderCondition.tsx`

Renders a single filter condition.

```tsx
<QueryBuilderCondition condition={filterCondition} />
```

Features:
- Column/exposure type selector
- Operator dropdown
- Value input (type-specific)
- Remove button
- Drag handle

### QueryBuilderAddMenu

**File**: `components/filters/query-builder/QueryBuilderAddMenu.tsx`

Filter selection menu with categories.

```tsx
<QueryBuilderAddMenu onAdd={(filter) => ...} />
```

Features:
- Categorized filter list
- Search/filter
- Creates appropriate condition

---

## Value Input Components

Located in `components/filters/query-builder/value-inputs/`

### ValueInput

**File**: `value-inputs/ValueInput.tsx`

Factory component that selects correct input type.

```tsx
<ValueInput
  filter={filterDef}
  condition={condition}
  onChange={(value) => ...}
/>
```

### TextValueInput

For text column filters. Supports autocomplete.

### NumberValueInput

For numeric columns. Step controls.

### RangeValueInput

For `between` operator. Two inputs (min/max).

### CategoryValueInput

For category columns. Select from predefined options.

### MultiSelectValueInput

For `in`/`not_in` operators. Multi-select dropdown.

### BooleanValueInput

For boolean columns. Yes/No toggle.

### DateValueInput

For date columns. Date picker.

### ExposureValueInput

For exposure filters. Type + subtype selection.

---

## UI Components (shadcn/ui)

Located in `components/ui/`

| Component | Usage |
|-----------|-------|
| `Button` | Primary actions |
| `Input` | Text inputs |
| `Dialog` | Modal dialogs |
| `Popover` | Floating menus |
| `Select` | Dropdown select |
| `Checkbox` | Boolean options |
| `RadioGroup` | Single selection |
| `Tooltip` | Hover hints |
| `ScrollArea` | Scrollable containers |
| `Badge` | Status/filter chips |
| `Skeleton` | Loading placeholders |

### Usage Example

```tsx
import { Button, Input, Badge } from "@/components/ui";

<Button variant="primary" onClick={handleClick}>
  Search
</Button>

<Input
  placeholder="Search..."
  value={value}
  onChange={handleChange}
/>

<Badge variant="outline" onRemove={handleRemove}>
  Filter: Equity
</Badge>
```

---

## Component Patterns

### Using Store

```tsx
import { useSearchStore } from "@/lib/store";

function MyComponent() {
  // Select specific state
  const querySpec = useSearchStore((s) => s.querySpec);
  const isLoading = useSearchStore((s) => s.isLoading);

  // Get actions
  const addFilter = useSearchStore((s) => s.addFilter);

  return ...
}
```

### Using API Hooks

```tsx
import { useSearchQuery } from "@/lib/hooks/useSearchQuery";

function ResultsComponent() {
  const querySpec = useSearchStore((s) => s.querySpec);
  const { data, isLoading, error } = useSearchQuery(querySpec);

  if (isLoading) return <Skeleton />;
  if (error) return <Error />;
  return <Table data={data} />;
}
```

### Conditional Classes

```tsx
import { cn } from "@/lib/utils";

<div className={cn(
  "base-class",
  isActive && "active-class",
  variant === "large" && "large-class"
)}>
```

---

*See also: [Frontend Architecture](./architecture.md) | [State Management](./state.md)*
