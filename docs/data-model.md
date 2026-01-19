# Data Model: GPTAdvisor AI Search

**Fecha:** Diciembre 2024
**Spec:** [init.md](./init.md) | [plan.md](./plan.md)

---

## 1. Overview

El sistema accede a dos tablas principales en PostgreSQL:

| Tabla | Descripción | Registros aprox. |
|-------|-------------|------------------|
| `instruments` | Fondos de inversión, ETFs, acciones y otros instrumentos | ~50,000 |
| `exposures` | Exposiciones de cada instrumento (países, sectores, divisas, etc.) | 1:N con instruments |

**Relación:** `exposures.instrument_id` → `instruments.id`

---

## 2. Tabla: instruments

### 2.1 Columnas de Identificación

| Columna | Tipo | Descripción | Búsqueda |
|---------|------|-------------|----------|
| `id` | integer | PK, identificador único | - |
| `market` | varchar(50) | Mercado donde cotiza | equals |
| `ticker` | varchar(100) | Símbolo bursátil | equals, contains |
| `isin` | varchar(50) | Código ISIN internacional | equals |
| `name` | text | Nombre completo del producto | **FUZZY** (`%`) |

### 2.2 Columnas de Comisiones

Todas en formato decimal (0.02 = 2%).

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `total_expense_ratio` | numeric | TER - ratio de gastos totales |
| `management_fee` | numeric | Comisión de gestión |
| `performance_fee` | numeric | Comisión de éxito |

### 2.3 Columnas de Clasificación

| Columna | Tipo | Valores Posibles | Notas |
|---------|------|------------------|-------|
| `product_type` | varchar(50) | `IF`, `EQ`, `CPC`, `DER`, `ETF`, `RVR`, `ETC`, `ETN`, `EX` | IF=Fondo, EQ=Acción, ETF=ETF |
| `asset_type` | varchar(100) | `Alternative`, `Commodities`, `Equity`, `Fixed Income`, `Mixed`, `Monetary` | Solo para IF |
| `class_type` | varchar(50) | `1`-`10` | 1=Retail, 3=Institucional, 8-9=Clean |
| `management_type` | varchar(50) | `Active`, `Index/Passive` | |
| `market_capitalisation` | varchar(50) | `Large Cap`, `Mid Cap`, `Small Cap`, `Mid Cap, Small Cap` | Solo para Equity |
| `distribution_type` | varchar(100) | Valores de categoría | Tipo de distribución (acumulación/distribución) |

### 2.4 Columnas Geográficas y Sectoriales

| Columna | Tipo | Valores Posibles |
|---------|------|------------------|
| `geography` | varchar(100) | `Africa`, `Americas`, `Asia, Emerging Markets`, `Australia`, `BRIC`, `Brazil`, `Canada`, `China, Emerging Markets`, `Emerging Markets`, `Europe`, `France`, `Germany`, `Global`, `Ireland`, `Italy`, `Japan`, `Latin America`, `Luxembourg`, `MENA`, `Mexico`, `Middle East`, `Netherlands`, `Nordic`, `Pacific`, `Russia`, `South Korea`, `Spain`, `Switzerland`, `Taiwan`, `Thailand`, `Turkey`, `USA`, `United Kingdom` |
| `currency` | varchar(50) | `AUD`, `BRL`, `CAD`, `CHF`, `CLP`, `CZK`, `DKK`, `EUR`, `GBP`, `HKD`, `HUF`, `IDR`, `ILS`, `JPY`, `KRW`, `MXN`, `NOK`, `NZD`, `PHP`, `PLN`, `SEK`, `SGD`, `TRY`, `TWD`, `USD`, `ZAR` + variantes Hedged |
| `sector_or_theme` | varchar(100) | `Biotechnology`, `Communication Services`, `Consumer Cyclical`, `Consumer Defensive`, `Consumer Goods`, `Distribution`, `Energy`, `Environment`, `Finance`, `Financial Services`, `Gold`, `Health`, `Industry`, `Infrastructure`, `Leisure, Sports`, `Luxury`, `Materials`, `Precious Metals`, `Real Estate`, `Services`, `Technology`, `Utilities` + combinaciones |

### 2.5 Columnas de Renta Fija

| Columna | Tipo | Valores Posibles |
|---------|------|------------------|
| `fixed_income_term` | varchar(50) | `Long-term`, `Medium-term`, `Short-term`, `Very long-term`, `Very short-term` + combinaciones |
| `fixed_income_type` | varchar(100) | `Aggregate` |
| `fixed_income_credit_quality` | varchar(100) | `High Yield` |

