# Plan: Filtros Pre-calculados y Frase Descriptiva de Búsqueda

## 1. Resumen Ejecutivo

### Objetivo
Cambiar el paradigma de interacción del agente para que los follow-ups incluyan QuerySpecs pre-calculados, permitiendo aplicación inmediata de filtros mientras el agente analiza los resultados en paralelo.

### Cambios Principales
1. **Follow-ups con QuerySpec**: Cada sugerencia incluye el QuerySpec listo para aplicar
2. **Aplicación inmediata**: Al clic, los filtros se aplican instantáneamente
3. **Análisis en paralelo**: El agente analiza los resultados mientras el usuario ve los datos
4. **Frase descriptiva**: El agente genera una descripción de la búsqueda completa

---

## 2. Comparación: Estado Actual vs Propuesto

### 2.1 Estructura de Follow-ups

**ACTUAL:**
```typescript
interface FollowUpSuggestion {
  displayText: string;  // "Mayor rentabilidad a 3 años"
  fullQuery: string;    // "Fondos tecnología USA con mejor rentabilidad 3 años"
}
```

**PROPUESTO:**
```typescript
interface FollowUpSuggestion {
  displayText: string;       // "Mayor rentabilidad a 3 años" (sin cambio)
  fullQuery: string;         // "Fondos tecnología USA con..." (sin cambio, para contexto)
  querySpec?: QuerySpec;     // NUEVO: QuerySpec pre-calculado y validado
}
```

### 2.2 Estructura de Respuesta del Agente

**ACTUAL:**
```typescript
interface SearchNLResponse {
  querySpec: QuerySpec;
  aiMessage: string;
  explanation: string;
  followUps: FollowUpSuggestion[];
}
```

**PROPUESTO:**
```typescript
interface SearchNLResponse {
  querySpec: QuerySpec;
  aiMessage: string;
  explanation: string;
  followUps: FollowUpSuggestion[];
  searchDescription: string;   // NUEVO: "Fondos de tecnología con exposición a USA y TER < 1%"
}
```

### 2.3 Flujo de Interacción

**ACTUAL:**
```
1. Usuario clica follow-up
2. Se envía fullQuery al agente (espera 2-5 seg)
3. Agente devuelve QuerySpec + respuesta
4. Se aplica QuerySpec → tabla se actualiza
5. Se muestra respuesta del agente
```

**PROPUESTO:**
```
1. Usuario clica follow-up con querySpec
2. INMEDIATO: Se aplica querySpec → tabla se actualiza (0 seg)
3. EN PARALELO: Panel muestra "Analizando resultados..."
4. Agente analiza el resultado (2-5 seg en background)
5. Agente devuelve respuesta + nuevos follow-ups con querySpecs
6. Se actualiza respuesta + searchDescription
```

---

## 3. Flujo Detallado de Estados

### 3.1 Estados del Panel AI

```
Estado: INICIAL (sin búsqueda AI)
├── SearchBar visible
├── AISuggestions opcionales
└── Tabla muestra todos los fondos o búsqueda rápida

Estado: ESPERANDO_PRIMERA_RESPUESTA
├── Usuario envió query NL
├── Panel muestra: ThinkingIndicator
├── Tabla: sin cambios (aún no hay QuerySpec)
└── searchDescription: null

Estado: RESPUESTA_RECIBIDA
├── aiMessage visible (typewriter)
├── explanation visible
├── followUps chips visibles (con querySpec cada uno)
├── searchDescription actualiza el header
└── Tabla muestra resultados del QuerySpec

Estado: FOLLOW_UP_APLICADO (NUEVO)
├── QuerySpec del follow-up aplicado inmediatamente
├── Tabla se actualiza con nuevos resultados
├── Panel muestra: ThinkingIndicator con mensajes rotativos y conteo REAL
│   Ejemplos: "Analizando tus 45 fondos...", "Preparando recomendaciones para 45 fondos..."
├── searchDescription: SE LIMPIA inmediatamente (null)
├── Header muestra displayText del follow-up clicado temporalmente
└── Chips deshabilitados durante análisis

Estado: FOLLOW_UP_ANALIZADO
├── Nueva respuesta del agente
├── Nuevos follow-ups con nuevos querySpecs
├── searchDescription actualizado
└── Chips habilitados de nuevo
```

