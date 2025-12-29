# API Integration Guide

## Endpoints

### POST /api/search/nl
Natural language search using AI agent.

**Request:**
```json
{
  "query": "fondos de renta variable con exposición a tecnología",
  "page": 1,
  "pageSize": 25
}
```

**Response:**
```json
{
  "data": [...],
  "querySpec": { ... },
  "pagination": { "page": 1, "pageSize": 25, "totalCount": 47, "totalPages": 2 },
  "aiMessage": "He encontrado 47 fondos...",
  "followUps": ["¿Quieres ver solo fondos con TER < 1%?"]
}
```

### POST /api/search/structured
Direct QuerySpec search (no AI, fast).

**Request:**
```json
{
  "querySpec": {
    "base": "funds",
    "filters": { "id": "root", "logicalOperator": "AND", "children": [...] },
    "columns": ["name", "isin", "ter", "ytd_return"],
    "sort": [{ "column": "aum", "direction": "DESC" }],
    "page": 1,
    "pageSize": 25
  }
}
```

**Response:** Same as /nl but without `aiMessage` and `followUps`.

### GET /api/filters/categories
Filter categories for advanced modal.

### GET /api/filters/exposure-options?type=countries
Dynamic exposure values.

## Integration Pattern

```typescript
// In lib/api.ts (to be created)
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function searchNL(query: string, page = 1, pageSize = 25) {
  const res = await fetch(`${API_BASE}/api/search/nl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, page, pageSize }),
  });
  return res.json();
}

export async function searchStructured(querySpec: QuerySpec) {
  const res = await fetch(`${API_BASE}/api/search/structured`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ querySpec }),
  });
  return res.json();
}
```

## When to Use Each Endpoint

| Action | Endpoint |
|--------|----------|
| User types natural language query | `/api/search/nl` |
| User removes a filter chip | `/api/search/structured` |
| User adds filter from modal | `/api/search/structured` |
| User changes page | `/api/search/structured` |
| User clicks column to sort | `/api/search/structured` |
| User clicks follow-up suggestion | `/api/search/nl` |

## Error Handling

```typescript
interface APIError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  }
}
```

Error codes:
- `INVALID_FILTER` - Invalid filter configuration
- `INVALID_COLUMN` - Column doesn't exist
- `AGENT_TIMEOUT` - AI agent took too long
