# Referencia de Filtros - GPTAdvisor AI Search

**Fecha:** Diciembre 2024
**Uso:** Construcción del modal de filtros avanzados en el frontend

---

## 1. Operadores Disponibles

| Operador | Label UI | Requiere Valor | Tipo de Valor | SQL Generado |
|----------|----------|:--------------:|---------------|--------------|
| `equals` | Igual a | Si | single | `= value` |
| `not_equals` | Distinto de | Si | single | `!= value` |
| `contains` | Contiene | Si | string | `ILIKE '%value%'` |
| `not_contains` | No contiene | Si | string | `NOT ILIKE '%value%'` |
| `gt` | Mayor que | Si | number | `> value` |
| `gte` | Mayor o igual | Si | number | `>= value` |
| `lt` | Menor que | Si | number | `< value` |
| `lte` | Menor o igual | Si | number | `<= value` |
| `between` | Entre | Si | [min, max] | `BETWEEN min AND max` |
| `in` | Es uno de | Si | array | `IN (v1, v2, ...)` |
| `not_in` | No es uno de | Si | array | `NOT IN (v1, v2, ...)` |
| `is_empty` | Es nulo | No | - | `IS NULL` |
| `is_not_empty` | No es nulo | No | - | `IS NOT NULL` |
| `fuzzy` | Busqueda aproximada | Si | string | `% value` (pg_trgm) |
| `exists` | Existe | No | - | `EXISTS (subquery)` |

---

## 2. Operadores por Tipo de Dato

| Tipo | Operadores Disponibles |
|------|------------------------|
| **text** | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| **text** (fuzzy) | equals, not_equals, contains, not_contains, **fuzzy**, in, not_in, is_empty, is_not_empty |
| **number** | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| **percent** | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| **category** | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| **date** | gt, gte, lt, lte, between, is_empty, is_not_empty |
| **boolean** | equals, not_equals, is_empty, is_not_empty |
| **exposure** | exists, gt, gte, lt, lte |
| **exposure** (top10) | fuzzy |

**Nota:** `is_empty` e `is_not_empty` son validos para **todos** los tipos de datos.

---

## 3. Columnas Filtrables

### 3.1 Identificacion (TEXT)

| Columna | Label | Tipo | Fuzzy | Operadores |
|---------|-------|------|:-----:|------------|
| `name` | Nombre | text | Si | equals, not_equals, contains, not_contains, fuzzy, in, not_in, is_empty, is_not_empty |
| `isin` | ISIN | text | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `ticker` | Ticker | text | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `market` | Mercado | text | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

### 3.2 Comisiones (PERCENT)

Formato: decimal (0.02 = 2%)

| Columna | Label | Operadores |
|---------|-------|------------|
| `total_expense_ratio` | TER | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `management_fee` | Comision gestion | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `subscription_fee` | Comision suscripcion | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `redemption_fee` | Comision reembolso | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `custody_fee` | Comision custodia | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_fee` | Comision exito | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `distribution_fee` | Comision distribucion | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rebate` | Retrocesion | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `maximum_redemption_fee` | Comision reembolso max | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `maximum_subscription_fee` | Comision suscripcion max | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `maximum_prospectus_fee` | Comision folleto max | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |

### 3.3 Rentabilidades (PERCENT)

Formato: decimal (0.12 = 12%)

| Columna | Label | Operadores |
|---------|-------|------------|
| `ytd_rate_of_return` | Rent. YTD | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `mtd_rate_of_return` | Rent. MTD | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rate_3m` | Rent. 3 meses | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rate_6m` | Rent. 6 meses | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rate_1y` | Rent. 1 año | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rate_3ya` | Rent. 3 años (anual.) | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `rate_5ya` | Rent. 5 años (anual.) | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2019` | Rent. 2019 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2020` | Rent. 2020 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2021` | Rent. 2021 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2022` | Rent. 2022 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2023` | Rent. 2023 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2024` | Rent. 2024 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `performance_2025` | Rent. 2025 | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |

### 3.4 Riesgo - Volatilidad (PERCENT)

| Columna | Label | Operadores |
|---------|-------|------------|
| `standard_deviation_1y` | Volatilidad 1 año | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `standard_deviation_3y` | Volatilidad 3 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `standard_deviation_5y` | Volatilidad 5 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `drawdown_1y` | Drawdown 1 año | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `drawdown_3y` | Drawdown 3 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `drawdown_5y` | Drawdown 5 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `tracking_error_1y` | Tracking Error 1 año | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `tracking_error_3y` | Tracking Error 3 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |
| `tracking_error_5y` | Tracking Error 5 años | equals, not_equals, gt, gte, lt, lte, between, is_empty, is_not_empty |

### 3.5 Riesgo - Ratios (NUMBER)

