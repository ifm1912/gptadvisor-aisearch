# Query Builder Guide

**QuerySpec → SQL Compilation**

---

## Overview

The Query Builder compiles `QuerySpec` objects into parameterized SQL queries. It handles:

- Column filters with various operators
- Exposure filters with EXISTS subqueries
- Nested AND/OR filter groups
- Fuzzy search with pg_trgm extension
- Pagination and sorting

---

## Files

| File | Purpose |
|------|---------|
| `compiler.py` | Main compilation logic |
| `operators.py` | SQL operators, column types, fuzzy config |
| `validators.py` | QuerySpec validation |
| `__init__.py` | Exports `compile_query()` |

---

## Usage

```python
from app.query_builder import compile_query
from app.schemas import QuerySpec

# Create or receive QuerySpec
query_spec = QuerySpec(
    filters=FilterGroup(
        id="root",
        logical_operator="AND",
        children=[
            FilterCondition(
                id="f1",
                type="column",
                column="asset_type",
                operator="equals",
                value="Equity"
            )
        ]
    ),
    columns=["name", "isin", "asset_type"],
    sort=[SortCriteria(column="name", direction="ASC")],
    page=1,
    page_size=25
)

# Compile to SQL
compiled = compile_query(query_spec)

# Use with SQLAlchemy
result = await db.execute(text(compiled.sql), compiled.params)
count = await db.execute(text(compiled.count_sql), compiled.params)
```

---

## CompiledQuery Output

```python
@dataclass
class CompiledQuery:
    sql: str           # Main query with SELECT, WHERE, ORDER BY, LIMIT
    count_sql: str     # COUNT query (no pagination/ordering)
    params: dict       # Named parameters
```

---

## Operator Types

### Comparison Operators

| Operator | SQL | Example |
|----------|-----|---------|
| `equals` | `column = :p` | `asset_type = 'Equity'` |
| `not_equals` | `column != :p` | `product_type != 'ETF'` |
| `gt` | `column > :p` | `ytd_rate_of_return > 0.1` |
| `gte` | `column >= :p` | `sharpe_ratio_1y >= 1` |
| `lt` | `column < :p` | `total_expense_ratio < 0.01` |
| `lte` | `column <= :p` | `drawdown_1y <= -0.1` |

### Range Operators

| Operator | SQL | Value Format |
|----------|-----|--------------|
| `between` | `column BETWEEN :min AND :max` | `[min, max]` |
| `in` | `column IN (:v1, :v2, ...)` | `[v1, v2, ...]` |
| `not_in` | `column NOT IN (:v1, :v2, ...)` | `[v1, v2, ...]` |

### Text Operators

| Operator | SQL | Notes |
|----------|-----|-------|
| `contains` | `column ILIKE '%value%'` | Case-insensitive |
| `not_contains` | `column NOT ILIKE '%value%'` | Case-insensitive |
| `fuzzy` | `column % :value` or `column %> :value` | pg_trgm |

### Null Operators

| Operator | SQL | Value |
|----------|-----|-------|
| `is_empty` | `column IS NULL` | Not needed |
| `is_not_empty` | `column IS NOT NULL` | Not needed |

### Exposure Operators

| Operator | SQL | Usage |
|----------|-----|-------|
| `exists` | `EXISTS (subquery)` | Check exposure exists |
| `fuzzy` | `subtype %> :value` | top10positions only |
| Weight ops | `weight > :value` | Exposure weight threshold |

---

## Fuzzy Search Configuration

Three types of fuzzy columns:

### 1. Similarity (`%` operator)
Used for: `name`

```python
FUZZY_SIMILARITY_COLUMNS = {"name"}
```

Best for matching entire fund names with typos:
- "Fidlity" → finds "Fidelity"
- "Blckrock" → finds "BlackRock"

### 2. Word Similarity (`%>` operator)
Used for: `management_company_name`, `focus_list`

```python
FUZZY_WORD_SIMILARITY_COLUMNS = {"management_company_name", "focus_list"}
```

Best for matching individual words within text:
- "Favortos" → finds "Favoritos Andbank"

