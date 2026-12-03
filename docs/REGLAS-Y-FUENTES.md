# Reglas del club y fuentes

[← Volver al README](../README.md)

Todo lo comercial del sitio sale de lo que el club **publica** en belgrano.com.ar y socios.belgrano.com.ar. Los valores están en un único archivo, **`src/data/club.ts`**, y cada bloque cita su fuente. Relevamiento: **25/11/2026**.

> [!IMPORTANT]
> Si el club actualiza un precio, una cuota o un partido, se cambia en `src/data/club.ts` y el cambio se refleja en todo el sitio: estadio, panel, comparador, checkout y servidor.

## Tribunas y tipo de ubicación

La regla más importante para el hincha: **qué lugar le toca**. En el Gigante, la mayoría de las tribunas son de **ubicación libre** (se abona la tribuna, no una butaca). Solo la **Platea Celeste** y los **Palcos** tienen butaca numerada.

| Tribuna | Lado | Ubicación | Cómo se compra en el sitio |
|---|---|---|---|
| **Popular Pirata** "Luis Justo Dalbes" | Norte | De pie, libre | Cantidad y categoría de cada persona |
| **Preferencial** "Pte. Alfredo Escuti" | Sur | Libre | Cantidad y categoría |
| **Cuellar Alta** (bandeja superior) | Este | Libre | Cantidad y categoría |
| **Cuellar Baja** (bandeja inferior) | Este | Libre | Cantidad y categoría |
| **Platea Heredia** "Juan Carlos Heredia" | Oeste | Libre | Cantidad y categoría |
| **Palcos Cuellar** | Este, entre bandejas | **Numerada** | Box y butaca (precio a consultar) |
| **Celeste Lateral** (sectores 101 y 108) | Oeste | **Numerada** | Fila y número |
| **Celeste Central** (sectores 102 y 106) | Oeste | **Numerada** | Fila y número |
| **Súper Celeste** (sectores 103, 104, 105 y 107) | Oeste | **Numerada** | Fila y número |

## Abonos

### Semestrales: Abono Clausura 2026 (solo socios)

| Tribuna | Mayor | Jubilado/a | Cadete Mayor | Cadete Menor | Grupo familiar |
|---|---:|---:|---:|---:|:---:|
| Popular Pirata | $167.000 | $117.000 | $117.000 | $83.500 | — |
| Preferencial Escuti | $192.000 | $134.500 | $134.500 | $96.000 | ✓ |
| Cuellar Alta | $210.000 | $147.000 | $147.000 | $105.000 | ✓ |
| Platea Heredia | $285.000 | $200.000 | $200.000 | $142.500 | ✓ |
| Cuellar Baja | $368.000 | $258.000 | $258.000 | $184.000 | — |

Cubre los **8 partidos de local** de la fase regular del Clausura 2026.

### Anuales: Platea Celeste 2026

| Ubicación | Socio/a | Empresa |
|---|---:|---:|
| Celeste Lateral | $900.000 | $1.100.000 |
| Celeste Central | $1.200.000 | $1.400.000 |
| Súper Celeste | $1.600.000 | $1.800.000 |

Butaca propia en Apertura y Clausura.

### Grupo familiar

El titular paga el valor **Mayor** y cada integrante adicional paga el **50 %** de su categoría, en la misma ubicación. Solo en **Platea Heredia, Preferencial y Cuellar Alta**. Donde el club publicó el valor exacto del adicional, el sitio usa ese valor; si no, aplica el 50 %.

### Prioridades de compra

| Prioridad | Fechas | Quiénes |
|---|---|---|
| 1 | 16/06 – 06/07 | Tenían abono y renuevan la **misma** tribuna |
| 2 | 06/07 – 10/07 | Tenían abono y **cambian** de tribuna |
| 3 | 10/07 – 16/07 | Sin abono anterior, socios desde antes del 01/06/2026 |
| 4 | desde 16/07 | Cualquier hincha que se asocie, hasta agotar |

