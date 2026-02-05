# Plan: Mejora de Rendimiento del Agente

## 1. Diagnóstico

### Causas potenciales de lentitud

| Causa | Impacto | Medible |
|-------|---------|---------|
| Múltiples llamadas LLM (ReAct iterations) | Alto | Sí - logs |
| Validación de querySpecs de follow-ups | Alto | Sí - logs |
| Latencia del LLM (Haiku ~1-2s/llamada) | Medio | Sí - benchmark |
| Queries a PostgreSQL | Bajo | Sí - logs |
| Prompt muy largo (~800 líneas) | Medio | Sí - tokens |

### Métricas a capturar

Ejecutar el benchmark para obtener baseline:
```bash
cd backend
pip install httpx
python scripts/benchmark_agent.py
```

Añadir logs detallados para medir:
- Número de iteraciones del agente
- Llamadas a `execute_query`
- Tiempo por iteración
- Tokens usados (input/output)

---

## 2. Opciones de Optimización

### Opción A: Simplificar prompt para ANALYZE MODE
**Esfuerzo**: Bajo (1h)
**Impacto estimado**: 10-20% mejora

Cambios:
- Quitar validación obligatoria de querySpecs en modo ANALYZE
- Reducir follow-ups de 2-3 a 2 en modo ANALYZE

```markdown
# En system.md, sección ANALYZE MODE, cambiar:

## ANALYZE MODE (for pre-computed follow-ups)
...
**IMPORTANT for ANALYZE MODE**:
- Do NOT validate follow-up querySpecs with execute_query
- Generate querySpecs based on the applied one (already validated)
- Limit to 2 follow-ups maximum
- Return immediately after generating response (no iterations)
```

### Opción B: Crear endpoint ligero sin herramientas
**Esfuerzo**: Medio (4h)
**Impacto estimado**: 50-70% mejora

Crear un agente simplificado para `/nl/analyze` que:
- No use herramientas (sin ReAct)
- Una sola llamada al LLM con structured output
- Prompt reducido (solo lo necesario para analyze)

```python
# Nuevo archivo: backend/app/agent/analyze_agent.py

async def run_analyze_agent(
    applied_query_spec: QuerySpec,
    result_count: int,
    context: SearchContext | None = None,
) -> AnalyzeResponse:
    """
    Lightweight agent for analyzing applied QuerySpec.
    Single LLM call, no tools, no iterations.
    """
    model = _get_model().with_structured_output(AnalyzeAgentResponse)

    prompt = f"""Analyze this search and suggest follow-ups.

Applied QuerySpec: {applied_query_spec.model_dump_json()}
Result count: {result_count}

Return:
- ai_message: Short explanation (1 sentence, max 150 chars)
- search_description: Summary (max 80 chars)
- follow_ups: 2 suggestions with display_text, full_query, and query_spec
"""

    response = await model.ainvoke([
        SystemMessage(content=ANALYZE_SYSTEM_PROMPT),
        HumanMessage(content=prompt)
    ])

    return response
```

### Opción C: Streaming de respuesta
**Esfuerzo**: Alto (8h)
**Impacto estimado**: Percepción de velocidad +80%

No reduce el tiempo real, pero el usuario ve respuesta más rápido:
- Stream `ai_message` mientras se genera
- Enviar follow-ups al final

```python
# Cambiar endpoint a SSE
@router.post("/nl/analyze/stream")
async def analyze_stream(request: AnalyzeRequest):
    async def generate():
        async for chunk in agent.astream(...):
            yield f"data: {json.dumps(chunk)}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
```

### Opción D: Cache de follow-ups comunes
**Esfuerzo**: Medio (4h)
**Impacto estimado**: 30-50% mejora (en queries repetidas)

Cachear querySpecs de follow-ups para combinaciones comunes:
- "tecnología + mayor rentabilidad"
- "USA + menor TER"
- etc.

```python
# Redis o in-memory cache
FOLLOWUP_CACHE = {
    ("equitysector", "Technology"): [
        {"display_text": "Mayor rentabilidad", "query_spec": {...}},
        {"display_text": "Menor TER", "query_spec": {...}},
    ]
}
```

### Opción E: Reducir prompt del agente
**Esfuerzo**: Medio (3h)
**Impacto estimado**: 10-15% mejora

El prompt actual tiene ~800 líneas. Reducir a lo esencial:
- Mover ejemplos a un archivo separado (solo cargar si necesario)
- Simplificar schema (solo columnas más usadas)
- Quitar secciones redundantes

---

## 3. Plan de Implementación Recomendado

### Fase 1: Quick wins (1-2h)
1. **Ejecutar benchmark** para obtener baseline
2. **Añadir logs detallados** para medir iteraciones y llamadas
3. **Implementar Opción A** (simplificar prompt ANALYZE)

### Fase 2: Optimización principal (4-6h)
4. **Implementar Opción B** (agente ligero para analyze)
5. Re-ejecutar benchmark para medir mejora

### Fase 3: Mejoras adicionales (opcional)
6. **Opción E**: Reducir tamaño del prompt
7. **Opción D**: Cache de follow-ups comunes
8. **Opción C**: Streaming (si el usuario lo prefiere)

---

## 4. Métricas de Éxito

| Métrica | Baseline | Objetivo |
|---------|----------|----------|
| /nl response time | TBD | < 5s |
| /nl/analyze response time | TBD | < 3s |
| LLM calls per request | TBD | ≤ 2 |
| Follow-ups with valid querySpec | TBD | > 80% |

---

## 5. Riesgos

| Riesgo | Mitigación |
|--------|------------|
| QuerySpecs inválidos sin validación | Validar en frontend, mostrar error gracefully |
| Respuestas de menor calidad con prompt reducido | A/B testing, ajustar prompt iterativamente |
| Streaming complica el frontend | Implementar fallback a request normal |

---

## 6. Próximos pasos

1. [ ] Ejecutar benchmark inicial
2. [ ] Revisar logs para entender comportamiento actual
3. [ ] Decidir qué opciones implementar
4. [ ] Implementar cambios
5. [ ] Re-ejecutar benchmark
6. [ ] Validar mejora con usuario
