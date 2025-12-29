# API Contracts: GPTAdvisor AI Search

**Fecha:** Diciembre 2024
**Base URL:** `/api/v1`
**Spec:** [init.md](./init.md) | [plan.md](./plan.md) | [data-model.md](./data-model.md)

---

## 1. Overview

| Endpoint | Método | Descripción | Usa IA | Rate Limit |
|----------|--------|-------------|--------|------------|
| `POST /api/v1/search/nl` | POST | Búsqueda en lenguaje natural | Sí | Sí |
| `POST /api/v1/search/structured` | POST | Búsqueda con QuerySpec | No | No |
| `GET /api/v1/filters/categories` | GET | Categorías de filtros para UI | No | No |
| `GET /api/v1/filters/exposure-options` | GET | Opciones de exposición | No | No |
| `GET /api/v1/schema` | GET | Schema para el agente | No | No |

### Endpoints adicionales (no versionados)

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `GET /` | GET | API info |
| `GET /health` | GET | Health check |
| `GET /api/v1/docs` | GET | Swagger UI |
| `GET /api/v1/redoc` | GET | ReDoc |

---

## 2. Modelos Compartidos

### 2.1 QuerySpec

Estructura central que representa una consulta completa.

```typescript
interface QuerySpec {
  base: "instruments";                    // Siempre "instruments"
  filters: FilterGroup;                   // Estructura de filtros
  columns: string[];                      // Columnas a devolver
  sort: SortCriteria[];                   // Ordenación
  page: number;                           // Página (1-indexed)
  pageSize: number;                       // Items por página (default: 25)
}

interface SortCriteria {
  column: string;
  direction: "ASC" | "DESC";
}
```

### 2.2 FilterGroup

Grupo de filtros con operador lógico (AND/OR). Soporta anidamiento.

```typescript
interface FilterGroup {
  id: string;                             // UUID único
  logicalOperator: "AND" | "OR";
  children: (FilterCondition | FilterGroup)[];
}
```

### 2.3 FilterCondition

Condición de filtro individual.

```typescript
interface FilterCondition {
  id: string;                             // UUID único
  type: "column" | "exposure";

  // Para type = "column"
  column?: string;                        // Nombre de columna

  // Para type = "exposure"
  exposureType?: ExposureType;            // Tipo de exposición
  exposureSubtype?: string;               // Valor específico
  exposureField?: "subtype" | "weight";   // Campo a filtrar

  // Común
  operator: Operator;
  value: any;                             // Valor(es) a comparar
  displayLabel?: string;                  // Texto para UI
}

type ExposureType =
  | "assettype"
  | "bondsector"
  | "countries"
  | "currencies"
  | "equitysector"
  | "top10positions";

type Operator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "in"
  | "not_in"
  | "is_empty"
  | "is_not_empty"
  | "exists"
  | "fuzzy";
```

#### Operadores por Tipo de Dato

| Operador | SQL Generado | text | number | percent | category | date | boolean | exposure |
|----------|--------------|:----:|:------:|:-------:|:--------:|:----:|:-------:|:--------:|
| `equals` | `= value` | ✓ | ✓ | ✓ | ✓ | | ✓ | |
| `not_equals` | `!= value` | ✓ | ✓ | ✓ | ✓ | | ✓ | |
| `contains` | `ILIKE '%value%'` | ✓ | | | ✓ | | | |
| `not_contains` | `NOT ILIKE '%value%'` | ✓ | | | ✓ | | | |
| `gt` | `> value` | | ✓ | ✓ | | ✓ | | |
| `gte` | `>= value` | | ✓ | ✓ | | ✓ | | |
| `lt` | `< value` | | ✓ | ✓ | | ✓ | | |
| `lte` | `<= value` | | ✓ | ✓ | | ✓ | | |
| `between` | `BETWEEN min AND max` | | ✓ | ✓ | | ✓ | | |
| `in` | `IN (v1, v2, ...)` | ✓ | ✓ | | ✓ | | | |
| `not_in` | `NOT IN (v1, v2, ...)` | ✓ | ✓ | | ✓ | | | |
| `is_empty` | `IS NULL` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `is_not_empty` | `IS NOT NULL` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `exists` | `EXISTS (subquery)` | | | | | | | ✓ |
| `fuzzy` | `% value` (pg_trgm) | ✓ | | | | | | |