### 2.6 Columnas de Indicadores

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `risk` | numeric | Nivel de riesgo del fondo (1-7) |
| `ucit_iic_indicator` | varchar | Indicador UCITS/IIC |
| `nav_hedge_indicator` | varchar | ¿Tiene cobertura de divisa? |
| `fund_of_funds_indicator` | varchar | ¿Es fondo de fondos? |
| `complexity_indicator` | varchar | ¿Es complejo? |
| `transferable` | varchar | ¿Es traspasable sin implicaciones fiscales? |
| `fund_closing_status` | varchar | Estado de cierre del fondo |
| `sustainability_article` | varchar | Artículo SFDR (6, 8, 9) |
| `distributes_dividends` | varchar | ¿Distribuye dividendos? |

### 2.7 Columnas de Rendimiento

Todas en formato decimal (0.12 = 12%).

| Columna | Descripción |
|---------|-------------|
| `performance_2019` | Rendimiento 2019 |
| `performance_2020` | Rendimiento 2020 |
| `performance_2021` | Rendimiento 2021 |
| `performance_2022` | Rendimiento 2022 |
| `performance_2023` | Rendimiento 2023 |
| `performance_2024` | Rendimiento 2024 |
| `performance_2025` | Rendimiento 2025 |
| `ytd_rate_of_return` | Rentabilidad año en curso |
| `mtd_rate_of_return` | Rentabilidad mes en curso |
| `rate_3m` | Rentabilidad 3 meses |
| `rate_6m` | Rentabilidad 6 meses |
| `rate_1y` | Rentabilidad 1 año |
| `rate_3ya` | Rentabilidad 3 años anualizada |
| `rate_5ya` | Rentabilidad 5 años anualizada |

### 2.8 Columnas de Riesgo

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `drawdown_1y` | numeric | Drawdown máximo 1 año |
| `drawdown_3y` | numeric | Drawdown máximo 3 años |
| `drawdown_5y` | numeric | Drawdown máximo 5 años |
| `standard_deviation_1y` | numeric | Volatilidad 1 año |
| `standard_deviation_3y` | numeric | Volatilidad 3 años |
| `standard_deviation_5y` | numeric | Volatilidad 5 años |
| `sharpe_ratio_1y` | numeric | Sharpe ratio 1 año |
| `sharpe_ratio_3y` | numeric | Sharpe ratio 3 años |
| `sharpe_ratio_5y` | numeric | Sharpe ratio 5 años |
| `alpha_1y` / `alpha_3y` / `alpha_5y` | numeric | Alpha vs benchmark |
| `beta_1y` / `beta_3y` / `beta_5y` | numeric | Beta (sensibilidad al mercado) |
| `r_squared_1y` / `r_squared_3y` / `r_squared_5y` | numeric | R² (correlación con benchmark) |
| `tracking_error_1y` / `tracking_error_3y` / `tracking_error_5y` | numeric | Error de seguimiento |
| `information_ratio_1y` / `information_ratio_3y` / `information_ratio_5y` | numeric | Ratio de información |
| `correlation_1y` / `correlation_3y` / `correlation_5y` | numeric | Correlación con benchmark |

### 2.9 Columnas Especiales

| Columna | Tipo | Descripción | Búsqueda |
|---------|------|-------------|----------|
| `management_company_name` | text | Nombre de la gestora | **FUZZY** (`%>` word_similarity) |
| `fund_group_code` | varchar(50) | Código que agrupa todas las clases de un fondo | equals |
| `focus_list` | text | Listas de fondos destacados (separadas por coma) | **FUZZY** (`%>` word_similarity) |
| `market_code` | varchar(50) | Código del mercado | equals |

---

## 3. Tabla: exposures

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | integer | PK |
| `instrument_id` | integer | FK → instruments.id |
| `exposure_type` | varchar(50) | Tipo de exposición |
| `exposure_subtype` | varchar(255) | Valor específico de la exposición |
| `weight` | numeric | Peso (0-1, donde 0.2 = 20%) |

### 3.1 Valores de exposure_type