### 3. Exposure Fuzzy (top10positions)
Uses `%>` on `exposure_subtype`:

```sql
EXISTS (
  SELECT 1 FROM exposures e
  WHERE e.instrument_id = i.id
    AND e.exposure_type = 'top10positions'
    AND e.exposure_subtype %> 'Nvidia'
)
```

---

## Exposure Subquery Generation

### Basic Exists

```python
# Input
{
  "type": "exposure",
  "exposureType": "equitysector",
  "exposureSubtype": "Technology",
  "operator": "exists"
}
```

```sql
EXISTS (
  SELECT 1 FROM exposures e
  WHERE e.instrument_id = i.id
    AND e.exposure_type = :exp_type_1
    AND e.exposure_subtype = :exp_subtype_1
)
```

### Weight Filter

```python
# Input
{
  "type": "exposure",
  "exposureType": "countries",
  "exposureSubtype": "USA",
  "exposureField": "weight",
  "operator": "gt",
  "value": 0.5
}
```

```sql
EXISTS (
  SELECT 1 FROM exposures e
  WHERE e.instrument_id = i.id
    AND e.exposure_type = :exp_type_1
    AND e.exposure_subtype = :exp_subtype_1
    AND e.weight > :weight_1
)
```

### Top 10 Positions (Fuzzy)

```python
# Input
{
  "type": "exposure",
  "exposureType": "top10positions",
  "operator": "fuzzy",
  "value": "Apple"
}
```

```sql
EXISTS (
  SELECT 1 FROM exposures e
  WHERE e.instrument_id = i.id
    AND e.exposure_type = :exp_type_1
    AND e.exposure_subtype %> :fuzzy_1
)
```

---

## Nested Group Compilation

Groups are compiled recursively:

```python
# Input
{
  "id": "root",
  "logicalOperator": "AND",
  "children": [
    {
      "id": "g1",
      "logicalOperator": "OR",
      "children": [
        {"type": "column", "column": "asset_type", "operator": "equals", "value": "Equity"},
        {"type": "column", "column": "asset_type", "operator": "equals", "value": "Mixed"}
      ]
    },
    {"type": "column", "column": "total_expense_ratio", "operator": "lt", "value": 0.01}
  ]
}
```

```sql
WHERE (i.asset_type = :p_1 OR i.asset_type = :p_2) AND i.total_expense_ratio < :p_3
```

---

## Parameter Naming

Parameters use prefixes for clarity:

| Prefix | Usage |
|--------|-------|
| `p_N` | Column filter values |
| `exp_type_N` | Exposure type |
| `exp_subtype_N` | Exposure subtype |
| `weight_N` | Weight values |
| `fuzzy_N` | Fuzzy search values |
| `limit` | Page size |
| `offset` | Page offset |

---

## Validation

Before compilation, QuerySpec is validated:

1. **Column validation**: All columns exist in schema
2. **Operator validation**: Operator valid for column type
3. **Exposure type validation**: Valid exposure type
4. **Depth check**: Max nesting depth (5 levels)
5. **Children check**: Max conditions per group (20)

```python
from app.query_builder.validators import validate_query_spec

try:
    validate_query_spec(query_spec)
except InvalidQuerySpecError as e:
    # Handle validation error
```

---

## Column Types Reference

See `operators.py` for complete mapping:

```python
COLUMN_TYPES = {
    # Text
    "name": DataType.TEXT,
    "isin": DataType.TEXT,
    "management_company_name": DataType.TEXT,

    # Categories
    "asset_type": DataType.CATEGORY,
    "product_type": DataType.CATEGORY,
    "geography": DataType.CATEGORY,

    # Numbers
    "risk": DataType.NUMBER,
    "sharpe_ratio_1y": DataType.NUMBER,

    # Percentages
    "total_expense_ratio": DataType.PERCENT,
    "ytd_rate_of_return": DataType.PERCENT,

    # Booleans (S/N in DB)
    "transferable": DataType.BOOLEAN,
    "fund_of_funds_indicator": DataType.BOOLEAN,
}
```

---

*See also: [Backend Architecture](./architecture.md) | [QuerySpec Reference](../shared/query-spec.md)*