**Notas:**
- `is_empty` / `is_not_empty`: Válidos para **todos los tipos**. No requieren `value`.
- `fuzzy`: Solo para columnas configuradas con búsqueda fuzzy (`name`, `management_company_name`, `focus_list`, `equity_issuer_description`).
- `exists`: Solo para filtros de tipo `exposure`.

### 2.4 Pagination

```typescript
interface Pagination {
  page: number;                           // Página actual (1-indexed)
  pageSize: number;                       // Items por página
  totalCount: number;                     // Total de resultados
  totalPages: number;                     // Total de páginas
}
```

### 2.5 ErrorResponse

```typescript
interface ErrorResponse {
  error: {
    code: string;                         // Código de error
    message: string;                      // Mensaje legible
    details?: Record<string, any>;        // Detalles adicionales
  };
}
```

---

## 3. Endpoints

### 3.1 POST /api/v1/search/nl

Búsqueda en lenguaje natural. Usa el agente LangGraph para interpretar la consulta.

**Rate Limit:** Sí (TBD: X requests/minuto por IP)

#### Request

```typescript
interface SearchNLRequest {
  query: string;                          // Consulta en lenguaje natural
  page?: number;                          // Página (default: 1)
  pageSize?: number;                      // Items por página (default: 25, max: 100)
}
```

**Ejemplo:**
```json
{
  "query": "fondos de renta variable con exposición a tecnología y rentabilidad positiva",
  "page": 1,
  "pageSize": 25
}
```

#### Response (200 OK)

```typescript
interface SearchNLResponse {
  data: InstrumentRow[];                  // Resultados
  querySpec: QuerySpec;                   // QuerySpec generado
  pagination: Pagination;
  aiMessage: string;                      // Mensaje explicativo
  followUps: string[];                    // Sugerencias de follow-up
}

interface InstrumentRow {
  id: number;
  name: string;
  isin: string;
  [key: string]: any;                     // Columnas dinámicas según querySpec.columns
  exposures?: ExposureSummary[];          // Si se solicitan exposiciones
}

interface ExposureSummary {
  type: ExposureType;
  subtype: string;
  weight: number;                         // 0-1 (0.45 = 45%)
}
```

**Ejemplo:**
```json
{
  "data": [
    {
      "id": 12345,
      "name": "Fidelity Global Technology Fund",
      "isin": "LU0099574567",
      "asset_type": "Equity",
      "ytd_rate_of_return": 0.124,
      "total_expense_ratio": 0.0189,
      "exposures": [
        { "type": "countries", "subtype": "USA", "weight": 0.65 },
        { "type": "equitysector", "subtype": "Technology", "weight": 0.85 }
      ]
    }
  ],
  "querySpec": {
    "base": "instruments",
    "filters": {
      "id": "root",
      "logicalOperator": "AND",
      "children": [
        {
          "id": "f1",
          "type": "column",
          "column": "asset_type",
          "operator": "equals",
          "value": "Equity",
          "displayLabel": "Tipo: Renta Variable"
        },
        {
          "id": "f2",
          "type": "exposure",
          "exposureType": "equitysector",
          "exposureSubtype": "Technology",
          "operator": "exists",
          "displayLabel": "Exposición: Tecnología"
        },
        {
          "id": "f3",
          "type": "column",
          "column": "ytd_rate_of_return",
          "operator": "gt",
          "value": 0,
          "displayLabel": "Rent. YTD > 0%"
        }
      ]
    },
    "columns": ["name", "isin", "asset_type", "ytd_rate_of_return", "total_expense_ratio"],
    "sort": [{ "column": "ytd_rate_of_return", "direction": "DESC" }],
    "page": 1,
    "pageSize": 25
  },
  "pagination": {
    "page": 1,
    "pageSize": 25,
    "totalCount": 147,
    "totalPages": 6
  },
  "aiMessage": "He encontrado 147 fondos de renta variable con exposición al sector tecnología y rentabilidad positiva en lo que va de año. Los resultados están ordenados por rentabilidad YTD.",
  "followUps": [
    "¿Quieres ver solo los fondos con TER menor al 1%?",
    "¿Te interesa filtrar por fondos de la lista Favoritos Andbank?",
    "¿Prefieres ver solo fondos con exposición a USA superior al 50%?"
  ]
}
```

