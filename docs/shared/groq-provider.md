# Groq como proveedor LLM del agente

## Estado: Evaluado y descartado (2026-02-09)

Se evaluó Groq como alternativa a Anthropic Haiku para el agente ReAct. El resultado fue negativo: tiempos más altos e inconsistentes, y fiabilidad muy baja.

## Benchmark empírico

Modelo probado: `openai/gpt-oss-120b` via Groq API (free tier, 8k TPM).

| Query | Haiku 4.5 | Groq | Status |
|-------|-----------|------|--------|
| "fondos de renta variable" | 13.7s | 5.6s | OK |
| "fondos con exposición a tecnología y TER bajo" | 15.0s | 35.7s / 4.1s | FAIL (2 intentos) |
| "fondos sostenibles ESG europeos" | 13.7s | 25.1s | OK |
| "fondos de renta variable" (2nd run) | - | 6.2s | FAIL (content vacío) |
| "Quiero tener exposición a oro" | - | 33.0s | OK |
| "Fondos tecnológicos" | - | 33.8s | OK |
| "Mejores rentabilidades YTD" | - | 49.7s | FAIL |

**Resumen:**

| Métrica | Haiku 4.5 | Groq gpt-oss-120b |
|---------|-----------|-------------------|
| Tasa de éxito | ~100% | ~50% (4/8) |
| Tiempo medio (éxitos) | ~13-15s | ~24.4s (5.6-33.8s) |
| Fiabilidad | Alta | Baja |

## Problemas encontrados

### 1. `response_format` incompatible con tool calling
Groq devuelve error 400: `json mode cannot be combined with tool/function calling`. El agente usa ambos (`response_format=AgentResponse` + `tools=[execute_query]`).

**Workaround implementado (y revertido):** No pasar `response_format` a `create_agent` para Groq, añadir instrucciones JSON al prompt, y parsear el content del último mensaje como JSON.

### 2. System prompt demasiado grande
El prompt completo (`system.md`, ~869 líneas) excede los 8k TPM del free tier de Groq (9553 tokens requeridos vs 8000 límite).

**Workaround implementado (y revertido):** Prompt compacto (`system_compact.md`, ~112 líneas) que reduce el schema eliminando columnas raras, comprimiendo ejemplos de 9 a 3, y fusionando secciones.

### 3. Comportamiento errático del modelo
- Intenta llamar a un tool inexistente ("json") en vez de devolver JSON
- Devuelve content vacío con reasoning interno en `additional_kwargs`
- Tiempos muy variables (5s a 50s) sin patrón claro

## Cómo conectar Groq en el futuro

Si se quiere re-evaluar con otro modelo de Groq (ej: `llama-3.3-70b-versatile`), los cambios necesarios son:

### 1. Dependencia
```toml
# backend/pyproject.toml — añadir a dependencies
"langchain-groq>=0.3.0",
```

### 2. Configuración
```python
# backend/app/core/config.py — en class Settings
llm_provider: Literal["openai", "anthropic", "groq"] = Field(...)

groq_api_key: str = Field(default="")
groq_model: str = Field(default="llama-3.3-70b-versatile")
```

### 3. Inicialización del modelo
```python
# backend/app/agent/graph.py — en _get_model()
if settings.llm_provider == "groq":
    return init_chat_model(
        model=settings.groq_model,
        model_provider="groq",
        api_key=settings.groq_api_key,
    )
```

### 4. Cache key
```python
# backend/app/services/search_service.py — en _get_model_for_cache_key()
if settings.llm_provider == "groq":
    return settings.groq_model
```

### 5. Workaround response_format + tools
Groq no soporta `response_format` con `tools`. Opciones:
- **Opción A:** No pasar `response_format`, añadir instrucciones JSON al prompt, parsear content manualmente (frágil).
- **Opción B:** Usar dos pasos: primero tool-calling sin response_format, luego una segunda llamada con response_format sin tools para estructurar la respuesta (más robusto pero más lento).

### 6. Prompt compacto
El prompt `system.md` tiene ~9500 tokens. Si el modelo tiene límite bajo de contexto, crear `system_compact.md` reduciendo:
- Columnas del schema: eliminar fees (redemption_fee, custody_fee, etc.) y minimums
- Ejemplos: de 9 a 3 (sector, AND, OR)
- Secciones de guidelines: comprimir a bullet points

### 7. Variables de entorno
```env
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
```

## Recomendaciones para re-evaluación

1. Probar primero con `llama-3.3-70b-versatile` — mejor soporte de tool calling que gpt-oss-120b
2. Usar Groq Dev Tier (no free) para evitar límites de TPM
3. Verificar que el modelo soporte structured output con tools antes de integrar
4. Ejecutar el benchmark completo (las 3 queries del optimization-plan.md) antes de decidir
