# Implementation Plan: GPTAdvisor AI Search

**Feature:** Buscador de Fondos con Lenguaje Natural
**Branch:** `main`
**Fecha:** Diciembre 2024
**Spec:** [init.md](./init.md)

---

## 1. Summary

Sistema de búsqueda de fondos de inversión que permite consultas en lenguaje natural. Un agente ReAct (LangGraph) interpreta las consultas del usuario, genera filtros estructurados (QuerySpec), y ejecuta búsquedas sobre una base de datos PostgreSQL con ~50,000 fondos.

**Enfoque técnico:**
- Monorepo con `/backend` (Python/FastAPI) y `/frontend` (Next.js)
- Agente LangGraph con 3 tools: `get_schema`, `execute_query`, `generate_response`
- QuerySpec como estructura central compartida entre frontend y backend
- Dos endpoints: `/search/nl` (con IA) y `/search/structured` (sin IA)

---

## 2. Technical Context (Tech Stack)

### 2.1 Backend

| Aspecto | Decisión |
|---------|----------|
| **Language** | Python 3.13 |
| **Framework** | FastAPI (async) |
| **Agent Framework** | LangGraph |
| **LLM Provider** | OpenAI (vía langchain-openai) |
| **LLM Model** | gpt-4o (configurable) |
| **Database** | PostgreSQL (acceso solo a vistas) |
| **ORM** | SQLAlchemy 2.0 (async) |
| **Validation** | Pydantic v2 |
| **Package Manager** | uv |

**Primary Dependencies:**
```
fastapi>=0.115.0
uvicorn[standard]>=0.32.0
langgraph>=0.2.0
langchain-openai>=0.2.0
sqlalchemy[asyncio]>=2.0.0
asyncpg>=0.30.0
pydantic>=2.10.0
pydantic-settings>=2.6.0
python-dotenv>=1.0.0
```

### 2.2 Frontend

| Aspecto | Decisión |
|---------|----------|
| **Framework** | Next.js 14.2.3 (App Router) |
| **Language** | TypeScript 5.4.5 |
| **UI Library** | React 18.3.1 |
| **State Management** | Zustand 4.5.2 |
| **UI Components** | shadcn/ui (Radix UI primitives) |
| **Styling** | Tailwind CSS 3.4.3 |
| **Icons** | Lucide React |
| **Animations** | Framer Motion |

### 2.3 Infrastructure

| Aspecto | Decisión |
|---------|----------|
| **Target Platform** | Azure (futuro) |
| **Database Hosting** | PostgreSQL existente |
| **Containerization** | Docker (para desarrollo local) |
| **CI/CD** | No prioritario en MVP |

### 2.4 Performance Goals

| Métrica | Objetivo |
|---------|----------|
| Búsqueda NL (P95) | < 5 segundos |
| Búsqueda Structured (P95) | < 500ms |
| Agent max iterations | 5 |
| LLM timeout | 30 segundos |
| Paginación | 25 items por defecto |

### 2.5 Constraints

| Constraint | Descripción |
|------------|-------------|
| **Acceso BD** | Tablas `instruments` y `exposures` (no "funds" como en init.md) |
| **Autenticación** | No requerida en MVP (futuro: Supabase Auth) |
| **Roles** | No hay diferenciación de roles en MVP |
| **Budget LLM** | Rate limiting en endpoint `/search/nl` para controlar costes |
| **Scope** | MVP - funcionalidad core, no features avanzados |
| **CORS** | Requerido - frontend y backend en dominios diferentes |
| **Fuzzy Search** | PostgreSQL pg_trgm extension requerida para búsquedas aproximadas |
| **class_type** | Por defecto filtrar solo retail (`class_type = 1`) |

### 2.6 Testing Strategy

| Tipo | Herramienta | Cobertura |
|------|-------------|-----------|
| Backend Unit | pytest | Mínima (query builder, validaciones críticas) |
| Backend Integration | pytest + httpx | Endpoints principales |
| Frontend Unit | Vitest (opcional) | Mínima |
| E2E | No en MVP | - |

### 2.7 Code Standards