#### Errors

| Code | HTTP | Descripción |
|------|------|-------------|
| `INVALID_QUERY` | 400 | Query vacía o inválida |
| `AGENT_TIMEOUT` | 504 | El agente tardó más de 30s |
| `AGENT_ERROR` | 500 | Error interno del agente |
| `RATE_LIMITED` | 429 | Demasiadas peticiones |

---

### 3.2 POST /api/v1/search/structured

Búsqueda con QuerySpec estructurado. NO usa IA, ejecuta directamente el Query Builder.

#### Request

```typescript
interface SearchStructuredRequest {
  querySpec: QuerySpec;
}
```

**Ejemplo:**
```json
{
  "querySpec": {
    "base": "instruments",
    "filters": {
      "id": "root",
      "logicalOperator": "AND",
      "children": [
        {
          "id": "f1",
          "type": "column",
          "column": "asset_type",
          "operator": "equals",
          "value": "Equity"
        },
        {
          "id": "f2",
          "type": "column",
          "column": "total_expense_ratio",
          "operator": "lt",
          "value": 0.01
        }
      ]
    },
    "columns": ["name", "isin", "asset_type", "total_expense_ratio", "ytd_rate_of_return"],
    "sort": [{ "column": "ytd_rate_of_return", "direction": "DESC" }],
    "page": 1,
    "pageSize": 25
  }
}
```

#### Response (200 OK)

```typescript
interface SearchStructuredResponse {
  data: InstrumentRow[];
  querySpec: QuerySpec;                   // Echo del querySpec enviado
  pagination: Pagination;
  // NO incluye aiMessage ni followUps
}
```

#### Errors

| Code | HTTP | Descripción |
|------|------|-------------|
| `INVALID_QUERY_SPEC` | 400 | QuerySpec mal formado |
| `INVALID_COLUMN` | 422 | Columna no existe |
| `INVALID_OPERATOR` | 422 | Operador no válido para el tipo |
| `INVALID_EXPOSURE_TYPE` | 422 | Tipo de exposición inválido |
| `DATABASE_ERROR` | 500 | Error de BD |

---

### 3.3 GET /api/v1/filters/categories

Estructura de categorías de filtros para el modal de filtros avanzados.

#### Response (200 OK)

```typescript
interface FilterCategoriesResponse {
  categories: FilterCategory[];
}

interface FilterCategory {
  id: string;
  label: string;
  icon?: string;                          // Nombre icono Lucide
  children?: FilterCategory[];            // Subcategorías
  filters?: FilterDefinition[];           // Filtros de esta categoría
}

interface FilterDefinition {
  id: string;
  label: string;
  column?: string;                        // Para filtros de columna
  exposureType?: ExposureType;            // Para filtros de exposición
  dataType: "text" | "number" | "percent" | "category" | "date" | "exposure";
  operators: Operator[];                  // Operadores disponibles
  options?: FilterOption[];               // Para categóricos (precargados)
  loadOptionsFrom?: string;               // Endpoint para cargar opciones dinámicamente
}

interface FilterOption {
  value: string;
  label: string;
  count?: number;                         // Número de instrumentos con este valor
}
```