| exposure_type | Descripción | Ejemplo exposure_subtype |
|---------------|-------------|--------------------------|
| `assettype` | Tipo de activo | `EQUITY`, `FIXED INCOME`, `MONETARY`, `ALTERNATIVE`, `Cash`, `Bond`, `Stock` |
| `countries` | País | `USA`, `ESP`, `DEU`, `GBR`, `FRA`, `JPN`, `CHN` |
| `currencies` | Divisa | `USD`, `EUR`, `GBP`, `JPY`, `CHF` |
| `equitysector` | Sector RV | `Technology`, `Healthcare`, `Financial Services`, `Energy`, `Consumer Cyclical` |
| `bondsector` | Sector RF | `Corporate Bond`, `Government`, `Agency Mortgage Backed`, `Covered Bond` |
| `top10positions` | Top 10 posiciones | Texto libre (nombres de empresas) - **FUZZY search** |

### 3.2 Lista completa de exposure_subtype

```
AE, ALTERNATIVE, AM, AR, ARE, ARG, ARS, AT, AU, AUD, AUS, AUT,
Agency Mortgage Backed, Asset Backed, BE, BEL, BGD, BH, BHR, BLZ,
BM, BMU, BR, BRA, BRL, Bank Loan, Basic Materials, Bond, CA, CAD,
CAN, CH, CHE, CHF, CHL, CHN, CI, CL, CLP, CMR, CN, CNH, CNY, CO,
COL, COP, CR, CRI, CYM, CYP, CZ, CZE, CZK, Cash, Cash & Equivalents,
Commercial Mortgage Backed, Communication Services, Consumer Cyclical,
Consumer Defensive, Convertible, Corporate Bond, Covered Bond, DE,
DEU, DK, DKK, DNK, DO, DOP, EC, EG, EGP, EGY, EQUITY, ES, ESP, EST,
EUR, Energy, FI, FIN, FIXED INCOME, FR, FRA, Financial Services,
Future/Forward, GB, GBP, GBR, GG, GGY, GH, GR, GRC, GT, GTM,
Government, Government Related, HK, HKD, HKG, HN, HRV, HU, HUF, HUN,
Healthcare, ID, IDN, IDR, IE, IL, ILS, IN, IND, INR, IRL, IRQ, ISL,
ISR, IT, ITA, Industrials, JE, JO, JP, JPN, JPY, KAZ, KEN, KHM, KOR,
KR, KRW, KW, KWT, KY, KZ, LBN, LIE, LKA, LR, LTU, LU, LUX, LV, MA,
MAC, MAR, MCO, MEX, MHL, MLT, MN, MO, MONETARY, MUS, MX, MXN, MY,
MYR, MYS, NAN, NGA, NL, NLD, NO, NOK, NOR, NZ, NZD, NZL,
Non-Agency Residential Mortgage Backed, OM, OMN, OTHER, Option/Warrant,
Other, PA, PAK, PE, PEN, PER, PH, PHL, PHP, PK, PL, PLN, PNG, POL,
PRI, PRT, PT, Preferred, QA, QAT, RO, RON, ROU, RU, RUB, RUS,
Real Estate, SA, SAU, SE, SEK, SG, SGD, SGP, SI, SK, SN, SR, SV, SVN,
SWE, Stock, Swap, TH, THA, THB, TR, TRY, TT, TUR, TW, TWD, TWN,
Technology, UA, UKR, URY, US, US Municipal/Tax Advantaged, USA, USD,
UY, UZ, Utilities, VGB, VNM, ZA, ZAF, ZAR, ZM, ZWE
```

---

## 4. Reglas de Negocio

### 4.1 Valores de class_type

| class_type | Nombre | Descripción |
|------------|--------|-------------|
| 1 | Retail | Clase para clientes minoristas |
| 2 | Private | Banca privada |
| 3 | Institutional | Clientes institucionales |
| 4 | Single | Fondos sin distinción de clases |
| 5 | Non-registered | Fondos no registrados |
| 6, 7 | Pension | Planes de pensiones |
| 8, 9 | Clean | Gestión discrecional / asesoramiento independiente |
| 10 | Clean/Institutional | Gestión discrecional + institucional |

### 4.2 Búsquedas Fuzzy (pg_trgm)

| Campo | Operador | Ejemplo |
|-------|----------|---------|
| `name` | `%` (similarity) | `WHERE name % 'Fidlity'` |
| `management_company_name` | `%>` (word_similarity) | `WHERE management_company_name %> 'Blckrock'` |
| `focus_list` | `%>` (word_similarity) | `WHERE focus_list %> 'Favortos'` |
| `exposures.exposure_subtype` | `%>` (word_similarity) | Solo para `exposure_type = 'top10positions'` |

