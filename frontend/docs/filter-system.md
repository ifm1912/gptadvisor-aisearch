# Filter System

## Data Structures

### QuerySpec
The central query object stored in Zustand.

```typescript
interface QuerySpec {
  base: string;              // Always "funds"
  filters: FilterGroup;      // Nested AND/OR structure
  columns: string[];         // Columns to display
  sort: SortCriteria[];      // Sort configuration
  page: number;              // Current page (1-indexed)
  pageSize: number;          // Items per page
}
```

### FilterGroup
Recursive structure for AND/OR nesting.

```typescript
interface FilterGroup {
  id: string;
  logicalOperator: "AND" | "OR";
  children: (FilterCondition | FilterGroup)[];
}
```

### FilterCondition
Individual filter criterion.

```typescript
interface FilterCondition {
  id: string;
  type: "column" | "exposure";

  // Column filters
  column?: string;           // e.g., "ter", "rating"

  // Exposure filters
  exposureType?: string;     // e.g., "countries", "equitysector"
  exposureSubtype?: string;  // e.g., "USA", "Technology"
  exposureField?: "subtype" | "weight";

  // Common
  operator: FilterOperator;
  value: any;
  displayLabel: string;      // Human-readable label
}
```

## Operators

| Operator | SQL Equivalent | Use Case |
|----------|----------------|----------|
| `equals` | `=` | Exact match |
| `not_equals` | `!=` | Exclusion |
| `contains` | `ILIKE '%x%'` | Text search |
| `gt` / `gte` | `>` / `>=` | Numeric comparison |
| `lt` / `lte` | `<` / `<=` | Numeric comparison |
| `between` | `BETWEEN` | Range |
| `in` | `IN (...)` | Multiple values |
| `exists` | `EXISTS (...)` | Exposure existence |
| `fuzzy` | `ILIKE '%x%'` | Approximate text |

## Filter Flow

### 1. Quick Filters
Simple toggle filters defined in `lib/store.ts`:

```typescript
const quickFilters = [
  { id: "equity", label: "Equity", filterCondition: { column: "category", operator: "contains", value: "Blend" } },
  { id: "us", label: "US", filterCondition: { column: "region", operator: "equals", value: "US" } },
  // ...
];
```

Toggling adds/removes from `activeQuickFilters` array.

### 2. Active Filters (Chips)
Display filters from `querySpec.filters` tree.

```typescript
// Flatten nested groups to get all conditions
const getAllConditions = (group: FilterGroup): FilterCondition[] => {
  const conditions: FilterCondition[] = [];
  for (const child of group.children) {
    if (isFilterGroup(child)) {
      conditions.push(...getAllConditions(child));
    } else {
      conditions.push(child);
    }
  }
  return conditions;
};
```

### 3. Advanced Filters Modal
Three-column interface:

**Column 1: Categories**
- General, Costes, Rentabilidades, Riesgo, Exposición, Otros
- Nested subcategories for Exposición

**Column 2: Available Filters**
- Filters for selected category
- Click to configure

**Column 3: Applied Filters**
- Visual tree of FilterGroups
- AND/OR selector
- Remove individual filters
- Add new groups

### 4. Filter Configuration
When adding a filter:

1. Select filter from Column 2
2. Mini-form appears with:
   - Operator dropdown (based on dataType)
   - Value input (text/number/select)
3. Click "Añadir" to add to working filters
4. Click "Aplicar" to commit to store

## Example Filter Trees

### Simple (AND only)
```
Root (AND)
├── fund_type = "renta_variable"
├── ter < 0.015
└── rating >= 4
```

### Complex (Nested OR)
```
Root (AND)
├── fund_type = "renta_variable"
├── ter < 0.015
└── Group (OR)
    ├── region = "US"
    └── region = "Europe"
```

## Future: Exposure Filters

When backend is ready, exposure filters generate subqueries:

```sql
-- Filter: exposure country USA > 20%
EXISTS (
  SELECT 1 FROM exposures e
  WHERE e.instrument_id = f.id
    AND e.exposure_type = 'countries'
    AND e.exposure_subtype = 'USA'
    AND e.weight > 0.20
)
```

Currently mocked - filter by `region` column instead.

## Utility Functions

```typescript
// lib/utils.ts
function isFilterGroup(item: any): item is FilterGroup {
  return "logicalOperator" in item && "children" in item;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}
```
