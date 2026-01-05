# System Architecture

**GPTAdvisor AI Search - Technical Architecture Overview**

---

## System Overview

```
                                    ┌─────────────────────────┐
                                    │      User Browser       │
                                    │    (React Frontend)     │
                                    └───────────┬─────────────┘
                                                │
                                                ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (Next.js)                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────┐ │
│  │  SearchBar  │  │ QueryBuilder│  │  DataTable  │  │   Zustand Store      │ │
│  │  (Quick)    │  │ (Advanced)  │  │  (Results)  │  │   (QuerySpec State)  │ │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────────┬───────────┘ │
│         │                │                │                    │             │
│         └────────────────┼────────────────┴────────────────────┘             │
│                          │                                                    │
│                    ┌─────┴─────┐                                             │
│                    │ API Layer │  (TanStack Query + api.ts)                  │
│                    └─────┬─────┘                                             │
└──────────────────────────┼────────────────────────────────────────────────────┘
                           │ HTTP/JSON
                           ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND (FastAPI)                                │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────────┐│
│  │ API Layer (api/v1/endpoints/)                                            ││
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     ││
│  │  │ search.py   │  │ filters.py  │  │ schema.py   │  │ (router.py) │     ││
│  │  │ /nl         │  │ /categories │  │ /schema     │  │             │     ││
│  │  │ /structured │  │ /exposure-  │  │             │  │             │     ││
│  │  │ /quick      │  │  options    │  │             │  │             │     ││
│  │  └──────┬──────┘  └─────┬───────┘  └──────┬──────┘  └─────────────┘     ││
│  └─────────┼───────────────┼─────────────────┼──────────────────────────────┘│
│            │               │                 │                                │
│  ┌─────────┴───────────────┴─────────────────┴──────────────────────────────┐│
│  │ Service Layer (services/)                                                ││
│  │  ┌──────────────────┐  ┌──────────────────┐                              ││
│  │  │ search_service   │  │ schema_service   │                              ││
│  │  │ - search_structured  │ - get_filter_    │                              ││
│  │  │ - search_nl       │  │   categories     │                              ││
│  │  │ - quick_search    │  │ - get_schema     │                              ││
│  │  └─────────┬────────┘  └──────────────────┘                              ││
│  └────────────┼─────────────────────────────────────────────────────────────┘│
│               │                                                               │
│  ┌────────────┼─────────────────────────────────────────────────────────────┐│
│  │            ▼                                                             ││
│  │  ┌──────────────────────────────────────┐                                ││
│  │  │       Query Builder (query_builder/) │                                ││
│  │  │  ┌─────────────┐  ┌───────────────┐  │                                ││
│  │  │  │ compiler.py │  │ operators.py  │  │                                ││
│  │  │  │ QuerySpec   │  │ COLUMN_TYPES  │  │                                ││
│  │  │  │  → SQL      │  │ OPERATORS     │  │                                ││
│  │  │  └──────┬──────┘  └───────────────┘  │                                ││
│  │  └─────────┼────────────────────────────┘                                ││
│  │            │                                                             ││
│  │  ┌─────────┼───────────────────────────────────────────────────────────┐││
│  │  │         ▼        Agent (agent/)                                     │││
│  │  │  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────┐│││
│  │  │  │    graph.py      │  │   prompts/       │  │     tools/         ││││
│  │  │  │  LangGraph Agent │  │   system.md      │  │   query_tool.py    ││││
│  │  │  │  (ReAct pattern) │  │   (Full schema)  │  │   execute_query()  ││││
│  │  │  └─────────┬────────┘  └──────────────────┘  └─────────┬──────────┘│││
│  │  │            │                                           │           │││
│  │  │            └───────────────────────────────────────────┘           │││
│  │  │                         (Agent tests queries)                      │││
│  │  └────────────────────────────────────────────────────────────────────┘││
│  └────────────────────────────────────────────────────────────────────────┘│
│                                      │                                      │
└──────────────────────────────────────┼──────────────────────────────────────┘
                                       │ SQL (asyncpg)
                                       ▼
                          ┌─────────────────────────┐
                          │      PostgreSQL         │
                          │  ┌─────────────────┐    │
                          │  │   instruments   │    │
                          │  │   (~50K rows)   │    │
                          │  └────────┬────────┘    │
                          │           │             │
                          │  ┌────────▼────────┐    │
                          │  │    exposures    │    │
                          │  │   (1:N relation)│    │
                          │  └─────────────────┘    │
                          │                         │
                          │  pg_trgm extension      │
                          │  (fuzzy search)         │
                          └─────────────────────────┘
```