| Columna | Label | Operadores |
|---------|-------|------------|
| `sharpe_ratio_1y` | Sharpe 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `sharpe_ratio_3y` | Sharpe 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `sharpe_ratio_5y` | Sharpe 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `alpha_1y` | Alpha 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `alpha_3y` | Alpha 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `alpha_5y` | Alpha 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `beta_1y` | Beta 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `beta_3y` | Beta 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `beta_5y` | Beta 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `r_squared_1y` | R2 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `r_squared_3y` | R2 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `r_squared_5y` | R2 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `information_ratio_1y` | Info Ratio 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `information_ratio_3y` | Info Ratio 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `information_ratio_5y` | Info Ratio 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `correlation_1y` | Correlacion 1 año | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `correlation_3y` | Correlacion 3 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `correlation_5y` | Correlacion 5 años | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |

### 3.6 Clasificacion (CATEGORY)

| Columna | Label | Operadores |
|---------|-------|------------|
| `asset_type` | Tipo de activo | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `product_type` | Tipo de producto | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `class_type` | Clase | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `management_type` | Tipo gestion | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `style` | Estilo | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `market_capitalisation` | Capitalizacion | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `geography` | Geografia | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `currency` | Divisa | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `sector_or_theme` | Sector/Tematica | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `nav_frequency` | Frecuencia NAV | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

### 3.7 Renta Fija (CATEGORY)

| Columna | Label | Operadores |
|---------|-------|------------|
| `fixed_income_term` | Plazo RF | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `fixed_income_type` | Tipo RF | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `fixed_income_credit_quality` | Calidad crediticia | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

### 3.8 Indicadores (BOOLEAN)

Valores: `true` (S) / `false` (N)

| Columna | Label | Operadores |
|---------|-------|------------|
| `institutional_fund_indicator` | Es institucional | equals, not_equals, is_empty, is_not_empty |
| `guarantee_indicator` | Tiene garantia | equals, not_equals, is_empty, is_not_empty |
| `ethic_fund_indicator` | Es etico/ESG | equals, not_equals, is_empty, is_not_empty |
| `nav_hedge_indicator` | NAV cubierto | equals, not_equals, is_empty, is_not_empty |
| `fund_of_funds_indicator` | Es fondo de fondos | equals, not_equals, is_empty, is_not_empty |
| `complexity_indicator` | Es complejo | equals, not_equals, is_empty, is_not_empty |
| `transferable` | Es traspasable | equals, not_equals, is_empty, is_not_empty |

### 3.9 Minimos de Inversion (NUMBER)

| Columna | Label | Operadores |
|---------|-------|------------|
| `minimum_first_investment_amount` | Inversion minima inicial | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `minimum_number_of_first_investment_shares` | Participaciones min. inicial | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `minimum_successive_investments_amount` | Inversion minima sucesiva | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `minimum_number_of_successive_investments_shares` | Partic. min. sucesiva | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `minimum_number_of_shares_to_hold` | Partic. min. mantener | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |

### 3.10 Minimos - Divisas (TEXT)

| Columna | Label | Operadores |
|---------|-------|------------|
| `currency_of_the_minimum_first_investment_amount` | Divisa inv. min. inicial | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `currency_of_the_minimum_successive_investments_amount` | Divisa inv. min. sucesiva | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `currency_of_the_minimum_holding_amount` | Divisa min. mantener | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `currency_of_the_minimum_redemption_amount` | Divisa min. reembolso | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `minimum_holding_amount` | Importe min. mantener | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `minimum_refund_amount` | Importe min. reembolso | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `minimum_number_of_shares_to_redeem` | Partic. min. reembolso | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

### 3.11 Operativa (NUMBER)

| Columna | Label | Operadores |
|---------|-------|------------|
| `cutoff_time` | Hora de corte | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `subscription_settlement_period` | Dias liquidacion suscripcion | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `redemption_settlement_period` | Dias liquidacion reembolso | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |
| `price` | Precio/NAV | equals, not_equals, gt, gte, lt, lte, between, in, not_in, is_empty, is_not_empty |

### 3.12 Operativa (TEXT)

| Columna | Label | Operadores |
|---------|-------|------------|
| `nav_periodicity` | Periodicidad NAV | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `nav_posting_frequency` | Frecuencia publicacion NAV | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `minimum_holding_term` | Plazo minimo mantenimiento | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

### 3.13 Precio (DATE)

| Columna | Label | Operadores |
|---------|-------|------------|
| `price_date` | Fecha precio | gt, gte, lt, lte, between, is_empty, is_not_empty |

### 3.14 Gestora y Otros (TEXT)

