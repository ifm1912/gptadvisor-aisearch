# Prompt: Equipo de Agentes - Replica MyInvestor App

## Objetivo General

Transformar el frontend actual de GPTAdvisor AI Search para que sea una **replica visual exacta** de la aplicacion web de MyInvestor (`newapp.myinvestor.es`), integrando nuestro buscador de fondos con IA en la seccion "Buscador de fondos" de MyInvestor. El resultado debe parecer que el usuario esta navegando la app real de MyInvestor, pero con nuestro motor de busqueda AI potenciado.

**REGLA CRITICA**: Toda la logica de negocio existente (store Zustand, hooks TanStack Query, API client, QuerySpec, streaming SSE, i18n) se MANTIENE INTACTA. Solo se transforma la capa visual/layout.

---

## Contexto del Proyecto

### Stack Tecnico
- Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- Zustand (estado), TanStack Query (server state)
- Sistema de branding runtime (CSS vars + BrandProvider)
- Backend: FastAPI + LangGraph AI agent (NO tocar)

### Estructura Actual
```
frontend/
  app/(main)/page.tsx              -- Pagina principal (search + table)
  app/(main)/layout.tsx            -- Layout con MainLayout
  app/(main)/product/[fundId]/     -- Detalle de fondo
  app/(main)/product/[fundId]/purchase/ -- Compra de fondo
  app/layout.tsx                   -- Root layout (BrandProvider, fonts, CSS vars)
  app/login/page.tsx               -- Login actual
  components/layout/Header.tsx     -- Header actual
  components/layout/MainLayout.tsx -- Layout actual (card flotante)
  components/search/SearchBar.tsx  -- Buscador de texto
  components/search/AISearchPanel.tsx -- Panel AI conversacional
  components/search/AISuggestions.tsx  -- Sugerencias AI homepage
  components/table/DataTable.tsx   -- Tabla de fondos
  components/filters/              -- Filtros avanzados
  components/home/                 -- HomeState, FundCards
  components/product/              -- Ficha de producto
  components/purchase/             -- Flujo de compra
  lib/store.ts                     -- Zustand store (QuerySpec)
  lib/brand/                       -- Sistema de branding
  lib/hooks/                       -- Custom hooks
  lib/i18n/                        -- Internacionalizacion
```

### Capturas de Referencia (en `screenshots/`)
| Archivo | Contenido |
|---------|-----------|
| `myinvestor-login-laptop.png` | Pantalla de login |
| `myinvestor-home-full.png` | Inicio: posicion global, dia a dia, ahorro e inversion |
| `myinvestor-explorar.png` | Explorar: carousel + tabs de categorias |
| `myinvestor-explorar-inversion.png` | Explorar > tab Inversion |
| `myinvestor-buscador-fondos.png` | Buscador de fondos con tabla |
| `myinvestor-actividad.png` | Actividad: tabs Todo/Movimientos/Notificaciones/Promociones |
| `myinvestor-detalle-fondo.png` | Detalle de un fondo (Fidelity S&P 500) |
| `myinvestor-home-snapshot.md` | Snapshot de accesibilidad del DOM de Inicio |

---

## Diseno del Equipo de Agentes

### AGENTE 1: Arquitecto de Layout (Lead)
**Rol**: Disenar y construir la estructura de layout que replica MyInvestor.

**Tareas**:
1. Crear nuevo brand seed `myinvestor` en `lib/brand/brands/myinvestor.ts`:
   - `primaryColor`: `#1a3bdf` (azul indigo de MyInvestor)
   - `secondaryColor`: `#6B7280` (gris)
   - Logo: descargar de `https://newapp.myinvestor.es` y guardar en `public/img/myinvestor-logo.png`
   - `lang`: `"es"`
   - Registrar en `brands/index.ts`
   - Actualizar `.env.local`: `NEXT_PUBLIC_BRAND=myinvestor`

