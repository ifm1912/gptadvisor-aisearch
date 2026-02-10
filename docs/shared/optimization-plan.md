# Plan de Optimización de Tiempos de Respuesta IA

## Contexto

Los benchmarks experimentales muestran que las consultas NL tardan **12-17 segundos**, de los cuales el **80-90% es tiempo de LLM** (Anthropic Haiku 4.5). La DB solo tarda 300-700ms. El usuario espera 12-17s viendo un spinner antes de recibir cualquier contenido. Este plan optimiza tanto el tiempo real como el percibido.

### Datos experimentales (mediciones reales, 2025-02-09)

**Queries DB (sin IA):**

| Query | Compile | COUNT | SELECT | Total |
|-------|---------|-------|--------|-------|
| Sin filtros (50k filas) | 0.1ms | 159ms | 331ms | **490ms** |
| Column filter (Equity) | 0.2ms | 149ms | 173ms | **323ms** |
| Fuzzy search (technology) | 0.2ms | 142ms | 149ms | **291ms** |
| Exposure (equitySector) | 0.1ms | 237ms | 332ms | **569ms** |
| Combinado (3 filtros) | 0.2ms | 325ms | 388ms | **713ms** |
| Quick Search (Fidelity) | - | ~650ms | ~850ms | **1,639ms** |

**Queries NL (con IA):**

| Query | Total | LLM (~%) | DB (~%) |
|-------|-------|----------|---------|
| "fondos de renta variable" | 13,730ms | ~85% | ~10% |
| "fondos con exposición a tecnología y TER bajo" | 14,969ms | ~85% | ~10% |
| "fondos sostenibles ESG europeos" | 13,689ms | ~85% | ~10% |

**Analyze:**

| Fase | Tiempo |
|------|--------|
| Sample query DB | 591ms |
| LLM (análisis + follow-ups) | 9,616ms |
| Validación follow-ups (paralelo) | 454ms |
| **Total** | **10,662ms** |

---

## Optimizaciones (ordenadas por impacto/esfuerzo)

### 1. Streaming SSE en NL Search (impacto: MUY ALTO)

**Problema**: El usuario espera 12-17s sin ver nada.
**Solución**: Streaming con Server-Sent Events para mostrar contenido progresivamente.

**Backend:**
- Nuevo endpoint `POST /search/nl/stream` con `StreamingResponse` (SSE)
- Cambiar `agent.ainvoke()` por `agent.astream_events(version="v2")` en `graph.py`
- Emitir eventos ordenados:
  1. `status` → "Analizando tu consulta..." (inmediato)
  2. `tool_call` → "Buscando fondos..." (cuando llama a execute_query)
  3. `tool_result` → preview del count ("Encontrados X fondos")
  4. `query_spec` → el QuerySpec validado (frontend dispara structured search inmediatamente)
  5. `ai_message` → texto del agente (token a token o en chunks)
  6. `follow_ups` → sugerencias con querySpecs
  7. `done` → señal de fin
- Mantener `/search/nl` existente como fallback

**Frontend:**
- Nuevo `api.searchNLStream()` con `fetch` + `ReadableStream` en `lib/api.ts`
- Modificar `useNLSearch.ts` para consumir SSE y actualizar store progresivamente:
  - Al recibir `query_spec`: `setQuerySpec()` → dispara `useSearchQuery` → datos en tabla en ~0.5s
  - Al recibir `ai_message`: mostrar texto progresivamente
  - Al recibir `follow_ups`: poblar chips

**Resultado**: Primera información visible en ~3-5s en vez de 12-17s.

**Archivos:**
- `backend/app/agent/graph.py` → añadir función `run_search_agent_stream()`
- `backend/app/api/v1/endpoints/search.py` → nuevo endpoint SSE
- `frontend/lib/api.ts` → `searchNLStream()`
- `frontend/lib/hooks/useNLSearch.ts` → consumir stream

---

### 2. Reducir iteraciones del agente (impacto: ALTO)

**Problema**: El agente siempre hace mínimo 2 llamadas LLM (generar QuerySpec + evaluar resultado). En queries simples, la validación es innecesaria (~60% de los casos).
**Solución**: Instruir al agente para que omita `execute_query` en queries de alta confianza.

**Cambios en `backend/app/agent/prompts/system.md`:**
- Añadir sección de "skip validation" para queries simples (single filter, filtros bien conocidos)
- El agente devuelve QuerySpec directo sin tool call → ahorra una llamada LLM completa (~3-5s)
- La validación se hace en backend con COUNT query (~150ms) antes de devolver respuesta

**Cambios en `backend/app/agent/graph.py`:**
- Tras recibir `AgentResponse` sin tool calls, validar QuerySpec internamente con COUNT query
- Si COUNT = 0, reintentar con el agente (fallback)

**Cambio en `backend/app/core/config.py`:**
- Reducir `agent_max_iterations` de 10 a 5

**Resultado**: Queries simples: ~7-9s en vez de ~12-14s.

---

### 3. Expandir caché NL (impacto: ALTO para queries frecuentes)

