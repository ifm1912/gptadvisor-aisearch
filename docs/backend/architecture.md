# Backend Architecture

**FastAPI + LangGraph + SQLAlchemy**

---

## Directory Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app factory, exception handlers
│   │
│   ├── core/                   # Configuration & infrastructure
│   │   ├── __init__.py
│   │   ├── config.py           # Settings (pydantic-settings)
│   │   ├── database.py         # Async SQLAlchemy session
│   │   └── exceptions.py       # Custom exceptions + error codes
│   │
│   ├── schemas/                # Pydantic models (request/response)
│   │   ├── __init__.py         # Re-exports all schemas
│   │   ├── common.py           # Pagination, ErrorResponse
│   │   ├── query.py            # QuerySpec, FilterGroup, FilterCondition
│   │   ├── search.py           # Search request/response models
│   │   ├── filters.py          # Filter categories & options
│   │   └── schema.py           # Schema response for agent
│   │
│   ├── services/               # Business logic
│   │   ├── __init__.py
│   │   ├── search_service.py   # Search operations
│   │   ├── schema_service.py   # Schema/filter metadata
│   │   └── column_labels.py    # Human-readable column labels
│   │
│   ├── query_builder/          # QuerySpec → SQL compiler
│   │   ├── __init__.py         # Exports compile_query()
│   │   ├── compiler.py         # Main compilation logic
│   │   ├── validators.py       # QuerySpec validation
│   │   └── operators.py        # SQL operators, column types
│   │
│   ├── agent/                  # LangGraph AI agent
│   │   ├── __init__.py         # Exports run_search_agent()
│   │   ├── graph.py            # ReAct agent with structured output
│   │   ├── prompts/
│   │   │   ├── __init__.py     # load_system_prompt()
│   │   │   └── system.md       # Full system prompt with schema
│   │   └── tools/
│   │       ├── __init__.py
│   │       └── query_tool.py   # execute_query() tool
│   │
│   └── api/                    # HTTP layer
│       ├── __init__.py
│       ├── dependencies.py     # Shared deps (DB session)
│       └── v1/
│           ├── __init__.py
│           ├── router.py       # Aggregates all v1 endpoints
│           └── endpoints/
│               ├── __init__.py
│               ├── search.py   # /search/nl, /structured, /quick
│               ├── filters.py  # /filters/categories, /exposure-options
│               └── schema.py   # /schema
│
├── tests/
│   ├── __init__.py
│   ├── conftest.py             # Fixtures
│   ├── test_query_builder.py   # 35 unit tests
│   └── test_api.py             # 13 integration tests
│
├── pyproject.toml              # Dependencies (uv)
├── .env.example                # Environment template
└── README.md                   # Quick start guide
```

---

## Layer Responsibilities

### 1. Core Layer (`core/`)

**config.py** - Application settings via pydantic-settings:
```python
class Settings(BaseSettings):
    # Database
    database_url: str
    db_pool_size: int = 5

    # LLM Provider
    llm_provider: Literal["openai", "anthropic"] = "openai"
    openai_api_key: str
    openai_model: str = "gpt-4o"
    anthropic_api_key: str
    anthropic_model: str = "claude-3-5-haiku-latest"

    # Agent
    agent_max_iterations: int = 10
    agent_timeout_seconds: int = 30
```

**database.py** - Async session factory:
```python
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_maker() as session:
        yield session
```

**exceptions.py** - Custom exceptions:
```python
class AppException(Exception):
    def __init__(self, code: str, message: str, status_code: int, details: dict = None)

class InvalidQuerySpecError(AppException)  # 422
class DatabaseError(AppException)          # 500
class AgentError(AppException)             # 500
class AgentTimeoutError(AppException)      # 504
```

### 2. Schemas Layer (`schemas/`)

All Pydantic v2 models with:
- `populate_by_name=True` for camelCase ↔ snake_case
- Field aliases for JSON serialization

Key models:
- `QuerySpec`: Central query representation
- `FilterCondition`: Individual filter
- `FilterGroup`: AND/OR groups
- `Pagination`: Page info with `create()` factory

### 3. Services Layer (`services/`)

**search_service.py**:
```python
class SearchService:
    async def search_structured(db, query_spec) -> SearchStructuredResponse
    async def search_nl(query, db) -> SearchNLResponse
    async def quick_search(db, term, page, page_size) -> QuickSearchResponse
```

**schema_service.py**:
```python
class SchemaService:
    def get_filter_categories() -> FilterCategoriesResponse
    async def get_exposure_options(db, type) -> ExposureOptionsResponse
    async def get_column_options(db, column) -> ColumnOptionsResponse
    def get_schema() -> SchemaResponse
```

### 4. Query Builder (`query_builder/`)

**compiler.py** - Converts QuerySpec to SQL:
```python
class QueryCompiler:
    def compile(query_spec: QuerySpec) -> CompiledQuery:
        # Returns SQL string + parameters dict
