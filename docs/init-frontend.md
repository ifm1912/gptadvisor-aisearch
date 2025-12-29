# FRONTEND MVP - GPTAdvisor AI Search

## OBJETIVO
Crear una SPA de búsqueda de fondos de inversión con estética de ERP moderno y minimalista. Producto de GPTAdvisor.

---

## 1. LAYOUT PRINCIPAL

### Estructura
```
┌──────────────────────────────────────────────────────────────┐
│ HEADER (fijo, altura: 64px)                                  │
├────────────┬─────────────────────────────────────────────────┤
│            │  ┌─────────────────────────────────────────┐    │
│  SIDEBAR   │  │                                         │    │
│  (fija,    │  │    CONTENIDO PRINCIPAL                  │    │
│  240px     │  │    (bloque elevado con scroll interno)  │    │
│  expandida │  │                                         │    │
│  o 72px    │  │    margin: 16px (inferior y derecho)    │    │
│  colapsada)│  │                                         │    │
│            │  └─────────────────────────────────────────┘    │
└────────────┴─────────────────────────────────────────────────┘
```

### Reglas críticas
- **NO hay scroll en la página completa** - solo el bloque de contenido tiene scroll
- El contenido principal es un recuadro blanco con `border-radius: 16px` y `box-shadow`
- Los márgenes inferior y derecho del contenido crean efecto de "tarjeta flotante"
- Sidebar colapsable: expandida muestra icono+texto, colapsada solo iconos

### Responsive
| Breakpoint | Sidebar | Contenido |
|------------|---------|-----------|
| >1200px | Expandida (240px) | Con márgenes |
| 768-1200px | Colapsada (72px) | Con márgenes |
| <768px | Drawer (oculta) | Full width |

---

## 2. PALETA DE COLORES

### Colores principales (del logo GPTAdvisor)
```
Primario:       #7C4DFF (púrpura)
Primario hover: #651FFF
Acento:         #4DD0E1 (turquesa)
```

### Fondos
```
App/Layout:   #F5F5F7 (gris muy claro)
Contenido:    #FFFFFF
Sidebar:      #FAFAFA
Header:       #FFFFFF
```

### Textos
```
Principal:    #1A1A2E
Secundario:   #6B7280
Muted:        #9CA3AF
```

### Estados
```
Positivo:     #10B981 (verde)
Negativo:     #EF4444 (rojo)
Warning:      #F59E0B
```

### Bordes
```
Light:        #E5E7EB
Medium:       #D1D5DB
```

---

## 3. TIPOGRAFÍA

```
Font:         Inter, system-ui, sans-serif
Body:         14px, weight 400
Labels:       12px, weight 500
Headings:     16-20px, weight 600
```

---

## 4. COMPONENTES (en orden de aparición)

### 4.1 Header
```
[Logo GPTAdvisor] ─────── [Barra búsqueda decorativa] ─────── [Avatar]
```
- Logo: usar `/img/Logo square.png`
- Barra de búsqueda: solo decorativa, placeholder "Buscar..."
- Avatar: círculo con iniciales o icono usuario

### 4.2 Sidebar
```
[Logo]
─────────────
📊 Dashboard
🔍 Búsqueda    ← activo
📁 Guardados
⚙️ Configuración
```
- Item activo: fondo `#EDE7F6`, borde izquierdo `#7C4DFF`
- Botón colapsar en la parte inferior
- Al colapsar: solo iconos, tooltip en hover

### 4.3 Sugerencias IA
```
✨ Sugerencias IA

[Quiero invertir en oro] [Fondos tecnológicos] [Inversión a corto plazo] [Mejores rentabilidades YTD]
```
- Chips con borde `#E5E7EB`, fondo `#FAFAFA`
- Hover: borde `#7C4DFF`, fondo `#EDE7F6`
- Click: rellena barra de búsqueda y ejecuta

### 4.4 Barra de Búsqueda
```
┌────────────────────────────────────────────────────────────────────┐
│ 🔍  Pregunta sobre fondos de inversión...      [≡ Filtros] [Buscar]│
└────────────────────────────────────────────────────────────────────┘
```
- Input: `height: 56px`, `border-radius: 12px`, `box-shadow: 0 4px 6px rgba(0,0,0,0.07)`
- Botón Filtros: outline, abre modal
- Botón Buscar: fondo `#7C4DFF`, texto blanco

### 4.5 Filtros Rápidos
```
Filtros rápidos
[Equity] [Fixed Income] [Alternative] [US] [Europe] [Global] [ESG] [4★+]
```
- Scroll horizontal si overflow
- Inactivo: borde `#D1D5DB`, fondo blanco
- Activo: borde `#7C4DFF`, fondo `#EDE7F6`
- Toggle on/off

