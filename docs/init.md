# Especificación Técnica: Buscador de Productos con Lenguaje Natural

## Documento de Diseño para Desarrollo

**Versión:** 2.0  
**Fecha:** Diciembre 2024  
**Audiencia:** Desarrolladores Junior/Mid

---

## Tabla de Contenidos

1. [Visión General del Proyecto](#1-visión-general-del-proyecto)
2. [Arquitectura del Sistema](#2-arquitectura-del-sistema)
3. [Modelos de Datos](#3-modelos-de-datos)
4. [El Agente de IA (LangGraph)](#4-el-agente-de-ia-langgraph)
5. [Sistema de Filtros](#5-sistema-de-filtros)
6. [API del Backend](#6-api-del-backend)
7. [Frontend](#7-frontend)
8. [Flujos de Usuario](#8-flujos-de-usuario)
9. [Consideraciones de Implementación](#9-consideraciones-de-implementación)

---

## 1. Visión General del Proyecto

### 1.1 ¿Qué estamos construyendo?

Un buscador de fondos de inversión donde el usuario puede hacer búsquedas en **lenguaje natural** en lugar de usar filtros tradicionales. Por ejemplo, en vez de seleccionar manualmente "Tipo: Renta Variable" + "Sector: Tecnología" + "Rentabilidad > 0%", el usuario simplemente escribe:

> "Fondos de renta variable con exposición a tecnología y rentabilidad positiva este año"

El sistema interpreta esta consulta, genera los filtros apropiados, ejecuta la búsqueda en la base de datos y devuelve:
- Los resultados en una tabla
- Los filtros aplicados (que el usuario puede modificar)
- Un mensaje explicativo de la IA
- Sugerencias de follow-up

### 1.2 Características Principales

| Característica | Descripción |
|----------------|-------------|
| Búsqueda NL | El usuario escribe en lenguaje natural, un agente de IA traduce a filtros estructurados |
| Filtros Editables | Los filtros generados se muestran como "chips" que el usuario puede eliminar o modificar |
| Filtros Avanzados | Modal estilo Notion para construir filtros complejos con grupos AND/OR anidados |
| Columnas Dinámicas | El agente decide qué columnas mostrar según la consulta |
| Exposiciones | Soporte para filtrar por exposiciones del fondo (países, sectores, divisas, top 10 posiciones) |
| Paginación | Obligatoria en todas las consultas por volumen de datos |

### 1.3 Ejemplo de Flujo Completo

```
┌─────────────────────────────────────────────────────────────────┐
│ USUARIO ESCRIBE:                                                │
│ "fondos de renta variable con exposición a tecnología          │
│  y rentabilidad positiva este año"                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ EL AGENTE DE IA:                                                │
│ 1. Analiza la consulta                                          │
│ 2. Consulta el schema de la BD                                  │
│ 3. Genera QuerySpec (filtros + columnas + ordenación)          │
│ 4. Ejecuta query SQL                                            │
│ 5. Evalúa resultados (si son pocos, ajusta QuerySpec)          │
│ 6. Genera mensaje y sugerencias                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ EL USUARIO VE:                                                  │
│                                                                 │
│ 💬 "He encontrado 47 fondos de renta variable con               │
│     exposición a tecnología y rentabilidad positiva..."         │
│                                                                 │
│ Filtros: [Tipo: Renta Variable ✕] [Rent. YTD > 0% ✕]           │
│          [Exposición: Tecnología ✕]                    [+ Añadir]│
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐│
│ │ Nombre        │ ISIN    │ Tipo │ Rent. YTD │ Exposiciones   ││
│ ├─────────────────────────────────────────────────────────────┤│
│ │ Tech Growth   │ LU01... │ RV   │ +12.4%    │ [USA 45%,...]  ││
│ │ Global Tech   │ IE00... │ RV   │ +8.7%     │ [Tech 60%,...] ││
│ └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│ Sugerencias:                                                    │
│ • ¿Quieres ver solo fondos con TER < 1%?                       │
│ • ¿Filtrar por tamaño del fondo?                               │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Arquitectura del Sistema

### 2.1 Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │  Search Bar  │  │ Filter Chips │  │ Data Table   │  │ Advanced    │ │
│  │  (NL Input)  │  │ (Editables)  │  │ (Dinámica)   │  │ Filters     │ │
│  └──────────────┘  └──────────────┘  └──────────────┘  │ Modal       │ │
│                                                         └─────────────┘ │
│                              │                                           │
│               ┌──────────────┴──────────────┐                           │
│               │        QUERY SPEC           │                           │
│               │  (Cliente mantiene estado)  │                           │
│               └──────────────┬──────────────┘                           │
└──────────────────────────────┼──────────────────────────────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │                     │
                    ▼                     ▼
┌─────────────────────────────┐  ┌─────────────────────────────┐
│    POST /api/search/nl      │  │  POST /api/search/structured │
│    (Búsqueda NL)            │  │  (Filtros manuales)          │
│                             │  │                              │
│  • Recibe: query NL         │  │  • Recibe: QuerySpec         │
│  • Pasa por Agente IA       │  │  • NO usa IA                 │
│  • Devuelve: QuerySpec      │  │  • Usa Query Builder directo │
│  • Costoso (tokens LLM)     │  │  • Rápido y barato           │
└─────────────┬───────────────┘  └──────────────┬──────────────┘
              │                                  │
              ▼                                  │
┌─────────────────────────────┐                 │
│     AGENTE LANGGRAPH        │                 │
│                             │                 │
│  ┌─────────┐  ┌─────────┐  │                 │
│  │ REASON  │──│  ACT    │  │                 │
│  └────┬────┘  └────┬────┘  │                 │
│       │            │       │                 │
│       │    ┌───────┴────┐  │                 │
│       │    │   TOOLS    │  │                 │
│       │    │ - schema   │  │                 │
│       │    │ - query    │  │                 │
│       │    │ - response │  │                 │
│       │    └───────┬────┘  │                 │
│       │            │       │                 │
│       └────────────┘       │                 │
│            retry?          │                 │
└─────────────┬──────────────┘                 │
              │                                 │
              ▼                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     QUERY BUILDER (Compilador)                           │
│                                                                          │
│  Recibe: QuerySpec (filtros + columnas + ordenación + paginación)       │
│  Genera: SQL con JOINs, subqueries, paginación                          │
│  Valida: Automáticamente al compilar                                    │
│  Ejecuta: Query en PostgreSQL                                           │
└─────────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          BASE DE DATOS                                   │
│                                                                          │
│  ┌─────────────────┐      ┌─────────────────┐                          │
│  │     funds       │──1:N─│   exposures     │                          │
│  └─────────────────┘      └─────────────────┘                          │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Dos Endpoints, Un Formato

El sistema tiene **dos endpoints principales** que comparten el mismo Query Builder y devuelven el mismo formato de respuesta:

| Endpoint | Cuándo se usa | Usa IA | Latencia | Coste |
|----------|---------------|--------|----------|-------|
| `POST /api/search/nl` | Búsqueda en lenguaje natural | ✓ Sí | Alta (2-5s) | Alto (tokens LLM) |
| `POST /api/search/structured` | Modificar filtros, paginar, ordenar | ✗ No | Baja (<200ms) | Bajo |

**Ambos endpoints:**
- Reciben/generan un `QuerySpec`
- Devuelven el mismo formato de respuesta
- Usan el mismo Query Builder para compilar a SQL

**¿Por qué dos endpoints?**

Cuando el usuario escribe una búsqueda NL, necesitamos el agente de IA para interpretarla y generar el `QuerySpec`. Pero una vez que tenemos el `QuerySpec`, si el usuario solo quiere:
- Eliminar un filtro
- Añadir un filtro desde el modal
- Cambiar de página
- Ordenar por una columna

No tiene sentido volver a usar la IA. Usamos el Query Builder directamente con el `QuerySpec` modificado.

### 2.3 Responsabilidades de Cada Componente

#### Frontend
- Mantener el `QuerySpec` como estado local
- Renderizar tabla dinámica con las columnas del `QuerySpec`
- Permitir edición de filtros (eliminar, añadir desde modal)
- Decidir qué endpoint llamar según la acción del usuario
- Modificar el `QuerySpec` para cambios manuales

#### Agente LangGraph
- Interpretar consultas en lenguaje natural
- Generar un `QuerySpec` completo (filtros + columnas + ordenación)
- Ejecutar y evaluar queries (ciclo ReAct)
- Ajustar el `QuerySpec` si los resultados no son satisfactorios
- Generar mensaje y sugerencias para el usuario

#### Query Builder (Compilador)
- Transformar `QuerySpec` a SQL válido
- Manejar filtros de columnas simples
- Manejar filtros de exposiciones (con subqueries)
- Manejar grupos AND/OR anidados
- Aplicar paginación y ordenación
- Validar automáticamente al compilar

#### Base de Datos
- Almacenar fondos y sus exposiciones
- Ejecutar queries SQL

---

## 3. Modelos de Datos

### 3.1 Base de Datos

#### Tabla: funds

Esta es la tabla principal con la información de cada fondo. Las columnas exactas dependerán de tu schema real, pero como ejemplo:

| Columna | Tipo | Descripción |
|---------|------|-------------|
| id | integer | Identificador único |
| name | varchar | Nombre del fondo |
| isin | varchar | Código ISIN |
| fund_type | varchar | Tipo de fondo (renta_variable, renta_fija, mixto) |
| category | varchar | Categoría Morningstar o similar |
| currency | varchar | Divisa base |
| ter | decimal | Total Expense Ratio (%) |
| subscription_fee | decimal | Comisión de suscripción (%) |
| redemption_fee | decimal | Comisión de reembolso (%) |
| management_fee | decimal | Comisión de gestión (%) |
| success_fee | decimal | Comisión de éxito (%) |
| ytd_return | decimal | Rentabilidad año actual (%) |
| return_1y | decimal | Rentabilidad 1 año (%) |
| return_3y | decimal | Rentabilidad 3 años (%) |
| return_5y | decimal | Rentabilidad 5 años (%) |
| volatility | decimal | Volatilidad (%) |
| sharpe_ratio | decimal | Ratio de Sharpe |
| aum | decimal | Activos bajo gestión |
| inception_date | date | Fecha de lanzamiento |
| manager | varchar | Nombre del gestor |
| management_company | varchar | Gestora |

#### Tabla: exposures

Cada fondo puede tener múltiples exposiciones. Es una relación 1:N.

| Columna | Tipo | Descripción |
|---------|------|-------------|
| id | integer | Identificador único |
| instrument_id | integer | FK a funds.id |
| exposure_type | varchar(50) | Tipo de exposición |
| exposure_subtype | varchar(255) | Subtipo/valor de la exposición |
| weight | decimal | Peso de la exposición (0-1) |

**Valores posibles de exposure_type:**

| exposure_type | Descripción | Ejemplo de exposure_subtype |
|---------------|-------------|----------------------------|
| assettype | Tipo de activo | EQUITY, FIXED INCOME, CASH |
| countries | País | USA, ESP, GBR, DEU |
| currencies | Divisa | USD, EUR, GBP |
| equitysector | Sector de renta variable | Technology, Healthcare, Energy |
| bondsector | Sector de renta fija | Corporate Bond, Government |
| top10positions | Top 10 posiciones | "Apple Inc", "Microsoft Corp" |

**Nota importante:** Para `top10positions`, el `exposure_subtype` es texto libre (nombres de empresas), por lo que las búsquedas deben ser **fuzzy** (aproximadas) usando el operador `fuzzy`.

### 3.2 Estructuras de Datos del Sistema

#### QuerySpec (Especificación de Consulta)

**Esta es la estructura central del sistema.** Representa una consulta completa: qué filtrar, qué columnas devolver, cómo ordenar y paginar.

```
QuerySpec:
    base: string                  # Tabla principal (siempre "funds")
    filters: FilterGroup          # Estructura de filtros (AND/OR anidados)
    columns: Array<string>        # Columnas a devolver ["name", "isin", "ter", ...]
    sort: Array<SortCriteria>     # Ordenación [{ column: "ytd_return", direction: "DESC" }]
    page: number                  # Página actual (1-indexed)
    pageSize: number              # Filas por página (ej: 25)
```

#### SortCriteria (Criterio de Ordenación)

```
SortCriteria:
    column: string                # Nombre de la columna
    direction: "ASC" | "DESC"     # Dirección de ordenación
```

#### FilterCondition (Condición de Filtro Individual)

Representa un único criterio de filtrado.

```
FilterCondition:
    id: string                    # Identificador único del filtro
    type: "column" | "exposure"   # Tipo de filtro
    
    # Para filtros de columna (type = "column")
    column: string                # Nombre de la columna (ej: "ter", "ytd_return")
    
    # Para filtros de exposición (type = "exposure")
    exposureType: string          # Tipo de exposición (ej: "countries", "equitysector")
    exposureSubtype: string       # Valor a buscar (ej: "USA", "Technology")
    exposureField: "subtype" | "weight"  # Qué campo de exposure filtrar
    
    # Común a ambos tipos
    operator: string              # Operador de comparación
    value: any                    # Valor o valores a comparar
    
    # Para mostrar al usuario
    displayLabel: string          # Texto legible (ej: "TER < 1.5%")
```

**Operadores disponibles:**

| Operador | Descripción | Ejemplo de uso |
|----------|-------------|----------------|
| equals | Igual a | fund_type = "renta_variable" |
| not_equals | Distinto de | currency != "USD" |
| contains | Contiene texto | name ILIKE '%tech%' |
| not_contains | No contiene texto | name NOT ILIKE '%bond%' |
| gt | Mayor que | ytd_return > 0 |
| gte | Mayor o igual que | ter >= 1.5 |
| lt | Menor que | volatility < 20 |
| lte | Menor o igual que | aum <= 1000000000 |
| between | Entre dos valores | return_1y BETWEEN 5 AND 15 |
| in | Está en lista | fund_type IN ['renta_variable', 'mixto'] |
| not_in | No está en lista | category NOT IN ['money_market'] |
| is_empty | Es nulo/vacío | manager IS NULL |
| is_not_empty | No es nulo/vacío | ter IS NOT NULL |
| exists | Existe (para exposiciones) | EXISTS subquery |
| fuzzy | Búsqueda aproximada | Para top10positions y textos libres |

**Operador fuzzy:** El compilador transforma `fuzzy` en `ILIKE '%valor%'`. Se usa principalmente para:
- Búsquedas en `top10positions` (nombres de empresas)
- Cualquier campo de texto libre donde el usuario no conoce el valor exacto

#### FilterGroup (Grupo de Filtros)

Representa un grupo de condiciones unidas por AND u OR. Puede contener otros grupos (anidamiento).

```
FilterGroup:
    id: string                              # Identificador único del grupo
    logicalOperator: "AND" | "OR"           # Cómo se combinan los hijos
    children: Array<FilterCondition | FilterGroup>  # Condiciones o subgrupos
```

#### Ejemplo Completo de QuerySpec

Supongamos que el usuario quiere: "Fondos de renta variable con TER < 1.5% y (exposición a USA > 20% O exposición a Europa > 20%)"

```
QuerySpec:
  base: "funds"
  
  filters:
    id: "root"
    logicalOperator: "AND"
    children:
      - id: "f1"
        type: "column"
        column: "fund_type"
        operator: "equals"
        value: "renta_variable"
        displayLabel: "Tipo: Renta Variable"
      
      - id: "f2"
        type: "column"
        column: "ter"
        operator: "lt"
        value: 0.015
        displayLabel: "TER < 1.5%"
      
      - id: "g1"
        logicalOperator: "OR"
        children:
          - id: "f3"
            type: "exposure"
            exposureType: "countries"
            exposureSubtype: "USA"
            exposureField: "weight"
            operator: "gt"
            value: 0.20
            displayLabel: "País: USA > 20%"
          
          - id: "f4"
            type: "exposure"
            exposureType: "countries"
            exposureSubtype: "EUR"
            exposureField: "weight"
            operator: "gt"
            value: 0.20
            displayLabel: "País: Europa > 20%"
  
  columns: ["name", "isin", "fund_type", "ter", "ytd_return", "aum"]
  
  sort:
    - column: "ytd_return"
      direction: "DESC"
  
  page: 1
  pageSize: 25
```

Esto genera el SQL:

```sql
SELECT DISTINCT f.name, f.isin, f.fund_type, f.ter, f.ytd_return, f.aum
FROM funds f
WHERE f.fund_type = 'renta_variable'
  AND f.ter < 0.015
  AND (
    EXISTS (
      SELECT 1 FROM exposures e 
      WHERE e.instrument_id = f.id 
        AND e.exposure_type = 'countries' 
        AND e.exposure_subtype = 'USA'
        AND e.weight > 0.20
    )
    OR
    EXISTS (
      SELECT 1 FROM exposures e 
      WHERE e.instrument_id = f.id 
        AND e.exposure_type = 'countries' 
        AND e.exposure_subtype = 'EUR'
        AND e.weight > 0.20
    )
  )
ORDER BY f.ytd_return DESC
LIMIT 25 OFFSET 0
```

#### SearchResponse (Respuesta de Búsqueda)

Lo que devuelve el backend al frontend. **Ambos endpoints devuelven el mismo formato.**

```
SearchResponse:
    # Datos
    data: Array<Object>           # Los fondos (filas de la tabla)
    
    # El QuerySpec aplicado (para que el frontend lo mantenga)
    querySpec: QuerySpec
    
    # Paginación
    pagination:
        page: number              # Página actual (1-indexed)
        pageSize: number          # Filas por página
        totalCount: number        # Total de resultados
        totalPages: number        # Total de páginas
    
    # Solo en búsqueda NL (POST /api/search/nl)
    aiMessage: string             # Explicación de los resultados (opcional)
    followUps: Array<string>      # Sugerencias de búsqueda (opcional)
```

---

## 4. El Agente de IA (LangGraph)

### 4.1 ¿Qué es un Agente ReAct?

ReAct (Reasoning + Acting) es un patrón donde el modelo de IA:

1. **REASON (Razona):** Piensa qué hacer a continuación
2. **ACT (Actúa):** Ejecuta una herramienta
3. **OBSERVE (Observa):** Ve el resultado
4. **EVALUATE (Evalúa):** Decide si ha terminado o necesita otra iteración

```
        ┌─────────────────────────────────────────┐
        │                                         │
        ▼                                         │
   ┌─────────┐     ┌─────────┐     ┌─────────┐  │
   │ REASON  │────▶│   ACT   │────▶│ OBSERVE │──┘
   └─────────┘     └─────────┘     └─────────┘
        │                               │
        │         ┌─────────┐          │
        └────────▶│EVALUATE │◀─────────┘
                  └────┬────┘
                       │
              ┌────────┴────────┐
              ▼                 ▼
          [RETRY]            [END]
```

### 4.2 Estado del Agente

El agente mantiene un estado que se actualiza en cada paso:

```
AgentState:
    # Input original
    userQuery: string               # La consulta del usuario en NL
    
    # Historial de conversación con el LLM
    messages: Array<Message>        # Mensajes del ciclo ReAct
    
    # QuerySpec que se va construyendo/modificando
    querySpec: QuerySpec            # El spec completo
    
    # Resultados de la última ejecución
    queryResult: Array<Object>      # Datos devueltos
    totalCount: number              # Total de resultados
    
    # Output para el usuario
    aiMessage: string               # Mensaje explicativo
    followUps: Array<string>        # Sugerencias
    
    # Control del ciclo
    iteration: number               # Iteración actual
    maxIterations: number           # Máximo de iteraciones (ej: 5)
    shouldRetry: boolean            # ¿Necesita otra iteración?
    error: string                   # Error si lo hay
```

### 4.3 Herramientas (Tools) del Agente

El agente tiene acceso a **3 herramientas**:

#### Tool: get_schema

**Propósito:** Obtener la estructura completa de la base de datos, incluyendo valores categóricos y tipos de exposición.

**Input:** Ninguno

**Output:**
```
{
  tables: [
    {
      name: "funds",
      columns: [
        { name: "id", type: "integer", description: "Identificador único" },
        { name: "name", type: "varchar", description: "Nombre del fondo" },
        { name: "fund_type", type: "varchar", 
          possibleValues: ["renta_variable", "renta_fija", "mixto"] },
        { name: "category", type: "varchar",
          possibleValues: ["large_cap", "small_cap", "emerging", ...] },
        { name: "currency", type: "varchar",
          possibleValues: ["EUR", "USD", "GBP", ...] },
        { name: "ter", type: "decimal", description: "Total Expense Ratio" },
        { name: "ytd_return", type: "decimal", description: "Rentabilidad YTD" },
        ...
      ]
    }
  ],
  exposureTypes: [
    { 
      type: "countries", 
      subtypes: ["USA", "EUR", "GBR", "DEU", "JPN", "CHN", ...],
      description: "Exposición geográfica"
    },
    { 
      type: "equitysector", 
      subtypes: ["Technology", "Healthcare", "Energy", "Financial Services", ...],
      description: "Sector de renta variable"
    },
    { 
      type: "top10positions", 
      subtypes: null,  // Es texto libre, no hay lista
      description: "Top 10 posiciones - usar búsqueda fuzzy",
      useFuzzy: true
    },
    ...
  ]
}
```

**Cuándo usarla:** Al inicio de cada consulta, para conocer la estructura de la BD y los valores posibles.

#### Tool: execute_query

**Propósito:** Ejecutar una búsqueda con un QuerySpec completo.

**Input:**
```
{
  querySpec: QuerySpec  # El spec completo
}
```

**Output:**
```
{
  data: [...],           # Filas de resultados (paginadas)
  totalCount: 47,        # Total sin paginar
  sqlExecuted: "SELECT ..."  # Para debug
}
```

**Cuándo usarla:** Cuando el agente ha construido un QuerySpec y quiere ejecutarlo.

**Nota:** El compilador valida automáticamente el QuerySpec al ejecutar. Si hay errores (columna inexistente, operador inválido, etc.), devuelve un error descriptivo que el agente puede usar para corregir.

#### Tool: generate_response

**Propósito:** Generar el mensaje final y sugerencias para el usuario.

**Input:**
```
{
  userQuery: "fondos de renta variable...",
  querySpec: QuerySpec,
  resultCount: 47,
  sampleResults: [...3 primeros resultados...]
}
```

**Output:**
```
{
  aiMessage: "He encontrado 47 fondos de renta variable con exposición a tecnología...",
  followUps: [
    "¿Quieres ver solo los fondos con TER menor al 1%?",
    "¿Te interesa filtrar por tamaño del fondo?",
    "¿Prefieres ver los de mayor rentabilidad primero?"
  ]
}
```

**Cuándo usarla:** Al final, cuando el agente está satisfecho con los resultados.

### 4.4 Flujo de Ejecución del Agente

A continuación se describe paso a paso cómo el agente procesa una consulta.

#### Ejemplo: "fondos de renta variable con exposición a tecnología y rentabilidad positiva este año"

---

**ITERACIÓN 1: Conocer la BD**

**Paso: REASON**

El LLM recibe:
```
Sistema: Eres un asistente que traduce consultas en lenguaje natural sobre
fondos de inversión a QuerySpec estructurados.

Usuario: fondos de renta variable con exposición a tecnología y rentabilidad positiva este año
```

El LLM piensa:
```
El usuario busca:
1. Tipo de fondo: renta variable
2. Exposición: tecnología (probablemente sector)
3. Rentabilidad YTD > 0

Primero necesito ver el schema para saber los nombres exactos de las columnas y valores.
```

**Paso: ACT**

El LLM decide llamar a: `get_schema()`

**Paso: OBSERVE**

Recibe la estructura de la BD con columnas, tipos, valores posibles y tipos de exposición.

**Paso: EVALUATE**

```
Ahora sé que:
- La columna es fund_type con valores ["renta_variable", "renta_fija", "mixto"]
- La rentabilidad YTD está en ytd_return
- Para tecnología, hay exposure_type = "equitysector" con subtype "Technology"

Voy a construir el QuerySpec y ejecutar.
shouldRetry = true
```

---

**ITERACIÓN 2: Ejecutar Query**

**Paso: REASON**

```
Construyo el QuerySpec:
- Filtro: fund_type = "renta_variable"
- Filtro: ytd_return > 0
- Filtro: exposure equitysector = "Technology" (exists)
- Columnas relevantes: name, isin, fund_type, ytd_return, ter, aum
- Ordenar por ytd_return DESC
```

**Paso: ACT**

El LLM llama a: `execute_query(querySpec)`

Con QuerySpec:
```
{
  base: "funds",
  filters: {
    logicalOperator: "AND",
    children: [
      { type: "column", column: "fund_type", operator: "equals", value: "renta_variable" },
      { type: "column", column: "ytd_return", operator: "gt", value: 0 },
      { type: "exposure", exposureType: "equitysector", exposureSubtype: "Technology", operator: "exists" }
    ]
  },
  columns: ["name", "isin", "fund_type", "ytd_return", "ter", "aum"],
  sort: [{ column: "ytd_return", direction: "DESC" }],
  page: 1,
  pageSize: 25
}
```

**Paso: OBSERVE**

```
{
  data: [...25 fondos...],
  totalCount: 47,
  sqlExecuted: "SELECT ... WHERE ... ORDER BY ytd_return DESC LIMIT 25"
}
```

**Paso: EVALUATE**

```
47 resultados es razonable. Los datos son relevantes.
Ahora debo generar el mensaje y sugerencias.

shouldRetry = true (una iteración más para generar respuesta)
```

---

**ITERACIÓN 3: Generar Respuesta**

**Paso: REASON**

```
Tengo buenos resultados. Genero la respuesta para el usuario.
```

**Paso: ACT**

El LLM llama a: `generate_response(...)`

**Paso: OBSERVE**

```
{
  aiMessage: "He encontrado 47 fondos de renta variable con exposición al sector tecnología y rentabilidad positiva en lo que va de año. Los resultados están ordenados por rentabilidad.",
  followUps: [
    "¿Quieres ver solo los fondos con TER menor al 1%?",
    "¿Te interesa filtrar por tamaño del fondo (AUM)?",
    "¿Prefieres ver solo fondos en EUR?"
  ]
}
```

**Paso: EVALUATE**

```
Tengo todo lo necesario. Fin.
shouldRetry = false
```

---

### 4.5 Manejo de Casos Especiales

#### Caso: Pocos Resultados (0-5)

Si el agente ejecuta una query y obtiene muy pocos resultados:

```
Iteración N: execute_query → totalCount: 2

EVALUATE:
"Solo 2 resultados. El filtro puede ser muy restrictivo.
Voy a ajustar el QuerySpec relajando algún filtro."

Iteración N+1: Modifica querySpec (ej: quita un filtro o cambia operador)
              execute_query → totalCount: 45

EVALUATE:
"Ahora tengo 45 resultados. Mejor."
```

El agente NO crea grupos OR automáticamente para "adivinar". Simplemente ajusta el QuerySpec de forma explícita.

#### Caso: Demasiados Resultados (>1000)

```
EVALUATE:
"Hay 5000 resultados. Sugeriré al usuario que añada más filtros
en las followUps en lugar de devolver todo."

followUps: [
  "Hay muchos fondos. ¿Quieres filtrar por TER < 1%?",
  "¿Te interesa solo fondos de gestoras específicas?"
]
```

#### Caso: Búsqueda en Top 10 Positions

Cuando el usuario busca por una empresa en las posiciones:

```
Usuario: "fondos que tengan Nvidia en cartera"

El agente usa operator: "fuzzy" directamente:

{
  type: "exposure",
  exposureType: "top10positions",
  exposureSubtype: "nvidia",  // El compilador hará ILIKE '%nvidia%'
  operator: "fuzzy",
  displayLabel: "Posición: Nvidia"
}
```

El compilador transforma `fuzzy` en `ILIKE '%nvidia%'`. No hay lógica especial de EntityResolver.

### 4.6 Selección de Columnas

El agente elige las columnas basándose en la consulta del usuario:

| Si el usuario pregunta por... | Incluir columnas |
|-------------------------------|------------------|
| Rentabilidad | ytd_return, return_1y, return_3y |
| Costes | ter, management_fee, subscription_fee |
| Riesgo | volatility, sharpe_ratio |
| Tamaño | aum |
| Exposiciones | (se añaden aparte en la respuesta) |

**Columnas siempre presentes:** name, isin

**Ejemplos:**

```
"fondos con buen sharpe ratio"
→ columns: ["name", "isin", "sharpe_ratio", "volatility", "ytd_return"]

"fondos baratos"
→ columns: ["name", "isin", "ter", "management_fee", "ytd_return"]

"fondos en USA"
→ columns: ["name", "isin", "ytd_return", "ter"]
   (las exposiciones se devuelven como campo extra, no como columna)
```

### 4.7 Prompt del Sistema para el Agente

```
Eres un asistente especializado en traducir consultas en lenguaje natural sobre
fondos de inversión a QuerySpec estructurados para una base de datos.

Tu objetivo es:
1. Entender qué busca el usuario
2. Consultar el schema para conocer columnas y valores exactos
3. Construir un QuerySpec con filtros, columnas y ordenación apropiados
4. Ejecutar la query y evaluar si los resultados son satisfactorios
5. Ajustar el QuerySpec si es necesario (pocos/muchos resultados)
6. Generar un mensaje claro y sugerencias útiles

Reglas importantes:
- Siempre empieza consultando el schema con get_schema()
- Los valores de filtros deben coincidir EXACTAMENTE con la BD
- Para campos de texto libre (top10positions), usa operator: "fuzzy"
- Selecciona solo las columnas relevantes para la consulta
- Si hay pocos resultados (<5), considera relajar filtros
- Si hay muchos resultados (>1000), sugiere filtros adicionales en followUps
- El usuario habla español, responde siempre en español

Tienes un máximo de 5 iteraciones. Si no puedes completar la tarea, devuelve
el mejor resultado parcial con una explicación.
```

---

## 5. Sistema de Filtros

### 5.1 Tipos de Filtros Soportados

#### Filtros de Columna

Filtran directamente sobre columnas de la tabla `funds`.

| Tipo de Columna | Operadores Disponibles | Ejemplo |
|-----------------|------------------------|---------|
| Texto | equals, contains, not_contains, fuzzy, is_empty, is_not_empty | nombre contiene "tech" |
| Numérico | equals, gt, gte, lt, lte, between, is_empty, is_not_empty | TER < 1.5% |
| Porcentaje | equals, gt, gte, lt, lte, between, is_empty, is_not_empty | rentabilidad YTD > 0% |
| Categórico | equals, in, not_in, is_empty, is_not_empty | tipo IN [renta_variable, mixto] |
| Fecha | equals, gt, lt, between, is_empty, is_not_empty | fecha lanzamiento > 2020 |
| Booleano | equals, is_empty, is_not_empty | es_institucional = true |

**Nota:** `is_empty` genera `IS NULL` e `is_not_empty` genera `IS NOT NULL`. Ambos operadores son válidos para todos los tipos de datos y no requieren valor.

#### Filtros de Exposición

Filtran basándose en la tabla `exposures`. Son más complejos porque implican subqueries.

**Nivel 1: Existencia simple**
> "¿Tiene el fondo alguna exposición a USA?"

```
type: exposure
exposureType: countries
exposureSubtype: USA
operator: exists
```

SQL generado:
```sql
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = f.id AND e.exposure_subtype = 'USA')
```

**Nivel 2: Existencia con tipo**
> "¿Tiene exposición al sector tecnología?"

```
type: exposure
exposureType: equitysector
exposureSubtype: Technology
operator: exists
```

SQL generado:
```sql
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = f.id 
        AND e.exposure_type = 'equitysector' AND e.exposure_subtype = 'Technology')
```

**Nivel 3: Con peso mínimo/máximo**
> "¿Tiene más del 20% en USA?"

```
type: exposure
exposureType: countries
exposureSubtype: USA
exposureField: weight
operator: gt
value: 0.20
```

SQL generado:
```sql
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = f.id 
        AND e.exposure_subtype = 'USA' AND e.weight > 0.20)
```

**Nivel 4: Múltiples exposiciones (AND)**
> "Tiene exposición a USA Y a tecnología"

Esto se logra con dos filtros de exposición separados en un grupo AND.

**Nivel 5: Búsqueda fuzzy en top10positions**
> "Fondos que tengan Apple en sus posiciones"

```
type: exposure
exposureType: top10positions
exposureSubtype: apple
operator: fuzzy
```

SQL generado:
```sql
EXISTS (SELECT 1 FROM exposures e WHERE e.instrument_id = f.id 
        AND e.exposure_type = 'top10positions' AND e.exposure_subtype ILIKE '%apple%')
```

**Nivel 6: Agregaciones**
> "Fondos con más del 50% total en renta variable"

```
type: exposure
exposureType: assettype
exposureSubtype: EQUITY
exposureField: weight
operator: sum_gt
value: 0.50
```

SQL generado:
```sql
f.id IN (
  SELECT e.instrument_id FROM exposures e 
  WHERE e.exposure_type = 'assettype' AND e.exposure_subtype = 'EQUITY'
  GROUP BY e.instrument_id
  HAVING SUM(e.weight) > 0.50
)
```

### 5.2 Grupos AND/OR Anidados

El sistema soporta anidamiento ilimitado de grupos. Esto permite queries complejas como:

> "Fondos de renta variable o mixtos, con TER < 1%, y que tengan exposición a (USA > 20% O Europa > 20%)"

```
filters (AND):
├── grupo1 (OR):
│   ├── fund_type = renta_variable
│   └── fund_type = mixto
├── ter < 0.01
└── grupo2 (OR):
    ├── exposure: USA > 20%
    └── exposure: EUR > 20%
```

SQL resultante:
```sql
WHERE (fund_type = 'renta_variable' OR fund_type = 'mixto')
  AND ter < 0.01
  AND (
    EXISTS (SELECT 1 FROM exposures WHERE ... AND exposure_subtype = 'USA' AND weight > 0.20)
    OR
    EXISTS (SELECT 1 FROM exposures WHERE ... AND exposure_subtype = 'EUR' AND weight > 0.20)
  )
```

### 5.3 Query Builder (Compilador): Algoritmo

El Query Builder recibe un `QuerySpec` y genera SQL. El algoritmo es recursivo:

```
función compile(querySpec):
    # 1. Validar el querySpec (columnas existen, operadores válidos, etc.)
    validar(querySpec)
    
    # 2. Construir SELECT
    selectClause = "SELECT DISTINCT " + querySpec.columns.join(", ")
    
    # 3. Construir FROM
    fromClause = "FROM " + querySpec.base + " f"
    
    # 4. Construir WHERE (recursivo)
    whereClause = "WHERE " + buildWhereClause(querySpec.filters)
    
    # 5. Construir ORDER BY
    orderClause = buildOrderClause(querySpec.sort)
    
    # 6. Construir LIMIT/OFFSET
    limitClause = buildPagination(querySpec.page, querySpec.pageSize)
    
    devolver selectClause + fromClause + whereClause + orderClause + limitClause


función buildWhereClause(grupo):
    cláusulas = []
    
    para cada hijo en grupo.children:
        si hijo es FilterGroup:
            # Recursión
            subclause = buildWhereClause(hijo)
            cláusulas.añadir("(" + subclause + ")")
        sino:
            # Es FilterCondition
            cláusulas.añadir(buildCondition(hijo))
    
    separador = " " + grupo.logicalOperator + " "
    devolver separador.join(cláusulas)


función buildCondition(condición):
    si condición.type == "column":
        devolver buildColumnCondition(condición)
    sino si condición.type == "exposure":
        devolver buildExposureCondition(condición)


función buildColumnCondition(cond):
    si cond.operator == "fuzzy":
        devolver f"{cond.column} ILIKE '%{escape(cond.value)}%'"
    sino:
        operadorSQL = mapearOperador(cond.operator)
        devolver f"{cond.column} {operadorSQL} {formatearValor(cond.value)}"


función buildExposureCondition(cond):
    subqueryParts = ["e.instrument_id = f.id"]
    
    si cond.exposureType:
        subqueryParts.añadir(f"e.exposure_type = '{cond.exposureType}'")
    
    si cond.operator == "fuzzy":
        subqueryParts.añadir(f"e.exposure_subtype ILIKE '%{escape(cond.exposureSubtype)}%'")
    sino:
        subqueryParts.añadir(f"e.exposure_subtype = '{cond.exposureSubtype}'")
    
    si cond.exposureField == "weight" y cond.value != null:
        opSQL = mapearOperador(cond.operator)
        subqueryParts.añadir(f"e.weight {opSQL} {cond.value}")
    
    subqueryWhere = " AND ".join(subqueryParts)
    devolver f"EXISTS (SELECT 1 FROM exposures e WHERE {subqueryWhere})"
```

### 5.4 Categorías de Filtros para el Modal

El modal de filtros avanzados organiza los filtros en categorías. Esta estructura se carga del endpoint `GET /api/filters/categories`.

```
FilterCategory:
    id: string
    label: string
    icon: string              # Icono para la pestaña
    children: Array<FilterCategory>  # Subcategorías (opcional)
    filters: Array<FilterDefinition>

FilterDefinition:
    id: string
    label: string
    column: string            # Para filtros de columna
    exposureType: string      # Para filtros de exposición
    dataType: "text" | "number" | "percent" | "category" | "date" | "exposure"
    operators: Array<string>  # Operadores disponibles
    options: Array<string>    # Para categóricos, valores posibles (cargados dinámicamente)
```

**Estructura de categorías:**

```
├── General
│   ├── Nombre (text)
│   ├── ISIN (text)
│   ├── Tipo de fondo (category)
│   ├── Categoría (category)
│   └── Gestora (category)
│
├── Costes
│   ├── TER (percent)
│   ├── Comisión de suscripción (percent)
│   ├── Comisión de reembolso (percent)
│   ├── Comisión de gestión (percent)
│   └── Comisión de éxito (percent)
│
├── Rentabilidades
│   ├── Rentabilidad YTD (percent)
│   ├── Rentabilidad 1 año (percent)
│   ├── Rentabilidad 3 años (percent)
│   └── Rentabilidad 5 años (percent)
│
├── Riesgo
│   ├── Volatilidad (percent)
│   ├── Sharpe Ratio (number)
│   └── Máximo Drawdown (percent)
│
├── Exposición
│   ├── Países
│   │   └── ...cargados dinámicamente de BD
│   │
│   ├── Sectores
│   │   └── ...cargados dinámicamente de BD
│   │
│   ├── Divisas
│   │   └── ...cargados dinámicamente de BD
│   │
│   └── Top 10 Posiciones
│       └── Buscar... (input libre con fuzzy)
│
└── Otros
    ├── Patrimonio AUM (number)
    ├── Fecha de lanzamiento (date)
    └── Divisa base (category)
```

---

## 6. API del Backend

### 6.1 Endpoints

#### POST /api/search/nl

**Propósito:** Búsqueda con lenguaje natural. Usa el agente de IA.

**Request:**
```
{
  "query": "fondos de renta variable con exposición a tecnología",
  "page": 1,
  "pageSize": 25
}
```

**Response:**
```
{
  "data": [
    {
      "id": 123,
      "name": "Tech Growth Fund",
      "isin": "LU0123456789",
      "fund_type": "renta_variable",
      "ytd_return": 0.124,
      "ter": 0.015,
      "exposures": [
        { "type": "countries", "subtype": "USA", "weight": 0.45 },
        { "type": "equitysector", "subtype": "Technology", "weight": 0.60 }
      ]
    },
    ...
  ],
  "querySpec": {
    "base": "funds",
    "filters": {
      "id": "root",
      "logicalOperator": "AND",
      "children": [
        {
          "id": "f1",
          "type": "column",
          "column": "fund_type",
          "operator": "equals",
          "value": "renta_variable",
          "displayLabel": "Tipo: Renta Variable"
        },
        {
          "id": "f2",
          "type": "exposure",
          "exposureType": "equitysector",
          "exposureSubtype": "Technology",
          "operator": "exists",
          "displayLabel": "Exposición: Tecnología"
        }
      ]
    },
    "columns": ["name", "isin", "fund_type", "ytd_return", "ter"],
    "sort": [{ "column": "ytd_return", "direction": "DESC" }],
    "page": 1,
    "pageSize": 25
  },
  "pagination": {
    "page": 1,
    "pageSize": 25,
    "totalCount": 47,
    "totalPages": 2
  },
  "aiMessage": "He encontrado 47 fondos de renta variable con exposición a tecnología...",
  "followUps": [
    "¿Quieres ver solo los fondos con TER menor al 1%?",
    "¿Te interesa filtrar por tamaño del fondo?"
  ]
}
```

---

#### POST /api/search/structured

**Propósito:** Búsqueda con QuerySpec estructurado. NO usa IA.

**Request:**
```
{
  "querySpec": {
    "base": "funds",
    "filters": {
      "id": "root",
      "logicalOperator": "AND",
      "children": [
        {
          "id": "f1",
          "type": "column",
          "column": "fund_type",
          "operator": "equals",
          "value": "renta_variable"
        },
        {
          "id": "f2",
          "type": "column",
          "column": "ter",
          "operator": "lt",
          "value": 0.015
        }
      ]
    },
    "columns": ["name", "isin", "fund_type", "ter", "ytd_return"],
    "sort": [{ "column": "ytd_return", "direction": "DESC" }],
    "page": 1,
    "pageSize": 25
  }
}
```

**Response:**
```
{
  "data": [...],
  "querySpec": { ... mismo que se envió ... },
  "pagination": {
    "page": 1,
    "pageSize": 25,
    "totalCount": 123,
    "totalPages": 5
  }
}
```

**Nota:** Este endpoint NO devuelve `aiMessage` ni `followUps`.

---

#### GET /api/filters/categories

**Propósito:** Obtener la estructura de categorías y filtros disponibles para el modal.

**Response:**
```
{
  "categories": [
    {
      "id": "general",
      "label": "General",
      "icon": "info",
      "filters": [
        {
          "id": "name",
          "label": "Nombre",
          "column": "name",
          "dataType": "text",
          "operators": ["contains", "not_contains", "equals", "fuzzy"]
        },
        {
          "id": "fund_type",
          "label": "Tipo de fondo",
          "column": "fund_type",
          "dataType": "category",
          "operators": ["equals", "in", "not_in"],
          "options": ["renta_variable", "renta_fija", "mixto"]
        }
      ]
    },
    {
      "id": "exposure",
      "label": "Exposición",
      "icon": "globe",
      "children": [
        {
          "id": "exposure_countries",
          "label": "Países",
          "filters": []  // Se cargan con GET /api/filters/exposure-options
        }
      ]
    }
  ]
}
```

---

#### GET /api/filters/exposure-options

**Propósito:** Obtener valores disponibles para un tipo de exposición.

**Query params:**
```
?type=countries
```

**Response:**
```
{
  "exposureType": "countries",
  "options": [
    { "value": "USA", "label": "Estados Unidos", "count": 234 },
    { "value": "EUR", "label": "Europa", "count": 189 },
    { "value": "GBR", "label": "Reino Unido", "count": 156 },
    ...
  ]
}
```

El `count` indica cuántos fondos tienen esa exposición (útil para mostrar al usuario).

---

#### GET /api/schema

**Propósito:** Obtener el schema completo de la BD (usado internamente por el agente).

**Response:**
```
{
  "tables": [
    {
      "name": "funds",
      "columns": [
        { "name": "id", "type": "integer", "nullable": false },
        { "name": "name", "type": "varchar", "nullable": false },
        { "name": "fund_type", "type": "varchar", "nullable": false, 
          "possibleValues": ["renta_variable", "renta_fija", "mixto"] },
        ...
      ]
    }
  ],
  "exposureTypes": [
    { "type": "countries", "subtypes": ["USA", "EUR", "GBR", ...] },
    { "type": "equitysector", "subtypes": ["Technology", "Healthcare", ...] },
    { "type": "top10positions", "subtypes": null, "useFuzzy": true }
  ]
}
```

---

### 6.2 Códigos de Error

| Código | Descripción | Ejemplo |
|--------|-------------|---------|
| 400 | Request inválido | QuerySpec mal formado |
| 422 | Error de validación | Operador no válido para tipo de columna |
| 500 | Error interno | Fallo en BD o agente |
| 504 | Timeout | El agente tardó demasiado |

**Formato de error:**
```
{
  "error": {
    "code": "INVALID_FILTER",
    "message": "El operador 'contains' no es válido para columnas numéricas",
    "details": {
      "column": "ter",
      "operator": "contains"
    }
  }
}
```

---

## 7. Frontend

### 7.1 Componentes Principales

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           SearchPage                                     │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                        SearchBar                                    │ │
│  │  ┌──────────────────────────────────────────────────┐ ┌─────────┐ │ │
│  │  │ 🔍 Busca fondos en lenguaje natural...           │ │ Buscar  │ │ │
│  │  └──────────────────────────────────────────────────┘ └─────────┘ │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                       AIMessageBox                                  │ │
│  │  💬 "He encontrado 47 fondos de renta variable..."                 │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                       FilterChips                                   │ │
│  │  ┌──────────────────┐ ┌─────────────────┐ ┌───────────────────┐   │ │
│  │  │ Tipo: RV       ✕ │ │ Rent. YTD > 0% ✕│ │ Expo: Tech      ✕ │   │ │
│  │  └──────────────────┘ └─────────────────┘ └───────────────────┘   │ │
│  │                                         [+ Añadir] [⚙ Avanzados]  │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                       DataTable                                     │ │
│  │  ┌──────────┬─────────┬───────┬───────────┬────────────────────┐  │ │
│  │  │ Nombre ▼ │ ISIN    │ Tipo  │ Rent. YTD │ Exposiciones       │  │ │
│  │  ├──────────┼─────────┼───────┼───────────┼────────────────────┤  │ │
│  │  │ Tech Gro │ LU01... │ RV    │ +12.4%    │ [USA 45%, Tech 60%]│  │ │
│  │  │ Global T │ IE00... │ RV    │ +8.7%     │ [EUR 30%, ...]     │  │ │
│  │  └──────────┴─────────┴───────┴───────────┴────────────────────┘  │ │
│  │                                                                    │ │
│  │  ┌────────────────────────────────────────────────────────────┐   │ │
│  │  │                    Pagination                               │   │ │
│  │  │  Mostrando 1-25 de 47        [◀] [1] [2] [▶]               │   │ │
│  │  └────────────────────────────────────────────────────────────┘   │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                    FollowUpSuggestions                             │ │
│  │  • ¿Quieres ver solo fondos con TER < 1%?                         │ │
│  │  • ¿Filtrar por tamaño del fondo?                                 │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                    AdvancedFiltersModal                                  │
│  (Se abre al hacer clic en "Avanzados")                                 │
│                                                                          │
│  ┌───────────┬───────────────────┬──────────────────────────────────┐  │
│  │ CATEGORÍA │ FILTROS           │ FILTROS APLICADOS                │  │
│  ├───────────┼───────────────────┼──────────────────────────────────┤  │
│  │           │                   │ ┌────────────────────────────┐   │  │
│  │ ○ General │ □ Nombre          │ │ Y ▾                        │   │  │
│  │ ● Costes  │ □ ISIN            │ ├────────────────────────────┤   │  │
│  │ ○ Rent.   │ □ Gestora         │ │ TER < 1.5%             [x] │   │  │
│  │ ○ Riesgo  │ ─────────────     │ │ Comisión susc = 0      [x] │   │  │
│  │ ○ Expos.  │ ☑ TER             │ └────────────────────────────┘   │  │
│  │   ├ Países│ ☑ Com. suscr.     │                                  │  │
│  │   ├ Sector│ □ Com. reemb.     │ ┌────────────────────────────┐   │  │
│  │   └ Top10 │ □ Com. gestión    │ │ O ▾                        │   │  │
│  │ ○ Otros   │                   │ ├────────────────────────────┤   │  │
│  │           │                   │ │ País: USA ≥ 20%        [x] │   │  │
│  │           │                   │ │ País: EUR ≥ 10%        [x] │   │  │
│  │           │                   │ └────────────────────────────┘   │  │
│  │           │                   │                                  │  │
│  │           │                   │ [+ Añadir grupo AND]             │  │
│  │           │                   │ [+ Añadir grupo OR]              │  │
│  └───────────┴───────────────────┴──────────────────────────────────┘  │
│                                                                          │
│                                    [Limpiar todo]  [Aplicar filtros]    │
└─────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Estado Global del Frontend

El frontend mantiene el `QuerySpec` como fuente de verdad:

```
SearchState:
    # El QuerySpec ES el estado principal
    querySpec: QuerySpec          # Filtros, columnas, ordenación, paginación
    
    # Datos de respuesta
    data: Array<Object>           # Filas actuales
    totalCount: number            # Total de resultados
    
    # UI
    isLoading: boolean
    aiMessage: string             # Último mensaje de IA (opcional)
    followUps: Array<string>      # Últimas sugerencias (opcional)
    
    # Modal
    isAdvancedFiltersOpen: boolean
```

**Nota:** Todo lo de filtros, orden, paginación y columnas está dentro de `querySpec`. No hay duplicación de estado.

### 7.3 Lógica de Decisión: ¿Qué Endpoint Llamar?

```
función handleUserAction(acción):
    
    si acción.tipo == "BUSQUEDA_NL":
        # Nueva búsqueda en lenguaje natural
        # El agente generará un QuerySpec nuevo
        llamar POST /api/search/nl con { query: acción.texto }
        actualizar estado.querySpec con la respuesta
        
    sino si acción.tipo == "ELIMINAR_FILTRO":
        # Usuario eliminó un chip de filtro
        # Modificar querySpec localmente
        eliminar filtro de estado.querySpec.filters
        estado.querySpec.page = 1  # Volver a página 1
        llamar POST /api/search/structured con { querySpec: estado.querySpec }
        
    sino si acción.tipo == "AÑADIR_FILTRO":
        # Usuario añadió filtro desde modal
        # Modificar querySpec localmente
        añadir filtro a estado.querySpec.filters
        estado.querySpec.page = 1  # Volver a página 1
        llamar POST /api/search/structured con { querySpec: estado.querySpec }
        
    sino si acción.tipo == "CAMBIAR_PAGINA":
        # Usuario cambió de página
        estado.querySpec.page = acción.nuevaPagina
        llamar POST /api/search/structured con { querySpec: estado.querySpec }
        
    sino si acción.tipo == "ORDENAR":
        # Usuario hizo clic en header de columna
        actualizar estado.querySpec.sort
        estado.querySpec.page = 1  # Volver a página 1
        llamar POST /api/search/structured con { querySpec: estado.querySpec }
        
    sino si acción.tipo == "CLICK_FOLLOWUP":
        # Usuario hizo clic en una sugerencia de follow-up
        # Tratarlo como nueva búsqueda NL
        llamar POST /api/search/nl con { query: acción.sugerencia }
        actualizar estado.querySpec con la respuesta
```

### 7.4 Componente: FilterChips

Muestra los filtros aplicados como chips eliminables.

**Props:**
```
querySpec: QuerySpec
onRemoveFilter: (filterId: string) => void
onAddFilter: () => void  // Abre modal simple
onOpenAdvanced: () => void  // Abre modal avanzado
```

**Comportamiento:**
- Renderiza recursivamente los grupos y condiciones del `querySpec.filters`
- Para grupos anidados, muestra el operador lógico ("Y", "O")
- Cada chip tiene un botón X para eliminar
- Al eliminar, llama a `onRemoveFilter` con el ID del filtro
- El botón "+ Añadir" abre un mini-modal para añadir un filtro simple
- El botón "Avanzados" abre el modal completo

**Ejemplo visual:**
```
┌─────────────────────────────────────────────────────────────────────────┐
│ Y:  [Tipo: RV ✕]  [TER < 1.5% ✕]                                       │
│                                                                         │
│     O:  [País: USA > 20% ✕]  [País: EUR > 20% ✕]                       │
│                                                                         │
│                                              [+ Añadir] [⚙ Avanzados]  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 7.5 Componente: DataTable

Tabla dinámica que renderiza las columnas del `querySpec.columns`.

**Props:**
```
columns: Array<string>  # Desde querySpec.columns
data: Array<Object>
sort: Array<SortCriteria>  # Desde querySpec.sort
onSort: (column: string) => void
```

**Comportamiento:**
- Renderiza headers dinámicamente según `columns`
- Headers clicables para ordenar
- Formatea valores según el tipo de dato (inferido o de metadatos)
- La columna "exposures" renderiza como lista expandible

**Formateo por tipo:**

| Tipo | Formateo |
|------|----------|
| text | Tal cual |
| number | Separador de miles (1,234,567) |
| percent | Signo + color (verde/rojo) + símbolo % |
| currency | Símbolo moneda + formato (€1,234.56) |
| category | Badge/Chip con color |
| exposures | Lista colapsable: "[USA 45%, EUR 30%] +3 más" |

### 7.6 Componente: AdvancedFiltersModal

Modal de tres columnas para construir filtros complejos.

**Props:**
```
isOpen: boolean
onClose: () => void
currentQuerySpec: QuerySpec
onApply: (newQuerySpec: QuerySpec) => void
categories: Array<FilterCategory>  # Del endpoint GET /api/filters/categories
```

**Estado interno:**
```
selectedCategory: string          # Categoría seleccionada en columna 1
selectedSubcategory: string       # Subcategoría (para exposiciones)
workingQuerySpec: QuerySpec       # Copia que se está editando
activeGroupId: string             # Grupo activo donde se añaden filtros
```

**Comportamiento:**

1. **Columna 1 (Categorías):**
   - Lista de categorías (General, Costes, Rentabilidades, etc.)
   - Categorías expandibles (Exposición → Países, Sectores, etc.)
   - Al seleccionar, actualiza columna 2

2. **Columna 2 (Filtros disponibles):**
   - Lista de filtros de la categoría seleccionada
   - Para exposiciones, carga opciones dinámicamente del endpoint `GET /api/filters/exposure-options`
   - Al hacer clic en un filtro, abre mini-modal para configurar operador y valor

3. **Columna 3 (Filtros aplicados):**
   - Muestra la estructura de grupos y filtros del `workingQuerySpec`
   - Permite seleccionar el grupo activo (donde se añadirán nuevos filtros)
   - Permite eliminar filtros individuales (botón X)
   - Botones para añadir nuevos grupos AND/OR

4. **Acciones:**
   - "Limpiar todo": Vacía los filtros del `workingQuerySpec`
   - "Aplicar filtros": Llama `onApply(workingQuerySpec)` y cierra modal

**Nota:** Los filtros se pueden ver y eliminar pero no editar directamente. Para modificar un filtro, el usuario debe eliminarlo y crear uno nuevo.

### 7.7 Componente: ExposuresList

Renderiza las exposiciones de un fondo en la tabla.

**Props:**
```
exposures: Array<{ type: string, subtype: string, weight: number }>
maxVisible: number  // ej: 3
```

**Comportamiento:**
- Muestra las primeras N exposiciones más relevantes
- Si hay más, muestra "+X más" con tooltip o expandible
- Formato: "USA 45%, Tech 60%, EUR 30%"
- Peso formateado como porcentaje

---

## 8. Flujos de Usuario

### 8.1 Flujo: Búsqueda en Lenguaje Natural

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│ Usuario  │     │ Frontend │     │ Backend  │     │  Agente  │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │
     │ Escribe query  │                │                │
     │ y presiona     │                │                │
     │ Enter          │                │                │
     │───────────────>│                │                │
     │                │                │                │
     │                │ POST /search/nl│                │
     │                │ { query: "..." │                │
     │                │───────────────>│                │
     │                │                │                │
     │                │                │ Ejecuta ciclo  │
     │                │                │ ReAct          │
     │                │                │───────────────>│
     │                │                │                │
     │                │                │   Genera       │
     │                │                │   QuerySpec    │
     │                │                │<───────────────│
     │                │                │                │
     │                │  Response:     │                │
     │                │  - data        │                │
     │                │  - querySpec   │                │
     │                │  - aiMessage   │                │
     │                │  - followUps   │                │
     │                │<───────────────│                │
     │                │                │                │
     │ Actualiza UI:  │                │                │
     │ - Guarda       │                │                │
     │   querySpec    │                │                │
     │ - Renderiza    │                │                │
     │   tabla        │                │                │
     │ - Muestra      │                │                │
     │   filtros      │                │                │
     │<───────────────│                │                │
     │                │                │                │
```

### 8.2 Flujo: Eliminar un Filtro

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│ Usuario  │     │ Frontend │     │ Backend  │
└────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │
     │ Clic en X      │                │
     │ del chip       │                │
     │───────────────>│                │
     │                │                │
     │                │ Modifica       │
     │                │ querySpec      │
     │                │ localmente     │
     │                │ (quita filtro) │
     │                │                │
     │                │ POST /search/  │
     │                │ structured     │
     │                │ { querySpec }  │
     │                │───────────────>│
     │                │                │
     │                │                │ Query Builder
     │                │                │ compila y
     │                │                │ ejecuta
     │                │                │
     │                │  Response      │
     │                │<───────────────│
     │                │                │
     │ Actualiza UI   │                │
     │<───────────────│                │
```

### 8.3 Flujo: Añadir Filtro desde Modal Avanzado

```
┌──────────┐     ┌──────────────────┐     ┌──────────┐
│ Usuario  │     │     Frontend     │     │ Backend  │
└────┬─────┘     └────────┬─────────┘     └────┬─────┘
     │                    │                    │
     │ Clic "Avanzados"   │                    │
     │───────────────────>│                    │
     │                    │                    │
     │    Abre modal      │                    │
     │    (copia querySpec│                    │
     │    a workingSpec)  │                    │
     │<───────────────────│                    │
     │                    │                    │
     │ Selecciona         │                    │
     │ "Exposición >      │                    │
     │  Países"           │                    │
     │───────────────────>│                    │
     │                    │                    │
     │                    │ GET /filters/      │
     │                    │ exposure-options   │
     │                    │ ?type=countries    │
     │                    │───────────────────>│
     │                    │                    │
     │                    │ [USA, EUR, ...]    │
     │                    │<───────────────────│
     │                    │                    │
     │ Muestra opciones   │                    │
     │<───────────────────│                    │
     │                    │                    │
     │ Selecciona USA,    │                    │
     │ operador > 20%     │                    │
     │───────────────────>│                    │
     │                    │                    │
     │ Filtro añadido     │                    │
     │ a workingSpec      │                    │
     │<───────────────────│                    │
     │                    │                    │
     │ Clic "Aplicar"     │                    │
     │───────────────────>│                    │
     │                    │                    │
     │                    │ querySpec =        │
     │                    │ workingSpec        │
     │                    │                    │
     │                    │ POST /search/      │
     │                    │ structured         │
     │                    │ { querySpec }      │
     │                    │───────────────────>│
     │                    │                    │
     │                    │  Response          │
     │                    │<───────────────────│
     │                    │                    │
     │ Cierra modal,      │                    │
     │ actualiza tabla    │                    │
     │<───────────────────│                    │
```

### 8.4 Flujo: Ordenar por Columna

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│ Usuario  │     │ Frontend │     │ Backend  │
└────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │
     │ Clic en header │                │
     │ "Rent. YTD"    │                │
     │───────────────>│                │
     │                │                │
     │                │ Modifica       │
     │                │ querySpec.sort │
     │                │ querySpec.page │
     │                │ = 1            │
     │                │                │
     │                │ POST /search/  │
     │                │ structured     │
     │                │ { querySpec }  │
     │                │───────────────>│
     │                │                │
     │                │  Response      │
     │                │<───────────────│
     │                │                │
     │ Tabla ordenada │                │
     │<───────────────│                │
```

### 8.5 Flujo: Click en Sugerencia de Follow-up

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│ Usuario  │     │ Frontend │     │ Backend  │     │  Agente  │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │
     │ Clic en        │                │                │
     │ "¿Ver fondos   │                │                │
     │  con TER<1%?"  │                │                │
     │───────────────>│                │                │
     │                │                │                │
     │                │ POST /search/nl│                │
     │                │ { query: "Ver  │                │
     │                │   fondos con   │                │
     │                │   TER < 1%" }  │                │
     │                │───────────────>│                │
     │                │                │                │
     │                │                │ Ciclo ReAct    │
     │                │                │───────────────>│
     │                │                │                │
     │ ... (igual que búsqueda NL)     │                │
```

---

## 9. Consideraciones de Implementación

### 9.1 Rendimiento

#### Base de Datos
- Crear índices en columnas frecuentemente filtradas (`fund_type`, `ter`, `ytd_return`)
- Índice compuesto en `exposures (instrument_id, exposure_type, exposure_subtype)`
- Considerar índice GIN para búsquedas fuzzy en `exposure_subtype`
- Para tablas grandes (>100k fondos), considerar particionamiento

#### Backend
- Cachear el schema de la BD (solo cambia con deploys)
- Cachear las opciones de exposición (refrescar cada hora)
- Limitar `maxIterations` del agente (recomendado: 5)
- Timeout en llamadas al LLM (recomendado: 30s total)

#### Frontend
- Debounce en la barra de búsqueda (500ms)
- Virtualización de tabla si hay muchas columnas
- Lazy loading de opciones en el modal de filtros

### 9.2 Seguridad

#### SQL Injection
- NUNCA concatenar valores directamente en SQL
- Usar siempre parámetros preparados
- El Query Builder debe escapar todos los valores

```
# MAL
query = f"SELECT * FROM funds WHERE name = '{user_input}'"

# BIEN
query = "SELECT * FROM funds WHERE name = $1"
params = [user_input]
```

#### Validación de Filtros
- Validar que las columnas existen en el schema
- Validar que los operadores son válidos para el tipo de columna
- Validar que los valores de exposureType son de la lista permitida
- Limitar profundidad de anidamiento de grupos (recomendado: 5 niveles)

### 9.3 Testing

#### Backend
- Unit tests para Query Builder con diferentes combinaciones de filtros
- Unit tests para cada herramienta del agente
- Integration tests para los endpoints
- Tests específicos para filtros de exposición (son los más complejos)

#### Frontend
- Tests de componentes (FilterChips, DataTable, Modal)
- Tests de integración para los flujos principales
- Tests E2E para el flujo completo de búsqueda

### 9.4 Monitorización

#### Métricas Recomendadas
- Latencia de búsquedas NL vs estructuradas
- Número de iteraciones del agente por búsqueda
- Tasa de "0 resultados"
- Filtros más utilizados
- Queries NL más frecuentes

#### Logging
- Loggear todas las queries NL y el QuerySpec generado
- Loggear el SQL ejecutado (para debug)
- Loggear errores del agente con contexto completo

### 9.5 Evolución Futura

Posibles mejoras para versiones futuras:

1. **Historial de búsquedas:** Guardar búsquedas frecuentes del usuario
2. **Filtros guardados:** Permitir guardar QuerySpecs como "vistas"
3. **Autocompletado en NL:** Sugerir mientras el usuario escribe
4. **Comparación de fondos:** Seleccionar fondos y compararlos lado a lado
5. **Exportación:** Exportar resultados a Excel/CSV
6. **Alertas:** Notificar cuando un fondo cumpla ciertos criterios

---

## Apéndice A: Glosario

| Término | Definición |
|---------|------------|
| NL2SQL | Natural Language to SQL - Traducir lenguaje natural a queries SQL |
| ReAct | Reasoning + Acting - Patrón de agentes que razonan y actúan iterativamente |
| LangGraph | Framework de LangChain para construir agentes con grafos de estado |
| Query Builder | Componente que compila QuerySpec a SQL |
| QuerySpec | Estructura de datos que representa una consulta completa (filtros + columnas + orden + paginación) |
| FilterGroup | Grupo de filtros unidos por AND u OR |
| FilterCondition | Un único criterio de filtrado |
| Exposure | Exposición de un fondo a un país, sector, divisa, etc. |
| TER | Total Expense Ratio - Ratio de gastos totales de un fondo |
| AUM | Assets Under Management - Activos bajo gestión |
| ISIN | International Securities Identification Number |

---

## Apéndice B: Checklist de Implementación

### Backend
- [ ] Configurar base de datos con tablas funds y exposures
- [ ] Implementar endpoint GET /api/schema
- [ ] Implementar endpoint GET /api/filters/categories
- [ ] Implementar endpoint GET /api/filters/exposure-options
- [ ] Implementar Query Builder (Compilador) con soporte para:
  - [ ] Validación automática de QuerySpec
  - [ ] Filtros de columna (todos los operadores)
  - [ ] Filtros de exposición (6 niveles)
  - [ ] Operador fuzzy (ILIKE)
  - [ ] Grupos AND/OR anidados
  - [ ] Paginación
  - [ ] Ordenación
- [ ] Implementar endpoint POST /api/search/structured
- [ ] Configurar LangGraph con estado del agente
- [ ] Implementar tools del agente:
  - [ ] get_schema (incluye valores categóricos y tipos de exposición)
  - [ ] execute_query (recibe QuerySpec, devuelve resultados)
  - [ ] generate_response (genera mensaje y followUps)
- [ ] Implementar endpoint POST /api/search/nl
- [ ] Añadir tests
- [ ] Añadir logging y métricas

### Frontend
- [ ] Configurar estado global con QuerySpec como fuente de verdad
- [ ] Implementar componente SearchBar
- [ ] Implementar componente AIMessageBox
- [ ] Implementar componente FilterChips
- [ ] Implementar componente DataTable con:
  - [ ] Columnas dinámicas desde querySpec.columns
  - [ ] Ordenación
  - [ ] Formateo por tipo
  - [ ] Renderizado de exposiciones
- [ ] Implementar componente Pagination
- [ ] Implementar componente FollowUpSuggestions
- [ ] Implementar componente AdvancedFiltersModal con:
  - [ ] Columna de categorías
  - [ ] Columna de filtros disponibles
  - [ ] Columna de filtros aplicados (estructura de querySpec.filters)
  - [ ] Carga dinámica de opciones de exposición
- [ ] Implementar lógica de decisión de endpoints
- [ ] Añadir tests
- [ ] Añadir estados de loading y error

---

*Fin del documento*