**Configuración requerida:**
```sql
-- Para word_similarity
SET pg_trgm.word_similarity_threshold = 0.3;
```

### 4.3 Formato de Valores

| Tipo | Formato en BD | Ejemplo | Mostrar como |
|------|---------------|---------|--------------|
| Porcentaje | Decimal | 0.0234 | 2.34% |
| Precio | Decimal | 123.45 | €123.45 |
| Indicador S/N | varchar | 'S' / 'N' | Sí / No |
| Fecha | varchar | '2024-12-20' | 20/12/2024 |
| Hora cutoff | numeric | 1200 | 12:00 |

---

## 5. Queries Comunes

### 5.1 Búsqueda básica de fondos

```sql
SELECT id, name, isin, asset_type, ytd_rate_of_return, total_expense_ratio
FROM instruments
WHERE product_type = 'IF'
  AND name % 'technology growth'
ORDER BY similarity(name, 'technology growth') DESC
LIMIT 25;
```

### 5.2 Fondos con exposición a un país

```sql
SELECT DISTINCT i.id, i.name, i.isin, e.weight
FROM instruments i
JOIN exposures e ON e.instrument_id = i.id
WHERE i.product_type = 'IF'
  AND e.exposure_type = 'countries'
  AND e.exposure_subtype = 'USA'
  AND e.weight > 0.20
ORDER BY e.weight DESC;
```

### 5.3 Fondos por sector con rentabilidad positiva

```sql
SELECT DISTINCT i.id, i.name, i.ytd_rate_of_return
FROM instruments i
JOIN exposures e ON e.instrument_id = i.id
WHERE i.product_type = 'IF'
  AND e.exposure_type = 'equitysector'
  AND e.exposure_subtype = 'Technology'
  AND i.ytd_rate_of_return > 0
ORDER BY i.ytd_rate_of_return DESC;
```

### 5.4 Búsqueda por top 10 positions (fuzzy)

```sql
SELECT DISTINCT i.id, i.name, e.exposure_subtype, e.weight
FROM instruments i
JOIN exposures e ON e.instrument_id = i.id
WHERE i.product_type = 'IF'
  AND e.exposure_type = 'top10positions'
  AND e.exposure_subtype ILIKE '%nvidia%'
ORDER BY e.weight DESC;
```

---

## 6. Índices Recomendados

```sql
-- Tabla instruments
CREATE INDEX idx_instruments_product_type ON instruments(product_type);
CREATE INDEX idx_instruments_class_type ON instruments(class_type);
CREATE INDEX idx_instruments_asset_type ON instruments(asset_type);
CREATE INDEX idx_instruments_name_trgm ON instruments USING gin (name gin_trgm_ops);
CREATE INDEX idx_instruments_mgmt_company_trgm ON instruments USING gin (management_company_name gin_trgm_ops);

-- Tabla exposures
CREATE INDEX idx_exposures_instrument_id ON exposures(instrument_id);
CREATE INDEX idx_exposures_type ON exposures(exposure_type);
CREATE INDEX idx_exposures_type_subtype ON exposures(exposure_type, exposure_subtype);
CREATE INDEX idx_exposures_subtype_trgm ON exposures USING gin (exposure_subtype gin_trgm_ops);
```

---

## 7. Mapeo init.md → Realidad

El documento init.md usa nombres diferentes. Este es el mapeo:

| init.md | Realidad | Notas |
|---------|----------|-------|
| `funds` | `instruments` | Tabla principal |
| `fund_type` | `asset_type` | Tipo de activo (Equity, Fixed Income, etc.) |
| `ter` | `total_expense_ratio` | TER |
| `ytd_return` | `ytd_rate_of_return` | Rentabilidad YTD |
| `return_1y` | `rate_1y` | Rentabilidad 1 año |
| `return_3y` | `rate_3ya` | Rentabilidad 3 años anualizada |
| `return_5y` | `rate_5ya` | Rentabilidad 5 años anualizada |
| `volatility` | `standard_deviation_1y` | Volatilidad (hay varias) |
| `sharpe_ratio` | `sharpe_ratio_1y` | Sharpe (hay varios) |
| `aum` | N/A | No existe directamente |
| `inception_date` | N/A | No existe |
| `manager` | N/A | No existe como campo separado |
| `management_company` | `management_company_name` | Gestora |

---

*Documento generado para Phase 1 del plan de implementación*