| Aspecto | Herramienta |
|---------|-------------|
| Python Linting | ruff |
| Python Formatting | ruff format |
| Python Type Checking | pyright (opcional) |
| JS/TS Linting | ESLint (next lint) |
| JS/TS Formatting | Prettier (opcional) |
| Commits | Conventional commits (recomendado) |

---

## 3. Constitution Check (GATE)

| Principio | Status | Notas |
|-----------|--------|-------|
| No over-engineering | PASS | MVP scope, sin features extras |
| Solución simple | PASS | Arquitectura clara con 2 endpoints |
| Sin abstracciones prematuras | PASS | Query builder directo, sin capas innecesarias |
| Código legible | PASS | Estándares básicos con ruff/eslint |
| Testing proporcional | PASS | Testing mínimo apropiado para MVP |

---

## 4. Project Structure

### 4.1 Estructura de Documentación

```
docs/
├── init.md                 # Especificación funcional (existente)
├── plan.md                 # Este documento
├── api-contracts.md        # Contratos de API (Phase 1)
├── data-model.md           # Modelo de datos/vistas (Phase 1)
└── decisions/              # ADRs si son necesarios
    └── 001-langgraph-react-agent.md
```

### 4.2 Estructura de Código

```
gptadvisor-aisearch/
├── docs/                           # Documentación
│   ├── init.md
│   ├── plan.md
│   ├── data-model.md
│   └── api-contracts.md
│
├── backend/                        # API Python
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                # FastAPI app factory + exception handlers
│   │   │
│   │   ├── core/                  # Configuración central
│   │   │   ├── __init__.py
│   │   │   ├── config.py          # Settings (pydantic-settings)
│   │   │   ├── database.py        # Async SQLAlchemy session
│   │   │   └── exceptions.py      # Custom exceptions + error codes
│   │   │
│   │   ├── api/                   # API layer
│   │   │   ├── __init__.py
│   │   │   ├── dependencies.py    # Shared dependencies (DB, future auth)
│   │   │   └── v1/                # API v1 (versionado)
│   │   │       ├── __init__.py
│   │   │       ├── router.py      # Agrega todos los endpoints v1
│   │   │       └── endpoints/
│   │   │           ├── __init__.py
│   │   │           ├── search.py      # POST /search/nl, /search/structured
│   │   │           ├── filters.py     # GET /filters/categories, /exposure-options
│   │   │           └── schema.py      # GET /schema
│   │   │
│   │   ├── schemas/               # Pydantic models (request/response)
│   │   │   ├── __init__.py
│   │   │   ├── common.py          # Pagination, ErrorResponse
│   │   │   ├── query.py           # QuerySpec, FilterGroup, FilterCondition
│   │   │   ├── search.py          # SearchNLRequest/Response, etc.
│   │   │   ├── filters.py         # FilterCategory, ExposureOptions
│   │   │   └── schema.py          # SchemaResponse for agent
│   │   │
│   │   ├── services/              # Business logic layer
│   │   │   ├── __init__.py
│   │   │   ├── search_service.py  # Search operations
│   │   │   └── schema_service.py  # Schema/filter metadata
│   │   │
│   │   ├── query_builder/         # Compilador QuerySpec → SQL
│   │   │   ├── __init__.py
│   │   │   ├── compiler.py        # Lógica principal
│   │   │   ├── validators.py      # Validación de QuerySpec
│   │   │   └── operators.py       # Mapeo de operadores
│   │   │
│   │   └── agent/                 # Agente LangGraph
│   │       ├── __init__.py
│   │       ├── graph.py           # Definición del grafo ReAct
│   │       ├── state.py           # AgentState
│   │       ├── prompts.py         # System prompts
│   │       └── tools/
│   │           ├── __init__.py
│   │           ├── get_schema.py
│   │           ├── execute_query.py
│   │           └── generate_response.py
│   │
│   ├── tests/
│   │   ├── __init__.py
│   │   ├── conftest.py            # Fixtures
│   │   ├── test_query_builder.py
│   │   └── test_api.py
│   │
│   ├── pyproject.toml             # Dependencias (uv)
│   ├── .env.example
│   └── .python-version            # 3.13
│
├── frontend/                       # App Next.js (existente)
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── types/
│   ├── package.json
│   └── ...
│
├── docker-compose.yml             # Desarrollo local
├── .gitignore
└── README.md
```