### 3.2 Flujo del Header "Tu búsqueda"

```
Momento 1: Usuario escribe "fondos tecnología"
Header: "fondos tecnología" (query original)

Momento 2: Agente responde
Header: "Fondos de renta variable del sector tecnología" (searchDescription)

Momento 3: Usuario clica "Con TER bajo"
Header: "Con TER bajo" (displayText del follow-up clicado)
       + searchDescription = null (limpiado)
       + Tabla se actualiza inmediatamente

Momento 4: Agente responde análisis
Header: "Fondos de tecnología con TER inferior al 1%" (nuevo searchDescription)
```

### 3.3 Mensajes de Loading con Datos Reales

```typescript
const THINKING_MESSAGES_WITH_COUNT = [
  "Analizando tus {count} fondos...",
  "Preparando recomendaciones para {count} fondos...",
  "Encontrando patrones en {count} fondos...",
  "Evaluando opciones entre {count} fondos...",
];
```

El conteo se obtiene de `lastResultCount` del store (actualizado cuando la tabla recibe datos).

---

## 4. Cambios Backend

### 4.1 Nuevo Campo en FollowUpSuggestion

**Archivo:** `backend/app/schemas/search.py`

```python
class FollowUpSuggestion(BaseModel):
    display_text: str = Field(alias="displayText")
    full_query: str = Field(alias="fullQuery")
    query_spec: QuerySpec | None = Field(
        alias="querySpec",
        default=None,
        description="Pre-computed QuerySpec for immediate filter application"
    )
```

### 4.2 Nuevo Campo en SearchNLResponse

**Archivo:** `backend/app/schemas/search.py`

```python
class SearchNLResponse(BaseModel):
    query_spec: QuerySpec = Field(alias="querySpec")
    ai_message: str = Field(alias="aiMessage")
    explanation: str = Field(alias="explanation", default="")
    follow_ups: list[FollowUpSuggestion] = Field(alias="followUps")
    search_description: str = Field(
        alias="searchDescription",
        default="",
        description="One-line description of the complete search (max 80 chars)"
    )
```

### 4.3 Actualización del Agente

**Archivo:** `backend/app/agent/graph.py`

Actualizar `AgentResponse` para incluir:
- `search_description`: frase descriptiva
- Cada follow-up debe incluir su `query_spec` pre-calculado

**Archivo:** `backend/app/agent/prompts/system.md`

Añadir instrucciones para:
1. Generar `search_description` en cada respuesta
2. Generar `query_spec` para cada follow-up
3. Validar que cada querySpec sea ejecutable antes de devolverlo

### 4.4 Nuevo Endpoint `/analyze` (REQUERIDO)

**Endpoint:** `POST /api/v1/search/nl/analyze`

```python
class AnalyzeRequest(BaseModel):
    """Request to analyze results from an already-applied QuerySpec."""
    applied_query_spec: QuerySpec = Field(alias="appliedQuerySpec")
    result_count: int = Field(alias="resultCount")
    context: SearchContext | None = None

class AnalyzeResponse(BaseModel):
    """Response with AI analysis of applied QuerySpec results."""
    ai_message: str = Field(alias="aiMessage")
    explanation: str = Field(alias="explanation")
    follow_ups: list[FollowUpSuggestion] = Field(alias="followUps")
    search_description: str = Field(alias="searchDescription")
```

**Flujo:**
1. Frontend aplica QuerySpec del follow-up → tabla muestra resultados
2. Frontend llama a `/analyze` con el QuerySpec aplicado y el conteo de resultados
3. Agente analiza y devuelve respuesta + nuevos follow-ups con querySpecs
4. Frontend actualiza panel AI con la respuesta

---

## 5. Cambios Frontend

### 5.1 Actualización de Types

**Archivo:** `frontend/types/api.ts`

```typescript
export interface FollowUpSuggestion {
  displayText: string;
  fullQuery: string;
  querySpec?: QuerySpec;  // NUEVO
}

export interface SearchNLResponse {
  querySpec: QuerySpec;
  aiMessage: string;
  explanation: string;
  followUps: FollowUpSuggestion[];
  searchDescription: string;  // NUEVO
}
```

### 5.2 Actualización del Store

**Archivo:** `frontend/lib/store.ts`