**Problema**: Solo 6 queries hardcodeadas tienen caché. Las repeticiones (14s) son tan lentas como la primera vez.
**Solución**: Caché semántico simple basado en normalización agresiva.

**Implementación en `backend/app/services/search_service.py`:**
- Cachear TODAS las respuestas NL exitosas (no solo allowlist)
- Normalización agresiva: lowercase, quitar acentos, quitar stopwords, ordenar palabras clave
- TTL de 6 horas, máximo 200 entradas con LRU eviction
- Cache key: `nl:{provider}:{model}:{normalized_query}`
- Excluir del caché: queries con contexto conversacional (follow-ups)

**Ejemplos de normalización:**
- "Fondos de tecnología" → "fondos tecnologia"
- "fondos tecnológicos" → "fondos tecnologicos"
- "Quiero invertir en tecnología" → "invertir tecnologia"

**Resultado**: Queries repetidas o similares: <100ms en vez de 12-14s.

---

### 4. Comprimir prompt del sistema (impacto: MEDIO)

**Problema**: El prompt tiene 868 líneas. Aunque está cacheado por Anthropic, la verbosidad genera respuestas más largas del LLM (más tokens de output = más tiempo).
**Solución**: Reducir a ~500 líneas sin perder información esencial.

**Cambios en `backend/app/agent/prompts/system.md`:**
- Consolidar los 9 ejemplos JSON completos en una tabla compacta con 3-4 patrones clave
- Eliminar columnas del schema que el agente raramente usa (ej: `minimum_first_investment_amount`, `custody_fee`, `nav_periodicity`)
- Fusionar secciones de "OPERATORS REFERENCE" con el schema (info duplicada)
- Reducir instrucciones de output format (el structured output de LangGraph ya lo fuerza)

**Resultado**: ~1-2s menos por respuesta (menos tokens de output).

---

### 5. Configurar max_tokens en el modelo (impacto: MEDIO)

**Problema**: Sin límite de `max_tokens`, el modelo puede generar respuestas muy largas.
**Solución**: Limitar output.

**Cambio en `backend/app/agent/graph.py` → `_get_model()`:**
```python
return init_chat_model(
    model=settings.anthropic_model,
    model_provider="anthropic",
    api_key=settings.anthropic_api_key,
    max_tokens=4000,
)
```

**Resultado**: El modelo genera respuestas más concisas. Ahorro estimado: ~0.5-1s.

---

### 6. Optimizar Quick Search (impacto: MEDIO)

**Problema**: Quick search tarda 1.4-1.6s por el OR entre 3 campos fuzzy.
**Solución**: Short-circuit por tipo de búsqueda.

**Cambios en `backend/app/services/search_service.py` → `quick_search()`:**
- Si el término parece ISIN (2 letras + números): solo buscar por ISIN (skip fuzzy) → ~50ms
- Si el término tiene < 3 chars: solo ISIN prefix → ~50ms
- Si no: ejecutar la query actual pero con UNION en vez de OR (permite usar índices independientes):
  ```sql
  (SELECT ... WHERE LOWER(isin) LIKE LOWER(:prefix))
  UNION
  (SELECT ... WHERE name % :term)
  UNION
  (SELECT ... WHERE management_company_name %> :term)
  ORDER BY ... LIMIT ...
  ```

**Resultado**: Quick search: ~300-500ms en vez de 1.4-1.6s. ISIN lookups: ~50ms.

---

## Orden de implementación

| Fase | Optimización | Tiempo | Impacto esperado |
|------|-------------|--------|------------------|
| **1** | Reducir iteraciones agente (#2) | 1 día | NL simple: 12s → 8s |
| **1** | max_tokens + prompt compresión (#4, #5) | 1 día | -1-2s en todas las queries |
| **2** | Expandir caché (#3) | 1 día | Repeticiones: 12s → <100ms |
| **2** | Quick search (#6) | 1 día | Quick: 1.5s → 400ms |
| **3** | Streaming SSE (#1) | 3-4 días | Percepción: 12s → 3-5s primer contenido |

## Impacto combinado estimado

- NL primera vez (simple): **12-14s → 7-9s real**, con streaming **primer contenido en 3-5s**
- NL primera vez (compleja): **14-17s → 10-13s real**, con streaming **primer contenido en 4-6s**
- NL repetida/similar: **<100ms** (caché)
- Quick search: **1.5s → 400ms**
- Analyze: **10.5s → 7-8s real**

## Verificación

Tras cada fase, re-ejecutar el benchmark experimental (curl con timing) para medir mejora real:
```bash
# NL Search
curl -w "Total:%{time_total}s TTFB:%{time_starttransfer}s" -X POST http://localhost:8003/api/v1/search/nl -H "Content-Type: application/json" -d '{"query":"fondos de renta variable"}'

# Quick Search
curl -w "Total:%{time_total}s" "http://localhost:8003/api/v1/search/quick?q=Fidelity"

# Tests existentes
cd backend && .venv/bin/python -m pytest tests/ -v
```