**Ejemplo:**
```json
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
          "operators": ["contains", "not_contains", "fuzzy"]
        },
        {
          "id": "isin",
          "label": "ISIN",
          "column": "isin",
          "dataType": "text",
          "operators": ["equals", "contains"]
        },
        {
          "id": "asset_type",
          "label": "Tipo de activo",
          "column": "asset_type",
          "dataType": "category",
          "operators": ["equals", "in", "not_in"],
          "options": [
            { "value": "Equity", "label": "Renta Variable" },
            { "value": "Fixed Income", "label": "Renta Fija" },
            { "value": "Mixed", "label": "Mixto" },
            { "value": "Alternative", "label": "Alternativo" },
            { "value": "Monetary", "label": "Monetario" },
            { "value": "Commodities", "label": "Materias Primas" }
          ]
        },
        {
          "id": "management_company",
          "label": "Gestora",
          "column": "management_company_name",
          "dataType": "text",
          "operators": ["contains", "fuzzy"]
        }
      ]
    },
    {
      "id": "costs",
      "label": "Costes",
      "icon": "coins",
      "filters": [
        {
          "id": "ter",
          "label": "TER",
          "column": "total_expense_ratio",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "management_fee",
          "label": "Comisión de gestión",
          "column": "management_fee",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "subscription_fee",
          "label": "Comisión de suscripción",
          "column": "subscription_fee",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        }
      ]
    },
    {
      "id": "returns",
      "label": "Rentabilidades",
      "icon": "trending-up",
      "filters": [
        {
          "id": "ytd_return",
          "label": "Rentabilidad YTD",
          "column": "ytd_rate_of_return",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "return_1y",
          "label": "Rentabilidad 1 año",
          "column": "rate_1y",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "return_3y",
          "label": "Rentabilidad 3 años",
          "column": "rate_3ya",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "return_5y",
          "label": "Rentabilidad 5 años",
          "column": "rate_5ya",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        }
      ]
    },
    {
      "id": "risk",
      "label": "Riesgo",
      "icon": "activity",
      "filters": [
        {
          "id": "volatility_1y",
          "label": "Volatilidad 1 año",
          "column": "standard_deviation_1y",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "sharpe_1y",
          "label": "Sharpe Ratio 1 año",
          "column": "sharpe_ratio_1y",
          "dataType": "number",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
        },
        {
          "id": "drawdown_1y",
          "label": "Drawdown 1 año",
          "column": "drawdown_1y",
          "dataType": "percent",
          "operators": ["equals", "gt", "gte", "lt", "lte", "between"]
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
          "filters": [
            {
              "id": "exp_country",
              "label": "País",
              "exposureType": "countries",
              "dataType": "exposure",
              "operators": ["exists", "gt", "gte", "lt", "lte"],
              "loadOptionsFrom": "/api/v1/filters/exposure-options?type=countries"
            }
          ]
        },
        {
          "id": "exposure_sectors",
          "label": "Sectores",
          "filters": [
            {
              "id": "exp_equitysector",
              "label": "Sector RV",
              "exposureType": "equitysector",
              "dataType": "exposure",
              "operators": ["exists", "gt", "gte", "lt", "lte"],
              "loadOptionsFrom": "/api/v1/filters/exposure-options?type=equitysector"
            },
            {
              "id": "exp_bondsector",
              "label": "Sector RF",
              "exposureType": "bondsector",
              "dataType": "exposure",
              "operators": ["exists", "gt", "gte", "lt", "lte"],
              "loadOptionsFrom": "/api/v1/filters/exposure-options?type=bondsector"
            }
          ]
        },
        {
          "id": "exposure_currencies",
          "label": "Divisas",
          "filters": [
            {
              "id": "exp_currency",
              "label": "Divisa",
              "exposureType": "currencies",
              "dataType": "exposure",
              "operators": ["exists", "gt", "gte", "lt", "lte"],
              "loadOptionsFrom": "/api/v1/filters/exposure-options?type=currencies"
            }
          ]
        },
        {
          "id": "exposure_positions",
          "label": "Top 10 Posiciones",
          "filters": [
            {
              "id": "exp_top10",
              "label": "Posición",
              "exposureType": "top10positions",
              "dataType": "exposure",
              "operators": ["fuzzy"]
            }
          ]
        }
      ]
    },
    {
      "id": "classification",
      "label": "Clasificación",
      "icon": "tag",
      "filters": [
        {
          "id": "geography",
          "label": "Geografía",
          "column": "geography",
          "dataType": "category",
          "operators": ["equals", "in", "contains"],
          "options": [
            { "value": "Global", "label": "Global" },
            { "value": "USA", "label": "Estados Unidos" },
            { "value": "Europe", "label": "Europa" },
            { "value": "Emerging Markets", "label": "Mercados Emergentes" },
            { "value": "Japan", "label": "Japón" },
            { "value": "Spain", "label": "España" }
          ]
        },
        {
          "id": "sector_theme",
          "label": "Sector / Temática",
          "column": "sector_or_theme",
          "dataType": "category",
          "operators": ["equals", "in", "contains"],
          "options": [
            { "value": "Technology", "label": "Tecnología" },
            { "value": "Health", "label": "Salud" },
            { "value": "Finance", "label": "Finanzas" },
            { "value": "Energy", "label": "Energía" },
            { "value": "Real Estate", "label": "Inmobiliario" }
          ]
        },
        {
          "id": "style",
          "label": "Estilo",
          "column": "style",
          "dataType": "category",
          "operators": ["equals", "in"],
          "options": [
            { "value": "Growth", "label": "Crecimiento" },
            { "value": "Value", "label": "Valor" },
            { "value": "Blend", "label": "Mixto" }
          ]
        },
        {
          "id": "focus_list",
          "label": "Lista destacada",
          "column": "focus_list",
          "dataType": "text",
          "operators": ["contains", "is_not_empty"],
          "options": [
            { "value": "Favoritos Andbank", "label": "Favoritos Andbank" },
            { "value": "Retail acumulación - EUR junio 25", "label": "Retail acumulación EUR" }
          ]
        }
      ]
    },
    {
      "id": "other",
      "label": "Otros",
      "icon": "more-horizontal",
      "filters": [
        {
          "id": "product_type",
          "label": "Tipo de producto",
          "column": "product_type",
          "dataType": "category",
          "operators": ["equals", "in"],
          "options": [
            { "value": "IF", "label": "Fondo de inversión" },
            { "value": "ETF", "label": "ETF" },
            { "value": "EQ", "label": "Acción" }
          ]
        },
        {
          "id": "management_type",
          "label": "Tipo de gestión",
          "column": "management_type",
          "dataType": "category",
          "operators": ["equals"],
          "options": [
            { "value": "Active", "label": "Activa" },
            { "value": "Index/Passive", "label": "Pasiva / Indexada" }
          ]
        },
        {
          "id": "currency",
          "label": "Divisa del fondo",
          "column": "currency",
          "dataType": "category",
          "operators": ["equals", "in"],
          "options": [
            { "value": "EUR", "label": "EUR" },
            { "value": "USD", "label": "USD" },
            { "value": "GBP", "label": "GBP" }
          ]
        }
      ]
    }
  ]
}
```

