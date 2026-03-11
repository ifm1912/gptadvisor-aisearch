# Claude Code - GPTAdvisor AI Search

## CRITICAL RULES

- **NEVER operate on the production server** (SSH, Docker, deploys) unless the user **explicitly** says "production" or "producción". By default, all commands (build, deploy, run) are LOCAL.

---

## Project Overview

Investment fund search system with natural language queries. A ReAct agent (LangGraph) interprets user queries, generates structured filters (QuerySpec), and executes searches on PostgreSQL with ~50,000 funds.

**Monorepo**: `/backend` (Python/FastAPI) + `/frontend` (Next.js)

---

## Quick Start

```bash
# Backend
cd backend
.\.venv\Scripts\Activate.ps1
.\.venv\Scripts\python -m uvicorn app.main:app --reload

# Frontend
cd frontend
npm run dev
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [`docs/shared/architecture.md`](docs/shared/architecture.md) | System architecture overview |
| [`docs/shared/query-spec.md`](docs/shared/query-spec.md) | QuerySpec reference (central data structure) |
| [`docs/backend/architecture.md`](docs/backend/architecture.md) | Backend structure and patterns |
| [`docs/backend/query-builder.md`](docs/backend/query-builder.md) | QuerySpec → SQL compilation |
| [`docs/backend/agent.md`](docs/backend/agent.md) | LangGraph agent guide |
| [`docs/frontend/architecture.md`](docs/frontend/architecture.md) | Frontend structure and state |
| [`docs/frontend/components.md`](docs/frontend/components.md) | Component reference |
| [`docs/frontend/branding.md`](docs/frontend/branding.md) | Runtime branding system (CSS vars, seeds, generator) |
| [`docs/frontend/i18n.md`](docs/frontend/i18n.md) | Internationalization (dictionaries, useTranslation, patterns) |
| [`docs/data-model.md`](docs/data-model.md) | Database schema (instruments, exposures) |
| [`docs/api-contracts.md`](docs/api-contracts.md) | API endpoints and contracts |
| [`docs/plan.md`](docs/plan.md) | Implementation plan and progress |

---

## Tech Stack

### Backend
- **Python 3.13** + FastAPI (async)
- **LangGraph** for AI agent (ReAct pattern)
- **SQLAlchemy 2.0** (async) + asyncpg
- **Pydantic v2** for validation

### Frontend
- **Next.js 14** (App Router)
- **TypeScript** + **Zustand** (state)
- **TanStack Query** (server state)
- **shadcn/ui** + Tailwind CSS

### Database
- **PostgreSQL** with **pg_trgm** (fuzzy search)

---

## Project Structure

```
gptadvisor-aisearch/
├── backend/
│   └── app/
│       ├── main.py              # FastAPI app
│       ├── core/                # Config, DB, exceptions
│       ├── schemas/             # Pydantic models
│       ├── services/            # Business logic
│       ├── query_builder/       # QuerySpec → SQL
│       ├── agent/               # LangGraph AI agent
│       │   ├── graph.py         # ReAct agent
│       │   ├── prompts/         # System prompt
│       │   └── tools/           # execute_query tool
│       └── api/v1/endpoints/    # HTTP routes
│
└── frontend/
    ├── app/                     # Next.js pages
    ├── components/
    │   ├── ui/                  # shadcn/ui
    │   ├── search/              # SearchBar, Filters
    │   ├── table/               # DataTable
    │   └── filters/             # SimpleFiltersModal (active), query-builder (deprecated)
    ├── lib/
    │   ├── store.ts             # Zustand (QuerySpec state)
    │   ├── api.ts               # API client
    │   └── hooks/               # TanStack Query hooks
    └── types/                   # TypeScript interfaces