### 4.3 Arquitectura del Backend (FastAPI Best Practices)

| Capa | Carpeta | Responsabilidad |
|------|---------|-----------------|
| **Core** | `core/` | Configuración, database, excepciones |
| **API** | `api/v1/` | Endpoints HTTP, validación de requests |
| **Schemas** | `schemas/` | Modelos Pydantic (request/response) |
| **Services** | `services/` | Lógica de negocio |
| **Query Builder** | `query_builder/` | Compilación QuerySpec → SQL |
| **Agent** | `agent/` | LangGraph ReAct agent |

**Flujo de una request:**
```
Request → API Endpoint → Service → Query Builder → Database
                                 → Agent (solo /search/nl)
```

### 4.3 Structure Decision

**Decisión:** Monorepo con `/backend` y `/frontend` separados.

**Razón:**
- Ecosistemas diferentes (Python vs Node) requieren gestión de dependencias separada
- Permite desarrollo independiente de cada parte
- Facilita futuro despliegue en servicios separados (Azure App Service + Static Web App)
- El frontend ya existe con esta estructura

---

## 5. Phase 0: Outline & Research

### 5.1 Clarifications Resolved

| Item | Decisión |
|------|----------|
| Frontend framework | Next.js 14 (ya existe) |
| State management | Zustand (ya implementado) |
| UI components | shadcn/ui (ya implementado) |
| Python version | 3.13 |
| LLM provider | OpenAI vía LangGraph |
| DB access | Solo vistas, no tablas directas |
| Auth | No en MVP, futuro Supabase |
| Roles | No en MVP |

### 5.2 Research Needed

| Tema | Status | Notas |
|------|--------|-------|
| Vistas disponibles en PostgreSQL | PENDING | Necesario antes de Phase 1 |
| Esquema exacto de columnas/tipos | PENDING | Necesario para data-model.md |
| Valores posibles de exposure_type | PENDING | Para schema del agente |
| Credenciales OpenAI | PENDING | API key para desarrollo |

---

## 6. Phase 1: Design & Contracts

### 6.1 Data Model

**Entregable:** `docs/data-model.md`

Contenido:
- Descripción de las vistas accesibles (`v_funds`, `v_exposures`, etc.)
- Esquema de columnas con tipos
- Valores categóricos (fund_type, exposure_type, etc.)
- Relaciones entre vistas

### 6.2 API Contracts

**Entregable:** `docs/api-contracts.md`

Endpoints a documentar:
- `POST /api/search/nl` - Búsqueda lenguaje natural
- `POST /api/search/structured` - Búsqueda con QuerySpec
- `GET /api/filters/categories` - Categorías de filtros
- `GET /api/filters/exposure-options` - Opciones de exposición
- `GET /api/schema` - Schema para el agente

Para cada endpoint:
- Request schema (Pydantic model)
- Response schema (Pydantic model)
- Códigos de error
- Ejemplos

### 6.3 Shared Types

**QuerySpec** es la estructura central compartida:

```python
# Backend: app/models/query_spec.py
class FilterCondition(BaseModel):
    id: str
    type: Literal["column", "exposure"]
    column: str | None = None
    exposure_type: str | None = None
    exposure_subtype: str | None = None
    exposure_field: Literal["subtype", "weight"] | None = None
    operator: str
    value: Any
    display_label: str | None = None

class FilterGroup(BaseModel):
    id: str
    logical_operator: Literal["AND", "OR"]
    children: list[FilterCondition | "FilterGroup"]

class SortCriteria(BaseModel):
    column: str
    direction: Literal["ASC", "DESC"]

class QuerySpec(BaseModel):
    base: str = "funds"
    filters: FilterGroup
    columns: list[str]
    sort: list[SortCriteria]
    page: int = 1
    page_size: int = 25
```

```typescript
// Frontend: types/index.ts (ya existe parcialmente)
interface FilterCondition {
  id: string;
  type: "column" | "exposure";
  column?: string;
  exposureType?: string;
  exposureSubtype?: string;
  exposureField?: "subtype" | "weight";
  operator: string;
  value: any;
  displayLabel?: string;
}

interface FilterGroup {
  id: string;
  logicalOperator: "AND" | "OR";
  children: (FilterCondition | FilterGroup)[];
}
// ... etc
```