---

### 3.4 GET /api/v1/filters/exposure-options

Opciones disponibles para un tipo de exposición. Carga dinámica desde la BD.

#### Query Parameters

| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `type` | ExposureType | Sí | Tipo de exposición |

#### Response (200 OK)

```typescript
interface ExposureOptionsResponse {
  exposureType: ExposureType;
  options: ExposureOption[];
}

interface ExposureOption {
  value: string;                          // exposure_subtype
  label: string;                          // Nombre legible
  count: number;                          // Instrumentos con esta exposición
}
```

**Ejemplo: GET /api/v1/filters/exposure-options?type=countries**
```json
{
  "exposureType": "countries",
  "options": [
    { "value": "USA", "label": "Estados Unidos", "count": 12450 },
    { "value": "GBR", "label": "Reino Unido", "count": 8234 },
    { "value": "DEU", "label": "Alemania", "count": 6123 },
    { "value": "FRA", "label": "Francia", "count": 5890 },
    { "value": "JPN", "label": "Japón", "count": 4521 },
    { "value": "CHN", "label": "China", "count": 3892 },
    { "value": "ESP", "label": "España", "count": 2156 }
  ]
}
```

**Ejemplo: GET /api/v1/filters/exposure-options?type=equitysector**
```json
{
  "exposureType": "equitysector",
  "options": [
    { "value": "Technology", "label": "Tecnología", "count": 8934 },
    { "value": "Financial Services", "label": "Servicios Financieros", "count": 7823 },
    { "value": "Healthcare", "label": "Salud", "count": 6234 },
    { "value": "Consumer Cyclical", "label": "Consumo Cíclico", "count": 5123 },
    { "value": "Industrials", "label": "Industriales", "count": 4892 },
    { "value": "Communication Services", "label": "Comunicaciones", "count": 3456 },
    { "value": "Energy", "label": "Energía", "count": 2345 }
  ]
}
```

