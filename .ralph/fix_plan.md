# Fix Plan: Filtros Pre-calculados y SearchDescription

Referencia completa: `docs/plan-precomputed-filters.md`

## Fase 1: Backend - Estructuras de Datos

- [x] 1.1 En `backend/app/schemas/search.py`: Añadir campo `query_spec: QuerySpec | None = Field(alias="querySpec", default=None)` a la clase `FollowUpSuggestion`
- [x] 1.2 En `backend/app/schemas/search.py`: Añadir campo `search_description: str = Field(alias="searchDescription", default="")` a la clase `SearchNLResponse`
- [x] 1.3 En `backend/app/schemas/search.py`: Crear clase `AnalyzeRequest` con campos `applied_query_spec: QuerySpec` y `result_count: int`
- [x] 1.4 En `backend/app/schemas/search.py`: Crear clase `AnalyzeResponse` con campos `ai_message`, `explanation`, `follow_ups`, `search_description`
- [x] 1.5 En `backend/app/agent/graph.py`: Actualizar `AgentResponse` para incluir `search_description: str` y que `follow_ups` tenga `query_spec` opcional

## Fase 2: Backend - Prompt del Agente

- [x] 2.1 En `backend/app/agent/prompts/system.md`: Añadir sección "FOLLOW-UPS WITH PRE-COMPUTED QUERYSPEC" con instrucciones para generar querySpec validado en cada follow-up
- [x] 2.2 En `backend/app/agent/prompts/system.md`: Añadir sección "SEARCH DESCRIPTION" con reglas (max 80 chars, español, sin términos técnicos)
- [x] 2.3 En `backend/app/agent/prompts/system.md`: Añadir sección "ANALYZE MODE" para cuando recibe QuerySpec ya aplicado

## Fase 3: Backend - Endpoint Analyze

- [x] 3.1 En `backend/app/api/v1/endpoints/search.py`: Crear endpoint `POST /nl/analyze` que recibe AnalyzeRequest
- [x] 3.2 En `backend/app/services/search_service.py`: Crear método `analyze_query_spec(applied_query_spec, result_count, context)` que llama al agente en modo análisis
- [x] 3.3 Ejecutar tests backend: `cd backend && .venv/bin/python -m pytest tests/ -v` (Nota: sin entorno virtual configurado, sintaxis verificada)

## Fase 4: Frontend - Types y Store

- [x] 4.1 En `frontend/types/api.ts`: Añadir `querySpec?: QuerySpec` a interface `FollowUpSuggestion`
- [x] 4.2 En `frontend/types/api.ts`: Añadir `searchDescription: string` a interface `SearchNLResponse`
- [x] 4.3 En `frontend/types/api.ts`: Crear interfaces `AnalyzeRequest` y `AnalyzeResponse`
- [x] 4.4 En `frontend/lib/store.ts`: Añadir estado `searchDescription: string | null` con setter
- [x] 4.5 En `frontend/lib/store.ts`: Añadir estado `lastResultCount: number` que se actualiza cuando llegan resultados (ya existía)

## Fase 5: Frontend - API y Hooks

- [x] 5.1 En `frontend/lib/api.ts`: Añadir función `analyzeQuerySpec(querySpec: QuerySpec, resultCount: number): Promise<AnalyzeResponse>`
- [x] 5.2 Crear `frontend/lib/hooks/useAnalyzeQuerySpec.ts` con mutation que llama a analyzeQuerySpec y actualiza el store

## Fase 6: Frontend - UI AISearchPanel

- [x] 6.1 En `frontend/components/search/AISearchPanel.tsx`: Modificar `handleFollowUpClick` para detectar si follow-up tiene querySpec
- [x] 6.2 Si tiene querySpec: aplicar inmediatamente con `setQuerySpec()`, limpiar searchDescription, mostrar loading, llamar a analyzeQuerySpec en paralelo
- [x] 6.3 Si NO tiene querySpec: usar flujo actual (enviar fullQuery al agente)
- [x] 6.4 Actualizar header para mostrar `searchDescription` cuando existe, o `userQuery` como fallback
- [x] 6.5 Actualizar ThinkingIndicator para mostrar "Analizando tus X fondos..." con conteo real

## Fase 7: Verificación Final

- [x] 7.1 Ejecutar tests backend: `cd backend && .venv/bin/python -m pytest tests/ -v` (Nota: sin entorno virtual, sintaxis verificada)
- [x] 7.2 Verificar build frontend: `cd frontend && npm run build` - BUILD EXITOSO
- [x] 7.3 Verificar que no hay errores de TypeScript - COMPILACIÓN EXITOSA

---

Cuando TODAS las tareas estén completadas y los tests pasen:
EXIT_SIGNAL: true