2. Redisenar `components/layout/MainLayout.tsx`:
   - Fondo: `#f0f0f8` (gris-azulado muy claro, NO el blanco actual)
   - Eliminar la "floating card" actual
   - Layout de 3 columnas: sidebar izquierda (nav) | contenido central | sidebar derecha (acciones)
   - Header fijo arriba con logo MyInvestor a la izquierda y botones "Ocultar", "Ayuda", "Yo" a la derecha
   - Decoracion: imagen/gradiente sutil en esquina superior derecha (como MyInvestor)
   - Footer: `(c) 2026 MyInvestor. Todos los derechos reservados.`

3. Crear `components/layout/Sidebar.tsx` (navegacion izquierda):
   - 3 botones verticales: Inicio, Explorar, Actividad
   - Iconos: Home (casa), Zap/Compass (rayo), Calendar/Clock (actividad)
   - Estilo: fondo blanco redondeado, seleccionado = fondo blanco con sombra, texto bold
   - Fijo a la izquierda, ~200px ancho en desktop, colapsable en mobile

4. Crear `components/layout/QuickActions.tsx` (sidebar derecha):
   - Titulo: "Que quieres hacer?"
   - Grid 2x3 de botones con iconos circulares:
     - Hacer transferencia, Aportar a mi cartera, Bizum, Traer fondos desde otra entidad, Programar aportacion, Comprar fondos
   - Seccion "Novedades y promociones" debajo (datos mock)
   - ~320px ancho en desktop, oculto en mobile (o drawer)

5. Redisenar `components/layout/Header.tsx`:
   - Logo MyInvestor a la izquierda (sin sidebar)
   - Botones pill a la derecha: "Ocultar" (con icono ojo), "Ayuda" (con icono ?), "Yo" (avatar circular)
   - Sin barra de busqueda en el header (se mueve al contenido)
   - Fondo transparente/blanco, linea divisoria sutil azul debajo

6. Actualizar routing en `app/(main)/`:
   - La pagina principal ahora es un wrapper con tabs Inicio/Explorar/Actividad
   - O mejor: usar el sidebar para cambiar de vista con estado local/URL

**Archivos que modifica**: `MainLayout.tsx`, `Header.tsx`, brand seeds, `app/(main)/layout.tsx`
**Archivos que crea**: `Sidebar.tsx`, `QuickActions.tsx`, `myinvestor.ts` (brand)

**REFERENCIA VISUAL OBLIGATORIA**: Antes de escribir codigo, LEER las imagenes:
- `screenshots/myinvestor-home-full.png`
- `screenshots/myinvestor-explorar.png`
- `screenshots/myinvestor-actividad.png`

---

### AGENTE 2: Pantalla Inicio
**Rol**: Crear la pantalla "Inicio" que replica el dashboard de MyInvestor.

**Tareas**:
1. Crear `components/myinvestor/InicioPage.tsx`:
   - Titulo "Inicio" (h2, bold, negro)
   - Card "Posicion global" con:
     - Valor total: `12.450,32 EUR` (mock)
     - Barra de progreso: `% Efectivo` vs `% Ahorro e inversion`
     - Desglose derecho: Efectivo `3.200,00 EUR` (punto cyan), Ahorro e inversion `9.250,32 EUR` (punto morado)
   - Seccion "Mi dia a dia":
     - Titulo + link "Ver mas informacion" (azul)
     - Saldo total a la derecha
     - Card de cuenta: avatar con iniciales "DA", "Mi Cuenta MyInvestor", Saldo `3.200,00 EUR`
   - Seccion "Mi ahorro e inversion":
     - Titulo + link "Ver mas informacion" (azul)
     - Valor de mercado a la derecha
     - Cards de fondos en cartera (mock: 2-3 fondos con nombre, valor, rentabilidad)

2. Los datos deben ser **mock pero realistas** (simular usuario con cartera):
   - Cuenta corriente con saldo
   - 2-3 fondos en cartera (usar ISINs reales del buscador: Vanguard, Fidelity, etc.)
   - Rentabilidades coherentes