#### Errors

| Code | HTTP | Descripción |
|------|------|-------------|
| `INVALID_EXPOSURE_TYPE` | 400 | Tipo de exposición no válido |

---

### 3.5 GET /api/v1/schema

Schema completo de la BD para el agente LangGraph.

#### Response (200 OK)

```typescript
interface SchemaResponse {
  tables: TableSchema[];
  exposureTypes: ExposureTypeSchema[];
  defaultFilters: FilterCondition[];      // Filtros por defecto (class_type=1)
  businessRules: BusinessRule[];
}

interface TableSchema {
  name: string;
  description: string;
  columns: ColumnSchema[];
}

interface ColumnSchema {
  name: string;
  type: string;                           // SQL type
  description: string;
  nullable: boolean;
  searchType?: "exact" | "contains" | "fuzzy";
  possibleValues?: string[];              // Para categóricos
  format?: string;                        // Descripción del formato
}

interface ExposureTypeSchema {
  type: ExposureType;
  description: string;
  subtypes: string[] | null;              // null si es texto libre (top10positions)
  useFuzzy: boolean;
}

interface BusinessRule {
  id: string;
  description: string;
  sql?: string;
}
```

**Ejemplo (resumido):**
```json
{
  "tables": [
    {
      "name": "instruments",
      "description": "Fondos de inversión, ETFs y otros instrumentos financieros",
      "columns": [
        {
          "name": "id",
          "type": "integer",
          "description": "Identificador único",
          "nullable": false
        },
        {
          "name": "name",
          "type": "text",
          "description": "Nombre del producto",
          "nullable": false,
          "searchType": "fuzzy"
        },
        {
          "name": "isin",
          "type": "varchar(50)",
          "description": "Código ISIN",
          "nullable": true,
          "searchType": "exact"
        },
        {
          "name": "asset_type",
          "type": "varchar(100)",
          "description": "Tipo de activo",
          "nullable": true,
          "possibleValues": ["Alternative", "Commodities", "Equity", "Fixed Income", "Mixed", "Monetary"]
        },
        {
          "name": "class_type",
          "type": "varchar(50)",
          "description": "Tipo de clase: 1=Retail, 2=Private, 3=Institutional...",
          "nullable": true,
          "possibleValues": ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]
        },
        {
          "name": "total_expense_ratio",
          "type": "numeric",
          "description": "TER - ratio de gastos totales",
          "nullable": true,
          "format": "Decimal (0.02 = 2%)"
        },
        {
          "name": "ytd_rate_of_return",
          "type": "numeric",
          "description": "Rentabilidad año en curso",
          "nullable": true,
          "format": "Decimal (0.12 = 12%)"
        }
      ]
    }
  ],
  "exposureTypes": [
    {
      "type": "countries",
      "description": "Exposición geográfica por país",
      "subtypes": ["USA", "GBR", "DEU", "FRA", "ESP", "JPN", "CHN"],
      "useFuzzy": false
    },
    {
      "type": "equitysector",
      "description": "Sector de renta variable",
      "subtypes": ["Technology", "Healthcare", "Financial Services", "Energy"],
      "useFuzzy": false
    },
    {
      "type": "top10positions",
      "description": "Top 10 posiciones del fondo",
      "subtypes": null,
      "useFuzzy": true
    }
  ],
  "defaultFilters": [
    {
      "id": "default_retail",
      "type": "column",
      "column": "class_type",
      "operator": "equals",
      "value": "1",
      "displayLabel": "Solo fondos retail"
    },
    {
      "id": "default_if",
      "type": "column",
      "column": "product_type",
      "operator": "equals",
      "value": "IF",
      "displayLabel": "Solo fondos de inversión"
    }
  ],
  "businessRules": [
    {
      "id": "prioritize_favoritos",
      "description": "Priorizar fondos de la lista 'Favoritos Andbank' en los resultados",
      "sql": "ORDER BY CASE WHEN focus_list ILIKE '%Favoritos Andbank%' THEN 0 ELSE 1 END"
    },
    {
      "id": "fuzzy_name",
      "description": "Usar búsqueda fuzzy (%) para el campo name",
      "sql": "WHERE name % 'search_term'"
    }
  ]
}
```

