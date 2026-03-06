# Plan: Comparar Fondos (hasta 3)

## Resumen

Funcionalidad de comparacion side-by-side de hasta 3 fondos de inversion, inspirada en el comparador de Apple (columnar, minimalista, orientado a la compra) pero adaptada al contexto fintech/fondos.

---

## Referencia visual: Apple vs Fondos

### Que tomamos de Apple
1. **Sticky header** con selector de producto + precio + boton "Comprar" siempre visible al hacer scroll
2. **Layout 3 columnas** con generoso espaciado entre productos
3. **Secciones tematicas** separadas con titulo a la izquierda y datos en columnas
4. **Valores destacados en grande** (como Apple muestra "6,9"" en tipografia hero)
5. **Iconos por seccion** que dan contexto visual rapido
6. **Selectores dropdown** para cambiar los productos a comparar
7. **Scroll vertical largo** con toda la info, sin tabs — todo en una pagina

### Que adaptamos al mundo fintech
1. **Grafica de rendimiento comparativa** (siempre visible en sticky o near-top) — Apple no tiene graficas, pero en fondos es esencial
2. **Barras de riesgo visuales** (1-7 SRI) en vez de texto plano
3. **Indicadores con color** (verde/rojo) para rentabilidades
4. **Semaforo de comisiones** — visual rapido de "caro" vs "barato"
5. **Exposiciones como mini donut charts** o barras apiladas
6. **Boton "Contratar"** al final de cada columna (ademas del sticky)

---

## Arquitectura

### Ruta
```
/comparar?ids=FUND_ID_1,FUND_ID_2,FUND_ID_3
```
- Acepta 1-3 IDs separados por comas
- Si llega con menos de 2, muestra slot vacio con boton "+ Anadir fondo"

### Datos
- **Hook existente**: `useGetFundsByIds(ids)` — ya devuelve datos completos por ID
- **Hook existente**: `useProductDetail(fundId)` — para datos detallados (performance, exposures)
- **Nuevo hook**: `useComparisonPerformance(fundIds)` — combina series temporales para grafica overlay

### Estado (Zustand)
Anadir al store existente (`lib/store.ts`):
```typescript
// Nuevo slice de comparacion
comparisonIds: string[];           // max 3
addToComparison: (id: string) => void;
removeFromComparison: (id: string) => void;
clearComparison: () => void;
isComparisonFull: () => boolean;   // computed: ids.length >= 3
```

---

## Estructura de componentes

```
frontend/
  app/(main)/comparar/
    page.tsx                        # Ruta /comparar?ids=...
  components/compare/
    ComparePage.tsx                  # Layout principal
    CompareHeader.tsx                # Titulo + slots de seleccion (3 dropdowns)
    CompareStickyBar.tsx             # Sticky: mini foto + nombre + precio + boton comprar
    ComparePerformanceChart.tsx      # Grafica overlay de 1-3 fondos (siempre visible)
    CompareSection.tsx               # Seccion generica (titulo + icono + filas)
    CompareRow.tsx                   # Fila de dato: label a la izq, 3 valores en columnas
    CompareRiskBar.tsx               # Barra visual SRI 1-7
    CompareFeesVisual.tsx            # Comisiones con indicador visual
    CompareExposures.tsx             # Mini charts de exposicion
    CompareCTAFooter.tsx             # Boton "Contratar" final por columna
    CompareEmptySlot.tsx             # Slot vacio con "+ Anadir fondo"
    CompareAddFundModal.tsx          # Modal/buscador para anadir fondo al slot
```

---

## Layout detallado (scroll vertical)

### 1. Sticky Bar (siempre visible, top)
```
+------------------------------------------------------------------+
| [Logo1] Fund Name 1     [Logo2] Fund Name 2     [Logo3] Fund 3   |
| NAV: 125.34 EUR         NAV: 89.12 EUR          NAV: 203.45 EUR  |
| [Contratar]             [Contratar]              [Contratar]      |
+------------------------------------------------------------------+
```
- Se activa al hacer scroll pasado el header
- Muestra: logo miniatura + nombre truncado + NAV + boton CTA
- En mobile: colapsa a iconos + boton

### 2. Header (parte superior de la pagina)
```
Compara fondos de inversion
[Dropdown Fund 1 v]    [Dropdown Fund 2 v]    [+ Anadir fondo]
```
- Selectores dropdown para cambiar/anadir fondos
- Maximo 3 slots

### 3. Grafica de rendimiento comparativa (siempre visible / sticky secundario)
```
+------------------------------------------------------------------+
|  Rendimiento comparado                    [1M] [3M] [1A] [3A] [5A]|
|                                                                    |
|  ~~~~ linea fondo 1 (color brand)                                 |
|  ---- linea fondo 2 (color accent)                                |
|  .... linea fondo 3 (color tertiary)                              |
|                                                                    |
|  Fondo 1: +12.3%   Fondo 2: +8.7%   Fondo 3: -2.1%              |
+------------------------------------------------------------------+
```
- **Siempre visible**: Queda sticky debajo del sticky bar al scrollear
- Periodos seleccionables: 1M, 3M, 6M, 1A, 3A, 5A
- Colores consistentes por slot (1=brand primary, 2=accent, 3=tertiary)
- Retorno total del periodo seleccionado debajo

### 4. Seccion: Resumen (hero numbers al estilo Apple)
```
        Fondo 1              Fondo 2              Fondo 3
        +15.2%               +8.7%                -2.1%
     Rent. 1 ano          Rent. 1 ano           Rent. 1 ano

     Renta Variable       Renta Fija            Mixto
      Tipo activo          Tipo activo           Tipo activo

        [===|---]            [==|----]             [====|--]
        Riesgo 5/7           Riesgo 3/7            Riesgo 6/7
```
- Numeros grandes y destacados (como Apple con "6,9"")
- Rentabilidad con color (verde positivo, rojo negativo)
- Barra de riesgo visual SRI

### 5. Seccion: Rentabilidades
```
Rentabilidades          Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
YTD                     +3.2%        +1.8%        -0.5%
1 mes                   +0.8%        +0.3%        -0.2%
3 meses                 +2.1%        +1.2%        -0.8%
6 meses                 +5.4%        +3.1%        -1.2%
1 ano                   +15.2%       +8.7%        -2.1%
3 anos (anualizado)     +10.1%       +6.3%        +1.2%
5 anos (anualizado)     +8.5%        +5.1%        +2.3%
```
- El mejor valor de cada fila resaltado (bold o fondo suave)
- Colores verde/rojo segun signo

### 6. Seccion: Riesgo
```
Riesgo                  Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
Nivel SRI               [barra 5/7]  [barra 3/7]  [barra 6/7]
Volatilidad 1A          12.3%        6.8%         15.1%
Max Drawdown 1A         -8.2%        -3.1%        -12.5%
Sharpe Ratio 1A         1.23         0.89         0.45
Alpha 1A                +2.1%        +0.8%        -1.2%
Beta 1A                 0.95         0.72         1.12
```
- El mejor valor resaltado por fila
- Drawdown: el menos negativo es mejor (resaltado)

### 7. Seccion: Comisiones
```
Comisiones              Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
Coste total (TER)       0.75%        1.20%        0.45%
Gestion                 0.60%        1.00%        0.35%
Suscripcion             0.00%        2.00%        0.00%
Reembolso               0.00%        0.00%        0.00%
Exito                   0.00%        15.00%       0.00%
```
- **Indicador visual**: barra o color que muestre "barato" (verde) vs "caro" (rojo)
- El mas barato resaltado por fila

### 8. Seccion: Clasificacion
```
Clasificacion           Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
Tipo de activo          RV           RF           Mixto
Estilo                  Growth       Income       Balanced
Region                  Global       Europa       EEUU
Gestora                 BlackRock    Amundi       Vanguard
Gestion                 Activa       Activa       Pasiva (ETF)
Capitaliz.              Large Cap    --           Multi Cap
UCITS                   Si           Si           Si
Sostenibilidad          Art. 8       Art. 9       Art. 6
```

### 9. Seccion: Exposiciones (visual)
```
Exposiciones            Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
Top 3 paises            [mini bars]  [mini bars]  [mini bars]
Top 3 sectores          [mini bars]  [mini bars]  [mini bars]
Top 3 posiciones        AAPL 5.2%    Bund 8.1%    SPY 12.3%
                        MSFT 4.8%    OAT 6.2%     QQQ 10.1%
                        AMZN 3.1%    BTP 5.8%     IWM 8.7%
```
- Mini barras horizontales apiladas para paises/sectores
- Top 3 holdings con peso

### 10. Seccion: Informacion adicional
```
Informacion             Fondo 1      Fondo 2      Fondo 3
-----------------------------------------------------------
ISIN                    LU0123...    FR0456...     IE0789...
Divisa                  EUR          EUR           USD
Fecha NAV               05/03/2026   05/03/2026    04/03/2026
Reparte dividendos      No           Si            No
Complejidad             No complejo  No complejo   Complejo
Traspasable             Si           Si            No
```

### 11. CTA Footer (final de pagina)
```
+------------------------------------------------------------------+
|                                                                    |
| [Logo1]                [Logo2]                [Logo3]              |
| Fund Name 1            Fund Name 2            Fund Name 3         |
| NAV: 125.34 EUR        NAV: 89.12 EUR         NAV: 203.45 EUR    |
|                                                                    |
| [ Contratar ]          [ Contratar ]           [ Contratar ]      |
| [ Ver ficha ]          [ Ver ficha ]           [ Ver ficha ]      |
|                                                                    |
+------------------------------------------------------------------+
```

---

## Flujo de usuario

### Entrada a la comparacion

**Opcion A — Desde la tabla de resultados:**
1. Usuario hace hover en fila de la tabla
2. Aparece icono de "Comparar" (actualmente deshabilitado, hay que habilitarlo)
3. Click anade el fondo a `comparisonIds[]` en el store
4. Aparece **floating bar** en la parte inferior: "Comparando 1/3 fondos [Ver comparacion]"
5. Cuando tiene 2+, puede hacer click en "Ver comparacion" → navega a `/comparar?ids=...`

**Opcion B — Desde la ficha de producto:**
1. Boton "Comparar" en el ProductHeader
2. Anade a `comparisonIds[]`
3. Mismo floating bar inferior

**Opcion C — URL directa:**
1. `/comparar?ids=123,456,789`
2. Se cargan los fondos directamente

### Floating Comparison Bar (nuevo componente global)
```
+------------------------------------------------------------------+
| [X Fund1] [X Fund2] [+ Anadir]      Comparar (2) →              |
+------------------------------------------------------------------+
```
- Barra fija en la parte inferior de la pantalla
- Muestra los fondos anadidos con opcion de quitar (X)
- Boton para navegar a la pagina de comparacion
- Se oculta si `comparisonIds` esta vacio

---

## Plan de implementacion (ordenado por dependencias)

### Fase 1: Infraestructura (estado + datos)
1. **Store**: Anadir slice de comparacion a `lib/store.ts`
2. **Hook**: Crear `useComparisonData(ids)` que combine datos de multiples fondos
3. **Tipos**: Crear `types/compare.ts` con interfaces de comparacion
4. **i18n**: Anadir claves de traduccion en `es.ts` y `en.ts`

### Fase 2: Punto de entrada (seleccion de fondos)
5. **Habilitar boton "Comparar"** en DataTable (row actions)
6. **CompareFloatingBar**: Barra inferior global para gestionar fondos a comparar
7. **Boton "Comparar"** en ProductHeader

### Fase 3: Pagina de comparacion (core)
8. **Ruta**: `app/(main)/comparar/page.tsx`
9. **ComparePage**: Layout principal con carga de datos
10. **CompareHeader**: Selectores dropdown para cambiar fondos
11. **CompareStickyBar**: Barra sticky con nombre + NAV + boton comprar
12. **ComparePerformanceChart**: Grafica overlay comparativa (sticky secundario)
13. **CompareSection + CompareRow**: Componentes de seccion y fila reutilizables

### Fase 4: Secciones de datos
14. **Resumen** (hero numbers)
15. **Rentabilidades** (tabla con highlight del mejor)
16. **Riesgo** (con barras SRI)
17. **Comisiones** (con indicador visual)
18. **Clasificacion**
19. **Exposiciones** (mini charts)
20. **Info adicional**

### Fase 5: CTA y pulido
21. **CompareCTAFooter**: Botones finales de contratar
22. **CompareEmptySlot + AddFundModal**: Slots vacios y buscador
23. **Responsive**: Adaptacion mobile (swipe horizontal entre fondos)
24. **Animaciones**: Transiciones al anadir/quitar fondos

---

## Consideraciones tecnicas

### Performance
- Cargar datos de los 3 fondos en paralelo con `Promise.all` / queries paralelas de TanStack Query
- La grafica de rendimiento necesita series temporales — usar `useProductPerformance` por cada fondo
- Lazy load de secciones inferiores (exposiciones, documentos)

### Responsive (mobile)
- En mobile (<768px): mostrar 1 fondo a la vez con **swipe horizontal** o **tabs**
- Sticky bar se adapta a 1 columna con selector
- Grafica mantiene las 3 lineas siempre

### Accesibilidad
- Tablas semanticas con headers
- Colores de las lineas del chart deben ser distinguibles (no solo por color)
- Patrones de linea (solida, dashed, dotted) para daltonismo

### SEO / Compartir
- URL con IDs permite compartir comparacion
- Meta tags dinamicos: "Comparar FundoA vs FundoB vs FundoC"

---

## Datos necesarios por fondo (campos usados)

### Del endpoint /instruments (ya disponible via useGetFundsByIds)
- name, isin, currency, nav, nav_date
- asset_type, class_type, management_type, style, geography, market_capitalisation
- management_company_name, focus_list
- ytd/mtd/rate_3m/6m/1y/3ya/5ya + performance_2019-2025
- risk, standard_deviation_1y, sharpe_ratio_1y, drawdown_1y, alpha_1y, beta_1y
- total_expense_ratio, management_fee, subscription_fee, redemption_fee, performance_fee
- ucit_iic_indicator, complexity_indicator, transferable, sustainability_article, distributes_dividends

### Del endpoint /product/:id (datos adicionales detallados)
- Performance time series (para la grafica)
- Exposures (countries, sectors, top10positions)
- Risk metrics multi-periodo (1y, 3y, 5y)

---

## Estimacion de componentes nuevos

| Componente | Complejidad | Descripcion |
|-----------|-------------|-------------|
| Store slice | Baja | 4 acciones + 1 array |
| CompareFloatingBar | Media | Barra global, animada |
| ComparePage | Media | Layout + data fetching |
| CompareHeader | Baja | 3 dropdowns |
| CompareStickyBar | Media | Intersection Observer + sticky |
| ComparePerformanceChart | Alta | Overlay chart multi-serie + sticky |
| CompareSection/Row | Baja | Componentes reutilizables |
| CompareRiskBar | Baja | Barra visual 1-7 |
| CompareFeesVisual | Baja | Indicador de coste |
| CompareExposures | Media | Mini charts |
| CompareCTAFooter | Baja | Botones finales |
| CompareEmptySlot | Baja | Placeholder + trigger |
| CompareAddFundModal | Media | Buscador inline |
| Responsive adaptations | Media | Swipe / tabs mobile |