| Columna | Label | Fuzzy | Operadores |
|---------|-------|:-----:|------------|
| `management_company_name` | Gestora | Si | equals, not_equals, contains, not_contains, fuzzy, in, not_in, is_empty, is_not_empty |
| `focus_list` | Lista destacada | Si | equals, not_equals, contains, not_contains, fuzzy, in, not_in, is_empty, is_not_empty |
| `equity_issuer_description` | Emisor (RV) | Si | equals, not_equals, contains, not_contains, fuzzy, in, not_in, is_empty, is_not_empty |
| `benchmark` | Benchmark | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `fund_group_code` | Codigo grupo | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `proprietary_product` | Producto propio | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `price_currency` | Divisa precio | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `market_code` | Codigo mercado | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `equity_trade_currency` | Divisa negociacion | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |
| `equity_face_value_currency` | Divisa nominal | No | equals, not_equals, contains, not_contains, in, not_in, is_empty, is_not_empty |

---

## 4. Filtros de Exposicion

### 4.1 Tipos de Exposicion

| Tipo | Label | Usa Fuzzy | Endpoint Opciones |
|------|-------|:---------:|-------------------|
| `countries` | Paises | No | `/api/v1/filters/exposure-options?type=countries` |
| `equitysector` | Sector RV | No | `/api/v1/filters/exposure-options?type=equitysector` |
| `bondsector` | Sector RF | No | `/api/v1/filters/exposure-options?type=bondsector` |
| `currencies` | Divisas | No | `/api/v1/filters/exposure-options?type=currencies` |
| `assettype` | Tipo activo | No | `/api/v1/filters/exposure-options?type=assettype` |
| `top10positions` | Top 10 posiciones | Si | N/A (texto libre) |

### 4.2 Operadores para Exposiciones

**Exposiciones normales (countries, equitysector, etc.):**
- `exists` - Tiene exposicion a este subtipo
- `gt`, `gte`, `lt`, `lte` - Comparacion de peso (ej: exposicion > 20%)

**top10positions:**
- `fuzzy` - Busqueda aproximada en nombres de posiciones

### 4.3 Estructura FilterCondition para Exposiciones

```typescript
interface ExposureFilter {
  id: string;
  type: "exposure";
  exposureType: "countries" | "equitysector" | "bondsector" | "currencies" | "assettype" | "top10positions";
  exposureSubtype?: string;      // Ej: "USA", "Technology"
  exposureField?: "subtype" | "weight";  // Para comparaciones de peso
  operator: "exists" | "gt" | "gte" | "lt" | "lte" | "fuzzy";
  value?: number | string;       // Peso (0.20 = 20%) o texto para fuzzy
}
```

---

## 5. Columnas con Busqueda Fuzzy

Las siguientes columnas soportan el operador `fuzzy` para busqueda aproximada usando pg_trgm:

| Columna | Tipo Fuzzy | Operador SQL |
|---------|------------|--------------|
| `name` | similarity | `%` |
| `management_company_name` | word_similarity | `%>` |
| `focus_list` | word_similarity | `%>` |
| `equity_issuer_description` | word_similarity | `%>` |

---

## 6. Configuracion JSON para Frontend

```typescript
const FILTER_CONFIG = {
  // Definicion de operadores
  operators: {
    equals: { label: "Igual a", requiresValue: true, valueType: "single" },
    not_equals: { label: "Distinto de", requiresValue: true, valueType: "single" },
    contains: { label: "Contiene", requiresValue: true, valueType: "string" },
    not_contains: { label: "No contiene", requiresValue: true, valueType: "string" },
    gt: { label: "Mayor que", requiresValue: true, valueType: "number" },
    gte: { label: "Mayor o igual", requiresValue: true, valueType: "number" },
    lt: { label: "Menor que", requiresValue: true, valueType: "number" },
    lte: { label: "Menor o igual", requiresValue: true, valueType: "number" },
    between: { label: "Entre", requiresValue: true, valueType: "range" },
    in: { label: "Es uno de", requiresValue: true, valueType: "array" },
    not_in: { label: "No es uno de", requiresValue: true, valueType: "array" },
    is_empty: { label: "Es nulo", requiresValue: false },
    is_not_empty: { label: "No es nulo", requiresValue: false },
    fuzzy: { label: "Busqueda aproximada", requiresValue: true, valueType: "string" },
    exists: { label: "Existe", requiresValue: false },
  },

  // Operadores permitidos por tipo de dato
  operatorsByType: {
    text: ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"],
    text_fuzzy: ["equals", "not_equals", "contains", "not_contains", "fuzzy", "in", "not_in", "is_empty", "is_not_empty"],
    number: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "in", "not_in", "is_empty", "is_not_empty"],
    percent: ["equals", "not_equals", "gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
    category: ["equals", "not_equals", "contains", "not_contains", "in", "not_in", "is_empty", "is_not_empty"],
    date: ["gt", "gte", "lt", "lte", "between", "is_empty", "is_not_empty"],
    boolean: ["equals", "not_equals", "is_empty", "is_not_empty"],
    exposure: ["exists", "gt", "gte", "lt", "lte"],
    exposure_fuzzy: ["fuzzy"],
  },

  // Columnas que soportan fuzzy search
  fuzzyColumns: ["name", "management_company_name", "focus_list", "equity_issuer_description"],

  // Tipos de exposicion
  exposureTypes: [
    { type: "countries", label: "Paises", loadOptionsFrom: "/api/v1/filters/exposure-options?type=countries" },
    { type: "equitysector", label: "Sector RV", loadOptionsFrom: "/api/v1/filters/exposure-options?type=equitysector" },
    { type: "bondsector", label: "Sector RF", loadOptionsFrom: "/api/v1/filters/exposure-options?type=bondsector" },
    { type: "currencies", label: "Divisas", loadOptionsFrom: "/api/v1/filters/exposure-options?type=currencies" },
    { type: "assettype", label: "Tipo activo", loadOptionsFrom: "/api/v1/filters/exposure-options?type=assettype" },
    { type: "top10positions", label: "Top 10 posiciones", useFuzzy: true },
  ],
};
```