```typescript
interface SearchState {
  // ... existente ...
  searchDescription: string | null;  // NUEVO

  setSearchDescription: (desc: string | null) => void;  // NUEVO
}
```

### 5.3 Actualización del Hook useNLSearch

**Archivo:** `frontend/lib/hooks/useNLSearch.ts`

Modificar `onSuccess` para:
1. Guardar `searchDescription` en el store
2. Diferenciar entre búsqueda normal y análisis de follow-up

### 5.4 Nueva Función: handlePrecomputedFollowUp

**Archivo:** `frontend/components/search/AISearchPanel.tsx`

```typescript
const handleFollowUpClick = useCallback(
  (followUp: FollowUpSuggestion) => {
    setActiveFollowUp(followUp);

    if (followUp.querySpec) {
      // NUEVO FLUJO: Aplicar inmediatamente + analizar en paralelo
      setSearchDescription(null);           // Limpiar descripción inmediatamente
      setUserQuery(followUp.displayText);   // Mostrar displayText temporalmente
      setQuerySpec(followUp.querySpec);     // Tabla se actualiza YA
      // El conteo real se obtiene de lastResultCount después de que la tabla actualice
      analyzeQuerySpec(followUp.querySpec); // Agente analiza en background
    } else {
      // FLUJO ANTIGUO: Enviar al agente
      setUserQuery(followUp.fullQuery);
      searchNL(followUp.fullQuery);
    }
  },
  [setQuerySpec, setSearchDescription, analyzeQuerySpec, searchNL, setUserQuery]
);
```

### 5.5 Nuevo Hook: useAnalyzeQuerySpec

**Archivo:** `frontend/lib/hooks/useAnalyzeQuerySpec.ts` (NUEVO)

```typescript
export function useAnalyzeQuerySpec() {
  const { lastResultCount, setAIMessage, setFollowUps, setSearchDescription, ... } = useSearchStore();

  const mutation = useMutation({
    mutationFn: async (querySpec: QuerySpec) => {
      // Esperar un tick para que lastResultCount se actualice
      await new Promise(resolve => setTimeout(resolve, 100));
      const resultCount = useSearchStore.getState().lastResultCount || 0;
      return api.analyzeQuerySpec(querySpec, resultCount);
    },
    onSuccess: (data) => {
      setAIMessage(data.aiMessage);
      setFollowUps(data.followUps);
      setSearchDescription(data.searchDescription);
      // ... añadir a conversationHistory
    },
  });

  return { analyzeQuerySpec: mutation.mutate, isAnalyzing: mutation.isPending };
}
```

### 5.5 Actualización del Header

**Archivo:** `frontend/components/search/AISearchPanel.tsx`

```typescript
// En AISearchHeader, mostrar searchDescription si existe
const displayQuery = searchDescription || userQuery || lastTurn?.userQuery || "";
```

---

## 6. Edge Cases y Soluciones

### 6.1 QuerySpec Pre-calculado Inválido

**Escenario:** El agente genera un QuerySpec que falla al ejecutarse.

**Solución:**
1. El agente debe validar cada QuerySpec con `execute_query` antes de incluirlo
2. Si falla, no incluir `querySpec` en ese follow-up (fallback a flujo antiguo)
3. Frontend debe manejar error gracefully y mostrar mensaje

### 6.2 Clics Rápidos Múltiples

**Escenario:** Usuario clica varios follow-ups rápidamente.

**Solución:**
1. Deshabilitar chips mientras hay búsqueda en progreso (ya implementado)
2. Cancelar requests anteriores del agente (AbortController)
3. Mantener solo el último QuerySpec aplicado

### 6.3 Cero Resultados

**Escenario:** El QuerySpec pre-calculado devuelve 0 fondos.

**Solución:**
1. Es válido y esperado en algunos casos
2. El agente debe manejar esto en su respuesta: "No encontré fondos con estos criterios..."
3. Los nuevos follow-ups deben sugerir relajar filtros

### 6.4 SearchDescription Muy Larga

**Escenario:** El agente genera una descripción de más de una línea.

**Solución:**
1. Límite en prompt: máximo 80 caracteres
2. Truncar en UI con ellipsis si excede
3. Tooltip con descripción completa

### 6.5 Refinement Manual (Input de texto)