```

---

## Core Concepts

### QuerySpec
Central data structure for all searches. See [`docs/shared/query-spec.md`](docs/shared/query-spec.md).

```typescript
interface QuerySpec {
  base: "instruments";
  filters: FilterGroup;      // Tree of AND/OR conditions
  columns: string[];
  sort: SortCriteria[];
  page: number;
  pageSize: number;
}
```

### Filter Types

1. **Column Filter**: Direct table column filtering
   ```json
   {"type": "column", "column": "asset_type", "operator": "equals", "value": "Equity"}
   ```

2. **Exposure Filter**: Fund holdings/exposures via subquery
   ```json
   {"type": "exposure", "exposureType": "equitysector", "exposureSubtype": "Technology", "operator": "exists"}
   ```

### Fuzzy Search (pg_trgm)
- `%` (similarity) → `name` column
- `%>` (word_similarity) → `management_company_name`, `focus_list`
- `ILIKE` → `top10positions` in exposures

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/search/nl` | POST | Natural language → QuerySpec (AI) |
| `/api/v1/search/structured` | POST | QuerySpec → Results |
| `/api/v1/search/quick` | GET | Quick text search |
| `/api/v1/filters/categories` | GET | Filter definitions |
| `/api/v1/filters/exposure-options` | GET | Exposure subtypes |
| `/api/v1/schema` | GET | Full schema for agent |

---

## Development Commands

### Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1

# Run server
.\.venv\Scripts\python -m uvicorn app.main:app --reload

# Run tests
.\.venv\Scripts\python -m pytest tests/ -v

# Install dependencies
.\.venv\Scripts\pip install -e ".[dev]"
```

### Frontend

```bash
cd frontend
npm run dev      # Start dev server
npm run build    # Production build
npm run lint     # ESLint
```

---

## LLM Configuration

```env
# Provider selection
LLM_PROVIDER=anthropic  # or "openai"