```

Key features:
- Recursive filter group compilation
- EXISTS subqueries for exposures
- Parameterized queries (SQL injection safe)
- Fuzzy search with pg_trgm operators

**operators.py** - Type definitions:
```python
COLUMN_TYPES: dict[str, DataType]  # Maps columns to types
OPERATORS: dict[str, OperatorInfo]  # SQL templates
FUZZY_COLUMNS: frozenset[str]       # name, management_company_name, focus_list
```

### 5. Agent (`agent/`)

**graph.py** - LangGraph ReAct agent:
```python
def create_search_agent(db: AsyncSession):
    """Create agent with execute_query tool and structured output."""
    model = create_chat_model()  # OpenAI or Anthropic
    execute_query = create_execute_query_tool(db)
    system_prompt = load_system_prompt()

    return create_react_agent(
        model=model,
        tools=[execute_query],
        prompt=system_prompt,
        response_format=AgentResponse,  # Structured output
    )

async def run_search_agent(query: str, db: AsyncSession) -> AgentResponse:
    """Execute agent and return structured response."""
```

**tools/query_tool.py**:
```python
@tool
async def execute_query(query_spec_json: str) -> str:
    """
    Agent tests QuerySpecs against real database.
    Returns: { total_count, results, error }
    """
```

**prompts/system.md**:
- Complete database schema (97 columns)
- Filter decision tree
- QuerySpec structure guide
- Examples for all filter types
- AI message guidelines

### 6. API Layer (`api/v1/`)

**router.py** - Aggregates endpoints:
```python
api_router = APIRouter()
api_router.include_router(search.router, tags=["search"])
api_router.include_router(filters.router, tags=["filters"])
api_router.include_router(schema.router, tags=["schema"])
```

**endpoints/search.py**:
```python
@router.post("/nl")
async def search_nl(request: SearchNLRequest, db: AsyncSession) -> SearchNLResponse

@router.post("/structured")
async def search_structured(request: SearchStructuredRequest, db: AsyncSession) -> SearchStructuredResponse

@router.get("/quick")
async def quick_search(q: str, page: int = 1, page_size: int = 25, db: AsyncSession) -> QuickSearchResponse
```

---

## Request Flow Example

```
POST /api/v1/search/structured
    │
    ├─▶ FastAPI validates request body (SearchStructuredRequest)
    │
    ├─▶ Dependency injection: get_db() provides AsyncSession
    │
    ├─▶ search_service.search_structured(db, query_spec)
    │      │
    │      ├─▶ compile_query(query_spec)
    │      │      │
    │      │      ├─▶ validate_query_spec()
    │      │      │
    │      │      ├─▶ _build_select()   → "SELECT DISTINCT i.id, i.name..."
    │      │      ├─▶ _build_from()     → "FROM instruments i"
    │      │      ├─▶ _build_where()    → Recursive filter compilation
    │      │      ├─▶ _build_order()    → "ORDER BY i.ytd_rate_of_return DESC"
    │      │      └─▶ _build_pagination() → "LIMIT :limit OFFSET :offset"
    │      │
    │      ├─▶ Execute count_sql via SQLAlchemy
    │      │
    │      └─▶ Execute main SQL via SQLAlchemy
    │
    └─▶ Return SearchStructuredResponse with data + pagination
```

---

## SQL Generation Examples

### Column Filter
```python
# Input
{"type": "column", "column": "total_expense_ratio", "operator": "lt", "value": 0.01}

# Output SQL
i.total_expense_ratio < :p_1

# Params
{"p_1": 0.01}
```

### Exposure Filter (exists)
```python
# Input
{"type": "exposure", "exposureType": "countries", "exposureSubtype": "USA", "operator": "exists"}

# Output SQL
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = i.id AND e.exposure_type = :exp_type_1 AND e.exposure_subtype = :exp_subtype_1)

# Params
{"exp_type_1": "countries", "exp_subtype_1": "USA"}
```

### Fuzzy Search (top10positions)
```python
# Input
{"type": "exposure", "exposureType": "top10positions", "operator": "fuzzy", "value": "Nvidia"}

# Output SQL
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = i.id AND e.exposure_type = :exp_type_1 AND e.exposure_subtype %> :fuzzy_1)

# Params
{"exp_type_1": "top10positions", "fuzzy_1": "Nvidia"}
```

---

## Testing

```bash
# Run all tests
cd backend
.\.venv\Scripts\python -m pytest tests/ -v

# Run specific test file
.\.venv\Scripts\python -m pytest tests/test_query_builder.py -v

# Run with coverage
.\.venv\Scripts\python -m pytest tests/ --cov=app
```

Test categories:
- **test_query_builder.py** (35 tests): Unit tests for SQL compilation
- **test_api.py** (13 tests): Integration tests for endpoints

---

*See also: [Query Builder Guide](./query-builder.md) | [Agent Guide](./agent.md)*