**Escenario:** Usuario escribe en el input de refinamiento en lugar de clicar chip.

**Solución:**
1. No hay QuerySpec pre-calculado disponible
2. Usar flujo antiguo: enviar texto al agente
3. Agente genera nuevo QuerySpec + follow-ups con querySpecs

### 6.6 Primera Búsqueda

**Escenario:** Usuario hace primera búsqueda NL.

**Solución:**
1. Flujo normal: enviar query al agente
2. Agente devuelve todo incluyendo searchDescription
3. Follow-ups ya vienen con querySpecs pre-calculados

### 6.7 Nueva Búsqueda

**Escenario:** Usuario clica "Nueva búsqueda".

**Solución:**
1. Limpiar searchDescription
2. Limpiar conversationHistory
3. Volver a estado inicial
4. (Ya implementado en `exitAIMode`)

### 6.8 Desincronización Agente-Tabla

**Escenario:** Usuario aplica QuerySpec, pero agente responde con datos de otra búsqueda.

**Solución:**
1. Enviar al agente el QuerySpec que se aplicó (no fullQuery)
2. Incluir `resultCount` para contexto
3. Agente responde en base a esos datos específicos

### 6.9 Timeout del Agente

**Escenario:** El análisis del agente tarda demasiado.

**Solución:**
1. Mostrar mensaje después de 10 segundos: "Esto está tardando más de lo esperado..."
2. Permitir cancelar y mantener resultados actuales
3. Timeout máximo de 30 segundos

### 6.10 Conexión Perdida

**Escenario:** Se pierde conexión mientras el agente analiza.

**Solución:**
1. Los resultados de la tabla ya están mostrados (QuerySpec aplicado)
2. Mostrar error en panel AI: "No pudimos completar el análisis"
3. Permitir reintentar

---

## 7. Tests Requeridos

### 7.1 Tests Backend

#### Test 1: Agente genera QuerySpec en follow-ups
```python
async def test_follow_ups_include_query_spec():
    """Cada follow-up debe incluir querySpec pre-calculado."""
    response = await search_service.search_nl("fondos tecnología", db)

    assert len(response.follow_ups) >= 1
    for follow_up in response.follow_ups:
        assert follow_up.query_spec is not None
        assert follow_up.query_spec.base == "instruments"
```

#### Test 2: QuerySpec pre-calculado es ejecutable
```python
async def test_follow_up_query_spec_is_valid():
    """El QuerySpec de cada follow-up debe ser ejecutable sin errores."""
    response = await search_service.search_nl("fondos renta fija", db)

    for follow_up in response.follow_ups:
        # No debe lanzar excepción
        result = await search_service.search_structured(
            follow_up.query_spec, db
        )
        assert result is not None
```

#### Test 3: SearchDescription es generado
```python
async def test_search_description_generated():
    """Response debe incluir searchDescription válido."""
    response = await search_service.search_nl("fondos con TER bajo", db)

    assert response.search_description
    assert len(response.search_description) <= 80
    assert "\n" not in response.search_description
```

#### Test 4: Endpoint analyze funciona
```python
async def test_analyze_endpoint():
    """POST /search/nl/analyze debe funcionar con QuerySpec."""
    query_spec = create_test_query_spec()

    response = await client.post("/api/v1/search/nl/analyze", json={
        "appliedQuerySpec": query_spec.dict(),
        "resultCount": 150
    })

    assert response.status_code == 200
    data = response.json()
    assert "aiMessage" in data
    assert "followUps" in data
    assert "searchDescription" in data
```

#### Test 5: Follow-ups sin QuerySpec usan fallback
```python
async def test_follow_up_without_query_spec_fallback():
    """Si querySpec es None, el frontend debe usar fullQuery."""
    # Simular caso donde no se pudo generar querySpec
    follow_up = FollowUpSuggestion(
        display_text="Test",
        full_query="fondos test",
        query_spec=None
    )

    assert follow_up.full_query is not None
    # El frontend usará fullQuery como fallback
```

### 7.2 Tests Frontend