3. Estilos exactos:
   - Cards con fondo blanco, bordes muy sutiles o sin borde, esquinas redondeadas
   - Numeros grandes para importes, con superscript para decimales y EUR (como MyInvestor: `12.450`,32 EUR`)
   - Links en azul `#1a3bdf`
   - Sin sombras agresivas, look limpio y plano

**Archivos que crea**: `components/myinvestor/InicioPage.tsx`, `lib/mock/portfolio-data.ts`

**REFERENCIA VISUAL OBLIGATORIA**: LEER `screenshots/myinvestor-home-full.png` y `screenshots/myinvestor-home-snapshot.md`

---

### AGENTE 3: Pantalla Explorar + Integracion Buscador AI
**Rol**: Crear la pantalla "Explorar" y conectar nuestro buscador AI en la seccion de fondos.

**Tareas**:
1. Crear `components/myinvestor/ExplorarPage.tsx`:
   - Titulo "Explorar" (h2, bold)
   - Carousel de promociones (cards horizontales con imagen + texto)
   - Tab bar con iconos: Plan Premium, Cuentas y tarjetas, Depositos, Carteras, **Inversion**, Hipotecas, Financiacion, Seguros
   - Cada tab muestra contenido distinto (pueden ser placeholders excepto Inversion)

2. Tab "Inversion" - `components/myinvestor/InversionTab.tsx`:
   - Seccion "Productos de inversion" con cards:
     - **Fondos de inversion** (link al buscador) -- card con imagen, titulo, subtitulo
     - Fondos socialmente responsables (placeholder)
     - Planes de pensiones (placeholder)
     - Acciones y ETF (placeholder)
   - Seccion "Inversion alternativa" con cards similares (placeholders)

3. **Pagina Buscador de Fondos** - `components/myinvestor/BuscadorFondos.tsx`:
   **ESTA ES LA PANTALLA CRITICA** donde integramos nuestro buscador AI.
   - Breadcrumb: `Productos de inversion > Buscador de fondos`
   - Titulo: "Buscador de fondos"
   - Buscador: reutilizar `SearchBar.tsx` existente pero estilizado como MyInvestor:
     - Input con placeholder "Escribe el nombre del fondo o ISIN"
     - Icono lupa a la derecha (dentro del input)
     - Boton "Filtros avanzados" al lado (reutilizar `SimpleFiltersModal`)
   - Contador: "Resultado de busqueda: **2273 fondos**" (del total real de la API)
   - **Tabs de vista**: General | Rentabilidades | Comisiones | Mercado | Operativa | Ratios | Otros datos de interes
     - Tab "General" muestra la tabla actual (`DataTable.tsx`) con columnas:
       Nombre/ISIN, Tipo, Div, Categoria, Valor liquidativo, 2026, 1A, 3A, 5A, TER %, Nivel de riesgo
     - Las demas tabs cambian las columnas visibles (usar el sort/columns del store)
   - **Panel AI**: Cuando el usuario busca con NL, mostrar el `AISearchPanel.tsx` existente encima de la tabla
   - **Sugerencias AI**: Integrar `AISuggestions.tsx` debajo del buscador cuando no hay busqueda activa
   - Mantener toda la logica de `app/(main)/page.tsx` actual pero con el nuevo layout

4. La tabla debe replicar el estilo de MyInvestor:
   - Nombre del fondo en azul (link), ISIN en gris debajo con icono copiar + estrellas de rating
   - Columnas alineadas, headers en gris oscuro
   - Rentabilidades coloreadas (verde positivo, rojo negativo)
   - Boton "..." (mas opciones) al final de cada fila
   - Scroll infinito o paginacion al fondo

**Archivos que modifica**: Puede necesitar ajustar estilos de `DataTable.tsx`, `SearchBar.tsx`
**Archivos que crea**: `ExplorarPage.tsx`, `InversionTab.tsx`, `BuscadorFondos.tsx`

**REFERENCIA VISUAL OBLIGATORIA**: LEER:
- `screenshots/myinvestor-explorar.png`
- `screenshots/myinvestor-explorar-inversion.png`
- `screenshots/myinvestor-buscador-fondos.png`

---

### AGENTE 4: Pantalla Actividad + Detalle Fondo
**Rol**: Crear la pantalla "Actividad" y adaptar el detalle de fondo al estilo MyInvestor.

**Tareas**:
1. Crear `components/myinvestor/ActividadPage.tsx`:
   - Titulo "Mi actividad" (h2, bold)
   - Tab bar: Todo | Movimientos | Notificaciones | Promociones
   - Tab "Todo": lista de items con:
     - Promociones (badge "Promo" rosa/magenta, imagen, titulo, subtitulo, link "Ver la promocion")
     - Movimientos mock: compra de fondo, ingreso en cuenta (icono, descripcion, fecha, importe)
   - Tab "Movimientos": solo movimientos (filtrados)
   - Tab "Notificaciones": items de notificacion (mock)
   - Tab "Promociones": solo promociones

2. Adaptar detalle de fondo (`components/product/`) al estilo MyInvestor:
   - Breadcrumb: `Productos de inversion > Buscador de fondos > [Nombre del fondo]`
   - Header: Avatar con iniciales + nombre del fondo (h4, bold)
   - Badges: tipo de activo (badge gris), divisa (badge gris), ISIN (boton copiar)
   - Info: Valor liquidativo + fecha, Rating Morningstar (estrellas)
   - Seccion "Detalles del fondo": grid 2 columnas con label/value
   - Seccion "Rentabilidad anualizada (%)": tabla con 2026, 1A, 3A, 5A
   - Seccion "Comisiones del fondo": lista con deposito, gestion, operativos, reembolso, suscripcion, exito
   - Seccion "Documentacion": links a PDFs
   - Sidebar derecha: Grafico "Evolucion del fondo" con tabs 1M/3M/6M/2026/1A/Todo
   - Sidebar: "Que quieres hacer?" con botones Comprar + Programar aportacion
   - Sidebar: Indicador de riesgo 1-7

3. Datos del detalle: usar los datos REALES que ya devuelve nuestra API (NO mock).

**Archivos que crea**: `ActividadPage.tsx`, `lib/mock/activity-data.ts`
**Archivos que modifica**: `ProductDetailPage.tsx`, `ProductHeader.tsx`, `ProductSidebar.tsx`, `ProductTabs.tsx`

**REFERENCIA VISUAL OBLIGATORIA**: LEER:
- `screenshots/myinvestor-actividad.png`
- `screenshots/myinvestor-detalle-fondo.png`

---

### AGENTE 5: Supervisor de Calidad Visual (QA)
**Rol**: Comparar continuamente el resultado del desarrollo contra las capturas de referencia. NO escribe codigo de features, solo reporta diferencias y valida.

**Tareas CONTINUAS** (ejecutar despues de cada fase):

1. **Verificacion pixel-level**:
   - Usar Playwright MCP para navegar a `http://localhost:3000` (el frontend en desarrollo)
   - Tomar screenshots de cada pantalla
   - Comparar visualmente contra las capturas de referencia en `screenshots/`
   - Documentar TODAS las diferencias en `screenshots/qa-report.md`

2. **Checklist por pantalla**:

   **Layout general**:
   - [ ] Fondo gris-azulado claro (NO blanco)
   - [ ] Header: logo MyInvestor izquierda, botones pill derecha
   - [ ] Sidebar izquierda: 3 items Inicio/Explorar/Actividad
   - [ ] Sidebar derecha: "Que quieres hacer?" con 6 botones
   - [ ] Footer con copyright
   - [ ] Sin la "floating card" del diseno anterior

   **Inicio**:
   - [ ] Posicion global con barra de progreso
   - [ ] Desglose Efectivo / Ahorro e inversion
   - [ ] Seccion "Mi dia a dia" con card de cuenta
   - [ ] Seccion "Mi ahorro e inversion"
   - [ ] Importes con formato correcto (punto miles, coma decimales, superscript)

   **Explorar**:
   - [ ] Carousel de promociones
   - [ ] Tab bar con 8 categorias e iconos
   - [ ] Tab Inversion: cards de productos
   - [ ] Buscador: input + filtros avanzados
   - [ ] Tabla con tabs General/Rentabilidades/...
   - [ ] Panel AI se muestra correctamente al buscar con NL
   - [ ] Sugerencias AI visibles en estado inicial

   **Actividad**:
   - [ ] Tabs Todo/Movimientos/Notificaciones/Promociones
   - [ ] Items con badge, imagen, titulo
   - [ ] Movimientos con icono, descripcion, importe

   **Detalle fondo**:
   - [ ] Breadcrumb correcto
   - [ ] Header con avatar + nombre + badges
   - [ ] Grid de detalles
   - [ ] Tabla de rentabilidades
   - [ ] Lista de comisiones
   - [ ] Grafico de evolucion a la derecha
   - [ ] Indicador de riesgo 1-7

3. **Verificacion funcional**:
   - [ ] Busqueda rapida funciona (escribir en el buscador filtra la tabla)
   - [ ] Busqueda AI funciona (escribir query NL + Enter lanza el agente)
   - [ ] Filtros avanzados se abren y aplican
   - [ ] Click en fondo navega al detalle
   - [ ] Navegacion entre Inicio/Explorar/Actividad funciona
   - [ ] Responsive: mobile se ve aceptable (sidebar colapsa)

4. **Formato del reporte** (`screenshots/qa-report.md`):
   ```markdown
   # QA Report - MyInvestor Replica
   ## Fecha: [fecha]
   ## Estado: [PASS/FAIL]

   ### Layout General
   | Check | Estado | Notas |
   |-------|--------|-------|
   | Fondo gris-azulado | OK/FAIL | descripcion |
   ...

   ### Diferencias encontradas
   1. [Captura referencia] vs [Captura desarrollo]: [descripcion de la diferencia]

   ### Acciones requeridas
   - Agente X debe corregir Y
   ```

---

## Reglas de Comunicacion entre Agentes

1. **Agente 1 (Arquitecto)** trabaja PRIMERO. Los demas esperan a que el layout base este listo.
2. **Agentes 2, 3, 4** trabajan EN PARALELO una vez el layout esta listo.
3. **Agente 5 (Supervisor)** ejecuta verificacion despues de cada agente y reporta.
4. Si el Supervisor detecta diferencias criticas, el agente responsable las corrige antes de continuar.

### Orden de ejecucion:
```
Fase 1: Agente 1 (Layout) --> Agente 5 (QA layout)
Fase 2: Agente 2 (Inicio) + Agente 3 (Explorar) + Agente 4 (Actividad) en paralelo
Fase 3: Agente 5 (QA completo)
Fase 4: Correcciones segun reporte QA
Fase 5: Agente 5 (QA final)
```

---

## Restricciones Absolutas

1. **NO tocar el backend** (ni `backend/` ni la API)
2. **NO modificar la logica del store** (`lib/store.ts`) ni los hooks (`lib/hooks/`)
3. **NO modificar el sistema de branding** (solo ANADIR un nuevo seed `myinvestor`)
4. **NO eliminar componentes existentes** - crear nuevos y reutilizar los existentes
5. **NO cambiar la estructura de QuerySpec** ni los tipos en `types/`
6. **NO instalar nuevas dependencias** sin justificacion - usar lo que ya hay (shadcn, lucide, recharts, etc.)
7. Los imports de componentes existentes se REUTILIZAN, no se duplican
8. Mantener i18n: usar `useTranslation()` para textos, crear nuevas claves si es necesario en `es.ts` y `en.ts`
9. `npm run build` DEBE compilar sin errores al final de cada fase

---

## Estilo Visual de MyInvestor - Especificaciones Exactas

### Colores
| Elemento | Color |
|----------|-------|
| Fondo pagina | `#f0f0f8` (gris azulado muy claro) |
| Cards/contenido | `#FFFFFF` |
| Texto principal | `#1a1a2e` (casi negro) |
| Texto secundario | `#6B7280` |
| Links/acciones | `#1a3bdf` (azul indigo) |
| Badge Promo | `#e91e8c` (magenta/rosa) |
| Positivo | `#10B981` (verde) |
| Negativo | `#EF4444` (rojo) |
| Borde cards | ninguno o `#e5e7eb` muy sutil |
| Header linea | gradiente azul sutil debajo del header |

### Tipografia
- Titulos (h2): ~24px, bold, negro
- Subtitulos (h4): ~18px, bold, negro
- Cuerpo: ~14px, regular, gris oscuro
- Numeros/importes: bold, negro, decimales en superscript mas pequeno
- Links: azul indigo, sin subrayado, hover underline

### Espaciado y Layout
- Sidebar izquierda: ~200px fija
- Contenido central: flex-1
- Sidebar derecha: ~320px fija
- Gap entre columnas: ~24px
- Padding interno: ~24px
- Cards: border-radius 12px, sin sombra o muy sutil
- Header: ~64px alto, fijo

### Iconos
- Estilo outline/line (no filled), usar Lucide React
- Iconos de acciones rapidas dentro de circulos con borde sutil
- Tamano iconos nav: ~20px, iconos acciones: ~24px en circulo ~48px

---

## Archivos de Datos Mock

### `lib/mock/portfolio-data.ts`
```typescript
export const mockPortfolio = {
  totalValue: 12450.32,
  cash: 3200.00,
  investments: 9250.32,
  cashPercent: 25.7,
  investmentPercent: 74.3,
  account: {
    name: "Mi Cuenta MyInvestor",
    holder: "DAVID ANDREU ROQUETA",
    initials: "DA",
    balance: 3200.00,
    accountNumber: "2587903",
  },
  holdings: [
    {
      isin: "IE00BYX5MX67",
      name: "Fidelity S&P 500 Index Fund P-ACC-EUR",
      shares: 320.5,
      currentValue: 4647.25,
      costBasis: 4200.00,
      return1y: 8.43,
      returnTotal: 10.65,
    },
    {
      isin: "IE0032620787",
      name: "Vanguard U.S. 500 Stock Index Fund",
      shares: 45.2,
      currentValue: 3173.76,
      costBasis: 2800.00,
      return1y: 8.39,
      returnTotal: 13.35,
    },
    {
      isin: "ES0168033001",
      name: "Panza Corto Plazo FI",
      shares: 88.1,
      currentValue: 1429.31,
      costBasis: 1400.00,
      return1y: 1.81,
      returnTotal: 2.09,
    },
  ],
};
```

### `lib/mock/activity-data.ts`
```typescript
export const mockActivities = [
  {
    type: "promo",
    title: "Llevate hasta 1.500 EUR",
    subtitle: "25 EUR por cada amigo que traigas",
    link: "#",
    image: "/img/promo-friends.png",
  },
  {
    type: "movement",
    title: "Compra fondo Fidelity S&P 500",
    subtitle: "IE00BYX5MX67",
    date: "2026-03-01",
    amount: -500.00,
    icon: "shopping-cart",
  },
  {
    type: "movement",
    title: "Ingreso en cuenta",
    subtitle: "Transferencia recibida",
    date: "2026-02-28",
    amount: 1000.00,
    icon: "arrow-down",
  },
  {
    type: "notification",
    title: "Valor liquidativo actualizado",
    subtitle: "Fidelity S&P 500 Index Fund: 14,4999 EUR",
    date: "2026-03-03",
    icon: "bell",
  },
];
```

---

## Verificacion Final

Al completar todas las fases, el Agente 5 debe confirmar:

1. `npm run build` compila sin errores
2. Todas las pantallas replican MyInvestor visualmente
3. El buscador AI funciona end-to-end (busqueda NL -> resultados en tabla)
4. La navegacion entre pantallas es fluida
5. El detalle de fondo muestra datos reales de la API
6. Los filtros avanzados siguen funcionando
7. El responsive es aceptable en mobile

---

## Como lanzar el equipo

Ejecutar en Claude Code:

```
Eres el coordinador de un equipo de 5 agentes especializados. Lee el archivo AGENT-TEAM-PROMPT.md para el plan completo. Ejecuta las fases en orden, delegando a subagentes especializados. Empieza por la Fase 1 (Agente 1: Layout).
```
