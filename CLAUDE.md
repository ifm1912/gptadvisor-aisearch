# Claude Code - GPTAdvisor AI Search

## Proyecto

Sistema de búsqueda de fondos de inversión con lenguaje natural. Un agente ReAct (LangGraph) interpreta consultas del usuario, genera filtros estructurados (QuerySpec), y ejecuta búsquedas sobre PostgreSQL con ~50,000 fondos.

## Documentación Principal

Antes de cualquier trabajo, revisar estos documentos en orden:

1. **`docs/plan.md`** - Plan de implementación, tech stack, iteraciones
2. **`docs/data-model.md`** - Modelo de datos (tablas instruments y exposures)
3. **`docs/api-contracts.md`** - Contratos de API, schemas, endpoints

## Estructura del Proyecto

```
gptadvisor-aisearch/
├── docs/                    # Documentación
│   ├── plan.md              # Plan maestro
│   ├── data-model.md        # Modelo de datos
│   └── api-contracts.md     # Contratos API
├── backend/                 # Python/FastAPI
│   ├── app/
│   │   ├── main.py
│   │   ├── core/            # Config, DB, exceptions
│   │   ├── schemas/         # Pydantic models
│   │   ├── services/        # Business logic
│   │   ├── query_builder/   # QuerySpec → SQL
│   │   ├── agent/           # LangGraph (pendiente)
│   │   └── api/v1/          # Endpoints
│   └── tests/
└── frontend/                # Next.js (existente)
```

## Flujo de Trabajo

### Al iniciar sesión:

1. Leer `docs/plan.md` sección "Progress Tracking" para ver estado actual
2. Identificar la siguiente iteración pendiente
3. Crear todo list con las tareas de esa iteración
4. Implementar paso a paso, ejecutando tests frecuentemente

### Durante el desarrollo:

1. **Usar TodoWrite** para trackear progreso de cada tarea
2. **Ejecutar tests** después de cada cambio significativo:
   ```bash
   cd backend && python -m pytest tests/ -v
   ```
3. **Marcar tareas completadas** inmediatamente al terminar
4. **Actualizar plan.md** al completar cada iteración

### Al completar una iteración:

1. Verificar que todos los tests pasen
2. Actualizar checkbox en `docs/plan.md` sección "Progress Tracking"
3. Informar al usuario del progreso y siguiente paso

## Iteraciones del Plan

| Iteración | Descripción | Estado |
|-----------|-------------|--------|
| 1 | Backend Foundation | ✅ Completado |
| 2 | Query Builder | ✅ Completado |
| 3 | API Endpoints | ✅ Completado |
| 4 | Agent LangGraph | ⏳ Siguiente |
| 5 | Search NL | ⏳ Pendiente |
| 6 | Frontend Integration | ⏳ Pendiente |

## Patrones de Código

### Query Builder
- `operators.py` - Definición de operadores SQL y tipos de columnas
- `validators.py` - Validación de QuerySpec
- `compiler.py` - Compilación QuerySpec → SQL parametrizado

### Fuzzy Search (pg_trgm)
- `%` (similarity) → columna `name`
- `%>` (word_similarity) → `management_company_name`, `focus_list`, `equity_issuer_description`
- `ILIKE` → `top10positions` en exposures

### Filtros de Exposición
Usan subqueries EXISTS:
```sql
EXISTS (SELECT 1 FROM exposures e
        WHERE e.instrument_id = i.id
        AND e.exposure_type = :type)
```

## Comandos Útiles

```bash
# Backend
cd backend
python -m pytest tests/ -v              # Ejecutar todos los tests
python -m pytest tests/test_api.py -v   # Solo tests de API
python -m uvicorn app.main:app --reload # Iniciar servidor

# Frontend
cd frontend
npm run dev
```

## Decisiones Técnicas

1. **Sin filtros por defecto** - El usuario controla todos los filtros
2. **Sin priorización automática** - No hay ordenación forzada por "Favoritos Andbank"
3. **Queries parametrizadas** - Seguridad contra SQL injection
4. **Validación en Pydantic** - Los tipos de exposición se validan en el schema

## Tests

- **48 tests** actualmente pasando
- `tests/test_query_builder.py` - 35 tests unitarios del compiler
- `tests/test_api.py` - 13 tests de integración de endpoints

## Próximos Pasos (Iteration 4: Agent LangGraph)

Según `docs/plan.md`:
1. Definir AgentState en `agent/state.py`
2. Implementar tools: `get_schema`, `execute_query`, `generate_response`
3. Construir grafo ReAct en `agent/graph.py`
4. System prompts en `agent/prompts.py`

## Notas Importantes

- El frontend ya existe y usa Next.js + Zustand + shadcn/ui
- La BD es PostgreSQL con extensión pg_trgm para búsqueda fuzzy
- Credenciales en `.env` (ver `.env.example`)
- El endpoint `/search/nl` actualmente devuelve mock hasta implementar el agente