#### Test 6: Click aplica QuerySpec inmediatamente
```typescript
test("click on follow-up with querySpec applies filter immediately", async () => {
  const followUp: FollowUpSuggestion = {
    displayText: "Con TER bajo",
    fullQuery: "fondos tecnología con TER bajo",
    querySpec: mockQuerySpec
  };

  const { getByText } = render(<AISearchPanel />);

  fireEvent.click(getByText("Con TER bajo"));

  // QuerySpec debe aplicarse inmediatamente
  expect(store.getState().querySpec).toEqual(mockQuerySpec);
  // Panel debe mostrar loading
  expect(store.getState().isLoading).toBe(true);
});
```

#### Test 7: Follow-up sin querySpec usa flujo antiguo
```typescript
test("click on follow-up without querySpec uses old flow", async () => {
  const followUp: FollowUpSuggestion = {
    displayText: "Algo especial",
    fullQuery: "fondos algo especial",
    querySpec: undefined  // Sin pre-calcular
  };

  const searchNL = jest.fn();

  // Debe llamar a searchNL con fullQuery
  fireEvent.click(getByText("Algo especial"));

  expect(searchNL).toHaveBeenCalledWith("fondos algo especial");
});
```

#### Test 8: SearchDescription actualiza header
```typescript
test("searchDescription updates header display", () => {
  store.setState({
    searchDescription: "Fondos de tecnología con TER < 1%",
    userQuery: "fondos tech baratos"
  });

  const { getByText } = render(<AISearchPanel />);

  // Debe mostrar searchDescription, no userQuery
  expect(getByText("Fondos de tecnología con TER < 1%")).toBeInTheDocument();
});
```

#### Test 9: Nueva búsqueda limpia searchDescription
```typescript
test("new search clears searchDescription", () => {
  store.setState({
    searchDescription: "Descripción anterior",
    userQuery: "query anterior"
  });

  const { getByText } = render(<AISearchPanel />);
  fireEvent.click(getByText("Nueva búsqueda"));

  expect(store.getState().searchDescription).toBeNull();
  expect(store.getState().userQuery).toBeNull();
});
```

#### Test 10: Error en QuerySpec muestra mensaje amigable
```typescript
test("querySpec error shows friendly message", async () => {
  // Mock API que falla
  api.searchStructured.mockRejectedValue(new Error("Invalid filter"));

  const followUp = {
    displayText: "Filtro inválido",
    fullQuery: "...",
    querySpec: invalidQuerySpec
  };

  fireEvent.click(getByText("Filtro inválido"));

  await waitFor(() => {
    expect(getByText(/error/i)).toBeInTheDocument();
  });
});
```

---

## 8. Archivos a Modificar

### Backend
| Archivo | Cambio |
|---------|--------|
| `app/schemas/search.py` | Añadir `querySpec` a FollowUpSuggestion, `searchDescription` a SearchNLResponse |
| `app/agent/graph.py` | Actualizar AgentResponse, generar querySpecs |
| `app/agent/prompts/system.md` | Instrucciones para searchDescription y querySpec en follow-ups |
| `app/services/search_service.py` | Mapear nuevos campos |
| `app/api/v1/endpoints/search.py` | (Opcional) Nuevo endpoint /analyze |
| `tests/test_api.py` | Tests para nuevos campos |

### Frontend
| Archivo | Cambio |
|---------|--------|
| `types/api.ts` | Actualizar interfaces |
| `lib/store.ts` | Añadir searchDescription state |
| `lib/hooks/useNLSearch.ts` | Manejar searchDescription, nuevo flujo |
| `lib/api.ts` | (Opcional) Nuevo método analyzeQuerySpec |
| `components/search/AISearchPanel.tsx` | Nuevo handleFollowUpClick, actualizar header |

---

## 9. Plan de Implementación

### Fase 1: Backend - Estructuras de Datos
1. Actualizar schemas con nuevos campos
2. Actualizar AgentResponse en graph.py
3. Actualizar mapeo en search_service.py

### Fase 2: Backend - Agente
1. Actualizar system.md con instrucciones
2. Implementar generación de querySpec en follow-ups
3. Implementar generación de searchDescription
4. Validar querySpecs con execute_query antes de devolver

### Fase 3: Backend - Tests
1. Tests unitarios para nuevos campos
2. Tests de integración para querySpecs válidos
3. Tests de edge cases

### Fase 4: Frontend - Estructuras de Datos
1. Actualizar types/api.ts
2. Actualizar store con searchDescription
3. Actualizar hooks