---

## Data Flow

### 1. Quick Search Flow
```
User types in SearchBar
      │
      ▼
Zustand: setQuickSearchTerm(term)
      │
      ▼
Store creates search text FilterGroup (OR):
  - name: fuzzy
  - isin: contains
  - management_company_name: fuzzy
      │
      ▼
useSearchQuery hook triggers API call
      │
      ▼
POST /api/v1/search/structured
      │
      ▼
SearchService.search_structured()
      │
      ▼
QueryCompiler.compile(QuerySpec) → SQL + params
      │
      ▼
Execute SQL → PostgreSQL
      │
      ▼
Return results + pagination
```

### 2. Natural Language Search Flow
```
User enters NL query in SearchBar
      │
      ▼
POST /api/v1/search/nl { query: "..." }
      │
      ▼
SearchService.search_nl(query, db)
      │
      ▼
LangGraph Agent (ReAct):
  1. Analyze user query
  2. Decide filter types
  3. Build QuerySpec
  4. execute_query() to test
  5. Evaluate results
  6. Iterate if needed (max 2)
      │
      ▼
Return { querySpec, aiMessage, followUps }
      │
      ▼
Frontend applies QuerySpec to store
      │
      ▼
POST /api/v1/search/structured with QuerySpec
      │
      ▼
Display results
```

### 3. Advanced Filter Flow
```
User opens QueryBuilder modal
      │
      ▼
Build filters visually (drag & drop)
      │
      ▼
FilterGroup tree in Zustand store
      │
      ▼
POST /api/v1/search/structured
      │
      ▼
Same compilation path as Quick Search
```

---

## Component Responsibilities

### Frontend

| Component | Responsibility |
|-----------|----------------|
| **SearchBar** | Quick text search, NL search toggle |
| **QueryBuilder** | Visual filter builder (advanced) |
| **DataTable** | Results display, sorting, pagination |
| **ActiveFilters** | Show/remove current filters |
| **QuickFilters** | One-click common filters |
| **Zustand Store** | QuerySpec state management |
| **API Layer** | Backend communication (TanStack Query) |

### Backend

| Module | Responsibility |
|--------|----------------|
| **api/v1/** | HTTP endpoints, request validation |
| **services/** | Business logic, orchestration |
| **query_builder/** | QuerySpec → SQL compilation |
| **agent/** | LangGraph NL understanding |
| **schemas/** | Pydantic models (validation) |
| **core/** | Config, database, exceptions |

---

## Key Technologies

### Frontend Stack
- **Next.js 14**: App Router, React Server Components
- **TypeScript**: Static typing
- **Zustand**: Lightweight state management
- **TanStack Query**: Server state & caching
- **shadcn/ui**: Accessible UI components
- **Tailwind CSS**: Utility-first styling

### Backend Stack
- **FastAPI**: Async Python web framework
- **SQLAlchemy 2.0**: Async database operations
- **LangGraph**: Agent framework (ReAct pattern)
- **Pydantic v2**: Data validation
- **asyncpg**: PostgreSQL async driver

### Database
- **PostgreSQL**: Primary database
- **pg_trgm**: Trigram similarity for fuzzy search

### LLM
- **OpenAI GPT-4o**: Default NL processing
- **Anthropic Claude**: Alternative provider

---

## Security Considerations

1. **SQL Injection**: All queries use parameterized SQL via SQLAlchemy
2. **Input Validation**: Pydantic schemas validate all inputs
3. **CORS**: Configured for specific origins
4. **Rate Limiting**: `/search/nl` endpoint is rate-limited (10/min)
5. **No Auth (MVP)**: Future: Supabase Auth integration

---

## Performance Targets

| Metric | Target |
|--------|--------|
| Structured Search (P95) | < 500ms |
| NL Search (P95) | < 5 seconds |
| Agent iterations | Max 5 |
| LLM timeout | 30 seconds |
| Default page size | 25 items |

---

*See also: [QuerySpec Reference](./query-spec.md) | [API Contracts](../api-contracts.md)*