---

## 7. Phase 2: Task Planning Approach

### 7.1 Approach

Las tareas se organizarán en iteraciones cortas siguiendo el orden:

1. **Setup del backend** - Estructura base, configuración, conexión BD
2. **Query Builder** - Compilador QuerySpec → SQL (core del sistema)
3. **Endpoints básicos** - `/search/structured`, `/filters/*`, `/schema`
4. **Agente LangGraph** - Tools, grafo ReAct, prompts
5. **Endpoint NL** - `/search/nl` integrando el agente
6. **Integración frontend** - Conectar con API real

### 7.2 Task Breakdown (High-Level)

**Iteration 1: Backend Foundation**
- Crear estructura de carpetas
- Configurar pyproject.toml con uv
- Implementar config.py con pydantic-settings
- Configurar conexión async a PostgreSQL
- Crear modelos Pydantic (QuerySpec, responses)

**Iteration 2: Query Builder**
- Implementar compiler.py (recursivo para grupos AND/OR)
- Implementar operadores (equals, gt, contains, fuzzy, exists...)
- Implementar filtros de exposición (subqueries EXISTS)
- Implementar paginación y ordenación
- Tests unitarios del compiler

**Iteration 3: API Endpoints (sin IA)**
- GET /api/schema
- GET /api/filters/categories
- GET /api/filters/exposure-options
- POST /api/search/structured
- Tests de integración

**Iteration 4: Agent LangGraph**
- Definir AgentState
- Implementar tool: get_schema
- Implementar tool: execute_query
- Implementar tool: generate_response
- Construir grafo ReAct
- Prompt del sistema

**Iteration 5: Search NL**
- POST /api/search/nl
- Manejo de errores y timeouts
- Logging de queries y resultados

**Iteration 6: Frontend Integration**
- Crear cliente API (lib/api.ts)
- Conectar SearchBar con /search/nl
- Conectar filtros con /search/structured
- Cargar categorías desde /filters/categories
- Testing manual E2E

---

## 8. Complexity Tracking

| Área | Complejidad | Justificación |
|------|-------------|---------------|
| Query Builder | Media-Alta | Recursión para grupos, subqueries para exposiciones |
| Agent LangGraph | Media | Framework establecido, patrón ReAct documentado |
| Frontend integration | Baja | Estructura ya existe, solo conectar API |

**Mitigaciones:**
- Query Builder: Empezar con filtros simples, añadir complejidad incrementalmente
- Agent: Limitar iteraciones (max 5), timeouts claros

---

## 9. Progress Tracking

### Phase 0: Outline & Research
- [x] Definir tech stack
- [x] Analizar código frontend existente
- [ ] Obtener esquema de vistas de PostgreSQL
- [ ] Documentar valores categóricos disponibles

### Phase 1: Design & Contracts
- [x] Escribir data-model.md
- [x] Escribir api-contracts.md
- [ ] Validar contratos con frontend existente

### Phase 2: Implementation
- [x] Iteration 1: Backend Foundation
- [x] Iteration 2: Query Builder
- [x] Iteration 3: API Endpoints
- [ ] Iteration 4: Agent LangGraph
- [ ] Iteration 5: Search NL
- [ ] Iteration 6: Frontend Integration

---

## 10. Open Questions

1. ~~**Vistas de PostgreSQL:**~~ RESUELTO - Tablas `instruments` y `exposures` documentadas en `data-model.md`
2. **Credenciales:** ¿Cómo se gestionarán las API keys de OpenAI? (env vars, Azure Key Vault...)
3. ~~**CORS:**~~ RESUELTO - Sí, frontend y backend en dominios diferentes, configurar CORS
4. ~~**Rate limiting:**~~ RESUELTO - Sí, implementar rate limiting en `/search/nl`

---

## Appendix A: Environment Variables

```env
# Backend (.env.example)
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/dbname
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
AGENT_MAX_ITERATIONS=5
AGENT_TIMEOUT_SECONDS=30
LOG_LEVEL=INFO

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

---

## Appendix B: Quick Start Commands

```bash
# Backend
cd backend
uv sync
uv run uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Docker (desarrollo)
docker-compose up -d
```

---

*Documento vivo - actualizar según avance el desarrollo*