### Fase 5: Frontend - UI
1. Actualizar AISearchPanel con nuevo flujo
2. Actualizar header para usar searchDescription
3. Manejar estados de loading paralelos

### Fase 6: Frontend - Tests
1. Tests unitarios de componentes
2. Tests de integración del flujo completo

### Fase 7: Integración y QA
1. Pruebas end-to-end
2. Pruebas de edge cases en UI
3. Pruebas de performance

---

## 10. Instrucciones para el Agente (system.md)

### 10.1 Nueva Sección: FOLLOW-UPS CON QUERYSPEC

Añadir después de "FOLLOW-UPS GUIDELINES":

```markdown
### FOLLOW-UPS WITH PRE-COMPUTED QUERYSPEC

Each follow-up MUST include a `query_spec` field with a pre-calculated and VALIDATED QuerySpec.

**PROCESS for each follow-up**:
1. Build the QuerySpec that would result from executing `full_query`
2. Call `execute_query(query_spec_json)` to validate it works
3. If valid, include it in the follow-up
4. If invalid, try to fix it; if still failing, omit query_spec (fallback)

**Structure**:
```json
{
  "follow_ups": [
    {
      "display_text": "Mayor rentabilidad a 3 años",
      "full_query": "Fondos tecnología USA con mejor rentabilidad 3 años",
      "query_spec": {
        "base": "instruments",
        "filters": { ... },  // VALIDATED filters
        "columns": [...],
        "sort": [{"column": "rate_3ya", "direction": "desc"}],
        "page": 1,
        "pageSize": 20
      }
    }
  ]
}
```

**CRITICAL RULES**:
1. The `query_spec` MUST be validated with execute_query before returning
2. If validation fails after 2 attempts, return the follow-up WITHOUT query_spec
3. The frontend will apply query_spec immediately when user clicks
4. Do NOT include query_spec if you're not confident it will work
```

### 10.2 Nueva Sección: SEARCH_DESCRIPTION

```markdown
### SEARCH DESCRIPTION

You MUST return a `search_description` field: a one-line summary of the complete search in plain Spanish.

**Rules**:
1. Maximum 80 characters
2. NO technical terms (QuerySpec, filters, etc.)
3. Plain Spanish for retail clients
4. Describes WHAT funds are shown, not HOW they were filtered
5. Includes key criteria in natural language

**Good examples** ✓:
- "Fondos de tecnología con exposición a EE.UU."
- "Fondos de renta fija europea de bajo coste"
- "Los fondos más rentables del sector salud"
- "Fondos mixtos con posiciones en Nvidia"

**Bad examples** ✗:
- "Fondos filtrados por asset_type=Equity y geography=USA" (technical)
- "Resultados de búsqueda" (too generic)
- "He aplicado filtros de tipo exposure con sector tecnología..." (too long, technical)
```

### 10.3 Nueva Sección: MODO ANÁLISIS

```markdown
### ANALYZE MODE (for pre-computed follow-ups)

When you receive a message with "ANALYZE APPLIED QUERYSPEC", you are analyzing results from a QuerySpec that was ALREADY applied by the frontend.

**Context you'll receive**:
- `applied_query_spec`: The QuerySpec that was applied
- `result_count`: Number of results
- `conversation_history`: Previous turns (optional)

**Your task**:
1. DO NOT generate a new QuerySpec - the user already has results
2. Analyze what the filters mean and provide insight
3. Generate ai_message explaining the results
4. Generate follow_ups with NEW querySpecs (building on the applied one)
5. Generate search_description summarizing the complete search

**Response format** (same as normal, but WITHOUT changing the main query_spec):
- `ai_message`: Explain what was found
- `explanation`: Detailed context
- `follow_ups`: New suggestions with their own query_specs
- `search_description`: Summary of current search
```

---

## 11. Edge Cases Adicionales

### 11.1 Race Condition: Usuario clica mientras agente procesa

**Escenario:** Usuario aplica follow-up A, mientras procesa clica follow-up B.

**Solución:**
1. Mantener ID de la request actual
2. Al recibir respuesta, verificar que coincide con la request actual
3. Si no coincide, descartar (respuesta obsoleta)
4. Implementar con AbortController en frontend

### 11.2 QuerySpec del follow-up difiere del esperado