### 4.6 Filtros Activos
```
Filtros activos: [Tipo: RV ✕] [TER < 1.5% ✕] [USA > 20% ✕]  Limpiar todos
```
- Solo visible si hay filtros
- Chips: fondo `#EDE7F6`, texto `#7C4DFF`
- ✕ elimina el filtro individual
- "Limpiar todos": link, sin fondo

### 4.7 Modal Filtros Avanzados
```
┌─────────────────────────────────────────────────────────────────┐
│ Filtros Avanzados                                          [✕]  │
├─────────────┬──────────────────┬────────────────────────────────┤
│ CATEGORÍAS  │ FILTROS          │ APLICADOS                      │
│             │                  │                                │
│ ○ General   │ □ TER            │ ┌──────────────────────────┐   │
│ ● Costes    │ □ Com. gestión   │ │ AND ▾                    │   │
│ ○ Rentab.   │ □ Com. susc.     │ │ ├─ TER < 1.5%        [✕] │   │
│ ○ Riesgo    │                  │ │ └─ Com. susc. = 0    [✕] │   │
│ ○ Exposición│                  │ └──────────────────────────┘   │
│   └ Países  │                  │                                │
│   └ Sectores│                  │ [+ Grupo AND] [+ Grupo OR]     │
│ ○ Otros     │                  │                                │
├─────────────┴──────────────────┴────────────────────────────────┤
│                                    [Limpiar todo] [Aplicar]     │
└─────────────────────────────────────────────────────────────────┘
```
- Columna 1: navegación categorías (radio buttons)
- Columna 2: checkboxes de filtros de la categoría seleccionada
- Columna 3: vista del QuerySpec actual (grupos AND/OR anidados)
- Al seleccionar filtro: mini-popup para configurar operador y valor

### 4.8 Tabla de Resultados
```
Mostrando 1-10 de 55 fondos

| Nombre ↕           | Categoría    | AUM ↓   | TER    | Rating | Rent 1Y  | Rent 3Y  |
|--------------------|--------------|---------|--------|--------|----------|----------|
| SPDR S&P 500 ETF   | Large Blend  | $520B   | 0.09%  | ★★★★★  | +26.20%  | +10.00%  |
| SPY · State Street | US           |         |        |        |          |          |
```
- Headers: fondo `#F5F5F7`, texto `#6B7280`, clickables para ordenar
- Nombre: bold, subtítulo (ticker · gestora) en `#9CA3AF`
- Rentabilidades: verde si >0, rojo si <0
- Rating: estrellas amarillas `#FFC107`
- Hover en fila: fondo `#FAFAFA`

### 4.9 Paginación
```
◀  1  2  3  ...  6  ▶
```
- Centrada bajo la tabla
- Página actual: fondo `#7C4DFF`, texto blanco
- Otras: fondo transparente, texto `#6B7280`

---

## 5. ESTADOS UI

| Estado | Comportamiento |
|--------|----------------|
| Loading | Skeleton en tabla, spinner en botón Buscar |
| Empty | Ilustración + "No se encontraron fondos" |
| Error | Toast rojo arriba derecha |

---

## 6. ASSETS DISPONIBLES

```
/img/Logo square.png    ← usar para sidebar/header
/img/LOGO 216res.png
/img/LOGO 72res.png
```

---

## 7. STACK RECOMENDADO

```
Framework:    React + Vite  o  Next.js
Estilos:      Tailwind CSS
Componentes:  shadcn/ui (basado en Radix)
Estado:       Zustand o React Context
Tabla:        TanStack Table
Iconos:       Lucide React
```

---

## 8. PRIORIDAD DE IMPLEMENTACIÓN

1. Layout (header + sidebar + contenido con scroll)
2. Barra de búsqueda + botón buscar
3. Tabla de resultados + paginación
4. Filtros rápidos
5. Filtros activos
6. Sugerencias IA
7. Modal de filtros avanzados
8. Responsive + sidebar colapsable

---

## 9. DATOS MOCK

Usar datos de ejemplo para la tabla:
```json
{
  "funds": [
    {
      "name": "SPDR S&P 500 ETF Trust",
      "ticker": "SPY",
      "manager": "State Street",
      "category": "Large Blend",
      "region": "US",
      "aum": 520000000000,
      "ter": 0.0009,
      "rating": 5,
      "return1y": 0.262,
      "return3y": 0.10
    },
    {
      "name": "Vanguard Total Stock Market Index",
      "ticker": "VTI",
      "manager": "Vanguard",
      "category": "Large Blend",
      "region": "US",
      "aum": 340000000000,
      "ter": 0.0003,
      "rating": 5,
      "return1y": 0.264,
      "return3y": 0.102
    },
    {
      "name": "American Funds Growth Fund",
      "ticker": "AGTHX",
      "manager": "Capital Group",
      "category": "Large Growth",
      "region": "US",
      "aum": 280000000000,
      "ter": 0.0062,
      "rating": 4,
      "return1y": 0.294,
      "return3y": 0.078
    }
  ]
}
```
