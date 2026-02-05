# Proyecto: GPTAdvisor AI Search - Filtros Pre-calculados

## Objetivo

Implementar el plan documentado en `docs/plan-precomputed-filters.md` para que:
1. Los follow-ups del agente incluyan QuerySpecs pre-calculados y validados
2. Al clicar un follow-up, los filtros se apliquen INMEDIATAMENTE (sin esperar al agente)
3. El agente analice los resultados EN PARALELO
4. Se muestre una `searchDescription` legible en el header

## Documentación de Referencia

- **Plan completo**: `docs/plan-precomputed-filters.md` (LEER PRIMERO)
- **Arquitectura**: `CLAUDE.md` y `docs/shared/architecture.md`
- **QuerySpec**: `docs/shared/query-spec.md`
- **Backend**: `docs/backend/architecture.md`
- **Frontend**: `docs/frontend/architecture.md`

## Tareas

Ejecuta las tareas en `.ralph/fix_plan.md` en orden secuencial.
Marca cada tarea como `[x]` cuando la completes.

## Reglas Estrictas

1. **Lee el plan completo** antes de empezar: `docs/plan-precomputed-filters.md`
2. **Sigue las especificaciones exactas** del plan (estructuras de datos, nombres de campos, etc.)
3. **Ejecuta tests** después de cada fase de backend
4. **No modifiques** archivos fuera del scope del plan
5. **Usa aliases de Pydantic** para camelCase en JSON (ej: `alias="querySpec"`)
6. **TypeScript estricto** en frontend
7. **Si hay errores**, corrígelos antes de continuar

## Comandos de Test

```bash
# Backend (desde raíz del proyecto)
cd backend && .venv/bin/python -m pytest tests/ -v

# Frontend
cd frontend && npm run build
```

## Criterio de Finalización

Cuando TODAS las tareas en `.ralph/fix_plan.md` estén marcadas como `[x]` y:
- Tests de backend pasen
- Build de frontend compile sin errores

Entonces incluye en tu respuesta final:
```
EXIT_SIGNAL: true
```