**Escenario:** El agente genera un QuerySpec para el follow-up, pero cuando lo analiza después genera una respuesta que no corresponde.

**Solución:**
1. En modo ANALYZE, el agente recibe el QuerySpec exacto que se aplicó
2. El agente NO debe modificar ese QuerySpec
3. Solo genera respuesta y nuevos follow-ups

### 11.3 Conversación larga con muchos refinements

**Escenario:** Usuario hace 10+ refinements, los QuerySpecs se acumulan.

**Solución:**
1. Cada follow-up tiene su QuerySpec completo (no incremental)
2. No hay acumulación de filtros implícita
3. El contexto de conversación es solo para el ai_message, no para los filtros

### 11.4 Follow-up con mismo displayText pero diferente querySpec

**Escenario:** Dos follow-ups tienen texto similar pero querySpecs distintos.

**Solución:**
1. Usar `fullQuery` como key único, no `displayText`
2. En UI, diferenciar visualmente si es necesario
3. El agente debe evitar duplicados en displayText

### 11.5 Usuario modifica filtros manualmente después de follow-up

**Escenario:** Usuario clica follow-up, luego modifica filtros con QuickFilters.

**Solución:**
1. Modificación manual sale del modo AI
2. O alternativamente: la próxima interacción AI usa los filtros actuales como base
3. El agente debe ser informado del estado actual de filtros

### 11.6 SearchDescription en múltiples idiomas

**Escenario:** Usuario escribe en inglés pero interfaz es español.

**Solución:**
1. SearchDescription siempre en español (definido en prompt)
2. El agente traduce conceptos al español
3. Consistente con el resto de la interfaz

### 11.7 Pérdida de contexto entre sesiones

**Escenario:** Usuario cierra navegador, vuelve a abrir.

**Solución:**
1. El estado se pierde (comportamiento actual)
2. SearchDescription se pierde
3. Usuario debe comenzar nueva búsqueda
4. (Futuro: podría persistirse en localStorage)

### 11.8 Follow-up inválido por cambios en BD

**Escenario:** QuerySpec pre-calculado era válido, pero la BD cambió.

**Solución:**
1. El frontend maneja el error
2. Muestra mensaje: "Esta búsqueda ya no está disponible"
3. Permite al usuario reintentar o hacer nueva búsqueda

---

## 12. Criterios de Aceptación

### Funcionales
1. **Follow-ups tienen QuerySpec**: Cada chip de sugerencia incluye querySpec pre-calculado y validado
2. **Aplicación inmediata**: Al clicar, la tabla se actualiza en < 100ms (sin esperar al agente)
3. **Análisis en paralelo**: El panel muestra "Analizando tus X fondos..." mientras procesa
4. **SearchDescription**: Se muestra frase descriptiva en el header después de respuesta del agente
5. **Fallback funciona**: Si no hay querySpec, usa flujo antiguo (envía fullQuery)
6. **Errores manejados**: Errores se muestran de forma amigable, no rompen la UI

### Técnicos
7. **Tests pasan**: Todos los tests definidos en sección 7 pasan
8. **Sin regresiones**: Funcionalidad existente (refinements manuales, nueva búsqueda, etc.) no se rompe
9. **Performance**: Aplicación de QuerySpec < 100ms, análisis del agente < 10s
10. **Validación**: Cada QuerySpec en follow-ups fue validado con execute_query antes de devolverse

### UX
11. **Feedback inmediato**: Usuario ve resultados inmediatamente al clicar
12. **Estado claro**: Usuario siempre sabe si el agente está procesando o no
13. **Descripción legible**: SearchDescription es comprensible y <= 80 chars
14. **Transiciones suaves**: Cambios de estado no son bruscos ni confusos
15. **Mensajes con conteo real**: ThinkingIndicator muestra "Analizando tus X fondos..." con el número real
16. **Limpieza inmediata**: SearchDescription se limpia al clicar follow-up (no espera respuesta)

---

## 13. Decisiones Tomadas

| Decisión | Opción Elegida |
|----------|----------------|
| Endpoint para análisis | Nuevo endpoint `/api/v1/search/nl/analyze` separado |
| Mensajes de loading | Rotativos con conteo REAL de fondos |
| SearchDescription al clicar | Se LIMPIA inmediatamente, muestra displayText temporal |