---

## 7. Ejemplos de QuerySpec

### 7.1 Filtro simple por columna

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
        }
      ]
    },
    "columns": ["name", "isin", "asset_type"],
    "sort": [{"column": "name", "direction": "ASC"}],
    "page": 1,
    "pageSize": 25
  }
}
```

### 7.2 Filtro is_not_empty (no nulo)

```json
{
  "id": "f2",
  "type": "column",
  "column": "ytd_rate_of_return",
  "operator": "is_not_empty",
  "value": null
}
```

### 7.3 Filtro between (rango)

```json
{
  "id": "f3",
  "type": "column",
  "column": "total_expense_ratio",
  "operator": "between",
  "value": [0, 0.015]
}
```

### 7.4 Filtro in (multiples valores)

```json
{
  "id": "f4",
  "type": "column",
  "column": "asset_type",
  "operator": "in",
  "value": ["Equity", "Mixed"]
}
```

### 7.5 Filtro fuzzy (busqueda aproximada)

```json
{
  "id": "f5",
  "type": "column",
  "column": "name",
  "operator": "fuzzy",
  "value": "tecnologia"
}
```

### 7.6 Filtro de exposicion (exists)

```json
{
  "id": "f6",
  "type": "exposure",
  "exposureType": "equitysector",
  "exposureSubtype": "Technology",
  "operator": "exists",
  "value": null
}
```

### 7.7 Filtro de exposicion (peso > X%)

```json
{
  "id": "f7",
  "type": "exposure",
  "exposureType": "countries",
  "exposureSubtype": "USA",
  "exposureField": "weight",
  "operator": "gte",
  "value": 0.3
}
```

### 7.8 Filtro top10positions (fuzzy)

```json
{
  "id": "f8",
  "type": "exposure",
  "exposureType": "top10positions",
  "operator": "fuzzy",
  "value": "Apple"
}
```

### 7.9 QuerySpec completo con multiples filtros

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
          "column": "ytd_rate_of_return",
          "operator": "is_not_empty",
          "value": null
        },
        {
          "id": "f3",
          "type": "column",
          "column": "total_expense_ratio",
          "operator": "lt",
          "value": 0.015
        },
        {
          "id": "f4",
          "type": "exposure",
          "exposureType": "equitysector",
          "exposureSubtype": "Technology",
          "operator": "exists",
          "value": null
        },
        {
          "id": "g1",
          "logicalOperator": "OR",
          "children": [
            {
              "id": "f5",
              "type": "column",
              "column": "geography",
              "operator": "equals",
              "value": "USA"
            },
            {
              "id": "f6",
              "type": "column",
              "column": "geography",
              "operator": "equals",
              "value": "Global"
            }
          ]
        }
      ]
    },
    "columns": ["name", "isin", "asset_type", "ytd_rate_of_return", "total_expense_ratio", "geography"],
    "sort": [{"column": "ytd_rate_of_return", "direction": "DESC"}],
    "page": 1,
    "pageSize": 25
  }
}
```

---

## 8. Resumen de Tipos de Datos

| Tipo | Descripcion | Cantidad Columnas |
|------|-------------|:-----------------:|
| TEXT | Texto libre | 25 |
| NUMBER | Numerico | 26 |
| PERCENT | Porcentaje (decimal) | 32 |
| CATEGORY | Categorico (opciones fijas) | 13 |
| DATE | Fecha | 1 |
| BOOLEAN | Booleano (S/N) | 7 |
| **TOTAL** | | **104** |

---

*Documento de referencia para filtros - GPTAdvisor AI Search*