## Activación por partido

Socios sin abono pueden **activar** su carnet para un partido, desde 48 horas antes y según cupo. El club publica los valores partido a partido; un sector que no aparece no tuvo activación ese día. El sitio incluye los **7 partidos de local del Clausura 2026** con activación publicada, de Rosario Central (fecha 1) a Barracas Central (fecha 15).

Al partido se ingresa con la **cuota del mes al día, DNI y carnet físico** (intransferible).

## Cuota social (desde diciembre de 2026)

| Categoría | Con débito automático | Sin débito |
|---|---:|---:|
| Mayor (18+) | $25.500 | $30.000 |
| Adolescente (13–17) | $17.900 | $21.000 |
| Infantil (0–12) | $12.800 | $15.000 |
| Grupo Familiar 2 | $38.300 | $45.000 |
| Grupo Familiar 3 | $44.700 | $52.500 |
| Grupo Familiar 4 | $51.000 | $60.000 |
| Grupo Familiar 5+ | $57.400 | $67.500 |

15 % de descuento con débito automático (ya incluido). Desde 2027 la cuota se actualiza cada trimestre según IPC.

## Formas de pago

El sitio **cobra online solo las formas de pago que el club ofrece por la web**. Las demás se muestran como "en sede" para que el hincha sepa que existen.

| Abono semestral | Recargo | Dónde |
|---|---:|---|
| Tarjeta en 1 pago | — | sede y web |
| Banco Macro hasta 6 cuotas | 10 % | sede y web |
| Go Cuotas hasta 4 | 10 % | sede y web |
| Naranja Plan Z | — | solo sede |
| Naranja 4 cuotas | 5 % | solo sede |
| Visa / Mastercard hasta 5 | 10 % | solo sede |
| Débito automático 4 cuotas | 10 % | solo sede |
| Efectivo 3 cuotas | 15 % | solo sede |

La Platea Celeste anual se paga en sede o por teléfono (Macro 6 sin interés, efectivo con 10 % off, entre otras). La activación por partido se paga en un pago desde el panel de socios.

## Fuentes

| Tema | Fuente |
|---|---|
| Abonos Clausura 2026 | <https://belgrano.com.ar/2026/06/11/abonosclausura2026/> |
| Platea Celeste 2026 | <https://belgrano.com.ar/2025/11/21/plateaceleste2026/> |
| Cuotas y categorías | <https://belgrano.com.ar/2026/11/18/actualizacioncategoriasycuotas/> |
| Ubicaciones del estadio | <https://belgrano.com.ar/ubicaciones-estadio/> |
| Socios y beneficios | <https://belgrano.com.ar/socios/> |
| Panel y alta de socios | <https://socios.belgrano.com.ar/> |
| Activaciones por partido | Publicaciones del club en belgrano.com.ar, partido a partido |
| Traza del barrio | © colaboradores de OpenStreetMap (ODbL) |

## Supuestos a confirmar con el club

| Tema | Qué asume el sitio |
|---|---|
| Abonos, Platea Celeste y fixture 2027 | No estaban publicados: se muestran los últimos valores de 2026. |
| Disponibilidad por sector | **Simulada**: ocupación generada por partido, agrupada en bloques realistas. Requiere integración con el sistema de ventas. |
| Palcos | 30 boxes entre Cuellar Baja y Alta; cantidad y numeración estimadas. Sin precio público: "a consultar". |
| Ubicación de los sectores 101–108 | Distribución estimada sobre la Platea Celeste. |
| Categorías Cadete Mayor/Menor | Equivalencia orientativa con las nuevas categorías Adolescente/Infantil de la cuota. |
| Capacidad por sector | Aproximada a partir de fuentes públicas. |
| Accesos por calle | El club no publica plano de puertas; se sugiere la calle a la que da cada tribuna. |