---

## 4. Códigos de Error

### 4.1 Códigos HTTP

| HTTP | Significado |
|------|-------------|
| 200 | OK |
| 400 | Bad Request - Request malformado |
| 422 | Unprocessable Entity - Validación fallida |
| 429 | Too Many Requests - Rate limit |
| 500 | Internal Server Error |
| 504 | Gateway Timeout - Agente timeout |

### 4.2 Códigos de Error Internos

| Code | HTTP | Descripción |
|------|------|-------------|
| `INVALID_QUERY` | 400 | Query vacía o inválida |
| `INVALID_QUERY_SPEC` | 400 | QuerySpec mal formado |
| `INVALID_COLUMN` | 422 | Columna no existe en el schema |
| `INVALID_OPERATOR` | 422 | Operador no válido para el tipo de columna |
| `INVALID_OPERATOR_VALUE` | 422 | Valor no válido para el operador |
| `INVALID_EXPOSURE_TYPE` | 422 | Tipo de exposición no válido |
| `INVALID_EXPOSURE_SUBTYPE` | 422 | Subtipo de exposición no válido |
| `MAX_DEPTH_EXCEEDED` | 422 | Anidamiento de grupos excede el máximo (5) |
| `RATE_LIMITED` | 429 | Demasiadas peticiones |
| `AGENT_TIMEOUT` | 504 | El agente tardó más de 30s |
| `AGENT_ERROR` | 500 | Error interno del agente |
| `DATABASE_ERROR` | 500 | Error de base de datos |

---

## 5. Headers

### 5.1 Request Headers

| Header | Requerido | Descripción |
|--------|-----------|-------------|
| `Content-Type` | Sí (POST) | `application/json` |
| `Accept` | No | `application/json` |

### 5.2 Response Headers

| Header | Descripción |
|--------|-------------|
| `Content-Type` | `application/json` |
| `X-Request-Id` | UUID de la petición (para debug) |
| `X-RateLimit-Limit` | Límite de requests (solo /search/nl) |
| `X-RateLimit-Remaining` | Requests restantes |
| `X-RateLimit-Reset` | Timestamp reset del rate limit |

---

## 6. CORS

El backend debe configurar CORS para permitir requests del frontend.

```python
# FastAPI
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://frontend-domain.com"],  # Configurar según entorno
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

---

## 7. Validaciones del QuerySpec

### 7.1 Validaciones de Estructura

- `base` debe ser `"instruments"`
- `filters` debe ser un `FilterGroup` válido
- `columns` debe ser array no vacío de strings
- `sort` debe ser array de `SortCriteria`
- `page` >= 1
- `pageSize` entre 1 y 100

### 7.2 Validaciones de Columnas

- Columna debe existir en schema
- Operador debe ser válido para el tipo de dato
- Valor debe ser compatible con el tipo

### 7.3 Validaciones de Exposiciones

- `exposureType` debe ser valor válido
- `exposureSubtype` debe existir (excepto para top10positions con fuzzy)
- `exposureField` solo para operadores numéricos (gt, gte, lt, lte)

### 7.4 Validaciones de Anidamiento

- Profundidad máxima de grupos: 5 niveles
- Máximo de condiciones por grupo: 20

---

*Documento de contratos API - Phase 1 del plan de implementación*