# OpenAI
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-5-haiku-latest
```

---

## Key Files

### Backend
- `app/main.py` - FastAPI app, exception handlers
- `app/core/config.py` - Settings (pydantic-settings)
- `app/schemas/query.py` - QuerySpec, FilterCondition, FilterGroup
- `app/query_builder/compiler.py` - SQL generation
- `app/agent/graph.py` - LangGraph ReAct agent
- `app/agent/prompts/system.md` - Agent system prompt

### Frontend
- `lib/store.ts` - Zustand state (QuerySpec management)
- `lib/api.ts` - Backend API client
- `lib/hooks/useSearchQuery.ts` - TanStack Query hooks
- `lib/brand/` - **Runtime branding system** (CSS vars, BrandProvider, generator)
- `lib/brand/brand.config.ts` - Static brand config (safe for server/tailwind imports)
- `components/search/SearchBar.tsx` - Quick search
- `components/table/DataTable.tsx` - Results display
- `components/filters/SimpleFiltersModal.tsx` - **Advanced filters (ACTIVE)**
- `components/filters/query-builder/` - Complex filters (DEPRECATED, not in use)
- `components/filters/filter-config.ts` - Filter categories and definitions
- `lib/i18n/` - **Internationalization** (dictionaries, hook, translation utility)

---

## Runtime Branding System

Multi-brand theming via CSS variables + React context. See [`docs/frontend/branding.md`](docs/frontend/branding.md) for full details.

- **Input**: `BrandSeed` con solo `primaryColor`, `secondaryColor`, `logo`, `favicon` (~10 líneas por marca)
- **Generación**: `generateBrand(seed)` deriva escala 50-900, hover, chart colors via HSL
- **Runtime**: CSS vars en `:root` + `BrandProvider` (React context) + `useBrand()` hook
- **Tailwind**: primary/accent referencian CSS vars; background, text, state, border siguen hardcodeados
- **SSR**: inline `<style>` en `layout.tsx` previene FOUC
- **Importante**: `tailwind.config.ts` importa de `lib/brand/brand.config` (no del barrel, que incluye React)
- **Nueva marca**: crear seed en `lib/brand/brands/`, añadir a `brands/index.ts`
- **Dev**: `switchBrand('bankinter')` en consola del browser cambia toda la UI
- **Pendiente**: falta integrar el cambio de marca en el **panel de admin** (la infraestructura runtime está lista, pero solo se expone via env var `NEXT_PUBLIC_BRAND` y consola)

---

## Custom Instrument Logos

Override de logos para gestoras y fondos individuales via `backend/data/logos.json` (registro JSON) + imágenes en `backend/static/uploads/logos/`. El frontend carga el registro una vez (`GET /logos/registry`) via `LogoRegistryProvider` y `InstrumentLogo` lo consulta como primera opción en su cadena de fallback (override ISIN → override gestora → FMP → Google Favicon → iniciales). Para subir: `POST /admin/logos/company` o `POST /admin/logos/fund`.

---

## Internationalization (i18n)

Runtime multi-language via dictionaries + React hook. See [`docs/frontend/i18n.md`](docs/frontend/i18n.md) for full details.

- **Diccionarios**: `lib/i18n/es.ts` (source of truth) + `lib/i18n/en.ts` (typed contra `es.ts`)
- **Hook**: `const { t, lang } = useTranslation()` — lee locale del brand profile
- **Patrón componente**: `import { useTranslation } from "@/lib/i18n"`, luego `t("clave")`
- **Locale Intl**: nunca hardcodear `"es-ES"` → usar `lang === "en" ? "en-US" : "es-ES"`
- **Interpolación**: `t("product.askAbout").replace("{name}", fundName)`
- **Fuera de React**: `getTranslation("en")` para config files / utils
- **Nueva clave**: añadir en `es.ts` + `en.ts` (TypeScript fuerza que ambos tengan las mismas claves)
- **Cobertura**: Homepage, tabla, filtros, panel AI, ficha producto (18 componentes), charts, compra, admin

---

## Technical Decisions

1. **QuerySpec as single source of truth** - Same structure for UI, API, and AI
2. **Parameterized SQL only** - Security against injection
3. **Exposure filters use EXISTS subqueries** - Performance on large dataset
4. **LLM provider configurable** - OpenAI or Anthropic via env vars
5. **No default filters** - User controls all filtering
6. **Agent tests queries** - execute_query tool validates before returning
7. **Simplified filters UI** - `SimpleFiltersModal` hides AND/OR complexity from users:
   - All filters combined with AND automatically
   - Multi-select on categories creates internal OR groups
   - Operators simplified per data type (range for numbers, fuzzy for text, etc.)

---

## Testing

- **48 tests** currently passing
- `tests/test_query_builder.py` - 35 unit tests (SQL compilation)
- `tests/test_api.py` - 13 integration tests (endpoints)

```bash
cd backend
.\.venv\Scripts\python -m pytest tests/ -v --tb=short
```

---

## Progress Status

| Iteration | Description | Status |
|-----------|-------------|--------|
| 1 | Backend Foundation | ✅ Done |
| 2 | Query Builder | ✅ Done |
| 3 | API Endpoints | ✅ Done |
| 4 | Agent LangGraph | ✅ Done |
| 5 | Search NL Testing | ⏳ Pending (needs LLM testing) |
| 6 | Frontend Integration | ✅ Done |

---

## Common Tasks

### Add a new column filter
1. Add to `COLUMN_TYPES` in `backend/app/query_builder/operators.py`
2. Add to filter categories in `frontend/components/filters/filter-config.ts`

### Add a new exposure type
1. Add to `ExposureType` literal in `backend/app/schemas/query.py`
2. Add to `VALID_EXPOSURE_TYPES` in `backend/app/query_builder/operators.py`
3. Update agent prompt in `backend/app/agent/prompts/system.md`

### Modify agent behavior
Edit `backend/app/agent/prompts/system.md` - contains full schema and examples

---

## Debugging

### Backend logs
```python
import logging
logging.getLogger("app").setLevel(logging.DEBUG)
```

### Frontend state
```javascript
// In browser console
window.__ZUSTAND_DEVTOOLS__ // If devtools enabled
```

### SQL generated
Check backend logs for compiled SQL and parameters.

---

## Environment Variables

### Backend (.env)
```env
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/db
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
LOG_LEVEL=INFO
DEBUG=false
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_BRAND=santander  # or "bankinter" — selects default brand at build time
```
