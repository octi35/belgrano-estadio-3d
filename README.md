<div align="center">

<img src="public/escudo.png" alt="Escudo del Club Atlético Belgrano" width="96" />

# Club Atlético Belgrano · Estadio 3D y venta de entradas

**Una propuesta de sitio para el Pirata: recorrer el Gigante de Alberdi en 3D, ver la cancha desde tu lugar y sacar tu entrada, abono o cuota social en pocos pasos.**

![React](https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r169-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![Mercado Pago](https://img.shields.io/badge/Mercado%20Pago-Checkout%20Pro-00b1ea)
![Estado](https://img.shields.io/badge/estado-propuesta-5ab4e5)
[![CI](https://github.com/octi35/belgrano-estadio-3d/actions/workflows/ci.yml/badge.svg)](https://github.com/octi35/belgrano-estadio-3d/actions/workflows/ci.yml)

[Qué resuelve](#qué-resuelve) · [Recorrido](#recorrido-del-usuario) · [Funciones](#funciones) · [Cómo correrlo](#cómo-correrlo) · [Arquitectura](#arquitectura) · [Documentación](#documentación) · [Hoja de ruta](#hoja-de-ruta)

<img src="docs/img/home.jpg" alt="Portada del sitio con el estadio 3D de fondo" width="100%" />

</div>

> [!NOTE]
> **Concepto de diseño, no oficial.** Este proyecto es una propuesta presentada al Club Atlético Belgrano. Todos los precios, abonos y cuotas son los **publicados por el club** en belgrano.com.ar y socios.belgrano.com.ar (relevados el 25/11/2026). Sin credenciales de Mercado Pago los pagos son simulados y no se cobra nada.

---

## Qué resuelve

Hoy la información para ir a la cancha está repartida entre noticias, el panel de socios y las redes. El hincha tiene que averiguar por su cuenta en qué tribuna puede estar, si tiene asiento fijo, cuánto cuesta cada opción y por qué calle entra.

Esta propuesta lo junta todo en un solo lugar, alrededor de algo que cualquier hincha entiende: **el estadio**.

| Para el hincha | Para el club |
|---|---|
| Ve el Gigante en 3D y elige la tribuna tocándola. | Una vidriera moderna, a la altura de los clubes grandes del mundo. |
| Sabe si su lugar es **ubicación libre** o **butaca numerada**. | Menos consultas repetidas: la respuesta está en la pantalla. |
| Mira la cancha **desde su butaca** antes de pagar. | Más abonos y Platea Celeste vendidos online, con Mercado Pago. |
| Compara *activar partido a partido* contra *abonarse* con su caso real. | Control de acceso con QR firmado y validación en la puerta. |
| Recibe sus entradas por email y las tiene siempre en **Mi cuenta**. | Datos de un solo archivo: si cambia un precio, se cambia en un lugar. |

## Recorrido del usuario

| 1. Vista general | 2. Elegir tribuna |
|---|---|
| <img src="docs/img/estadio-general.jpg" alt="Vista aérea del estadio de noche" /> | <img src="docs/img/tribuna-cuellar.jpg" alt="Cuellar Alta, ubicación libre, con precios por categoría" /> |
| El estadio en noche de partido, con el barrio Alberdi alrededor. Pasando el mouse, cada sector se ilumina y muestra precio y disponibilidad. | La cámara vuela hasta quedar de frente a la tribuna. En **ubicación libre** se elige cantidad y categoría de cada persona. |

| 3. Butaca numerada | 4. Vista desde tu lugar |
|---|---|
| <img src="docs/img/tribuna-superceleste.jpg" alt="Súper Celeste con butacas libres en naranja" /> | <img src="docs/img/vista-butaca.jpg" alt="Vista en primera persona desde la butaca" /> |
| En la Platea Celeste se ven las butacas libres (naranja) y ocupadas, y se elige fila y número. | Vista en primera persona desde la butaca elegida. Se arrastra para mirar alrededor y se compra desde ahí. |

| 5. ¿Qué te conviene? | 6. En el celular |
|---|---|
| <img src="docs/img/comparador.jpg" alt="Comparador entre activar por partido y abonarse" /> | <img src="docs/img/celular-tribuna.jpg" alt="Vista de tribuna en el celular" width="260" /> |
| Comparador con los valores publicados: a partir de cuántos partidos rinde el abono en cada tribuna. | Todo el recorrido funciona en el teléfono, con panel inferior y controles táctiles. |

<details>
<summary><b>Más capturas</b> (vista TV, de día y sin público, página de socios)</summary>

<img src="docs/img/estadio-tv.jpg" alt="Vista de transmisión" />
<img src="docs/img/estadio-dia.jpg" alt="Estadio de día y vacío, con murales y butacas" />
<img src="docs/img/socios.jpg" alt="Página de socios" />

</details>

## Funciones

### Estadio 3D
- **Réplica del Estadio Julio César Villagra** generada por código: Popular Pirata, Preferencial Escuti, Cuellar Alta y Baja (doble bandeja), Palcos, Platea Heredia y Platea Celeste. Medidas calibradas con fotos de dron, Google Maps y el contorno de OpenStreetMap.
- **Cuatro puntos de vista** (TV, Tribuna, Cancha, Aérea), **Noche / Día** y **Lleno / Vacío** (vacío muestra murales, butacas y las letras C.A.B.).
- **Barrio Alberdi real** alrededor: calles de OpenStreetMap, el río Suquía, la Costanera. Tocando una calle se ve qué tribunas tienen acceso por ahí.
- Público, banderas, trapos, carteles LED animados, torres de luz, pantalla y jugadores con la camiseta.
- Rinde fluido: butacas y público en `InstancedMesh`, la escena se pausa cuando no se ve y se adapta a celulares.

### Venta
- **Entrada por partido** (activación para socios, con cupo y fechas publicadas).
- **Abonos** semestrales (Popular, Preferencial, Cuellar Alta/Baja, Heredia) y anuales (Platea Celeste: Lateral, Central, Súper Celeste).
- **Regla de ubicación por tribuna**: ubicación libre o butaca numerada, tal como funciona en el Gigante.
- **Grupo familiar**: el titular paga el valor Mayor y cada integrante adicional el 50 % de su categoría, solo donde el club lo ofrece (Heredia, Preferencial y Cuellar Alta).
- **Cuota social** en un pago o con **débito automático** (suscripción de Mercado Pago).
- Formas de pago tal como las publica el club; las que solo existen en sede se muestran como "en sede".

### Pagos y entradas
- **Mercado Pago Checkout Pro**. El precio **siempre lo calcula el servidor**: el navegador nunca define cuánto se cobra.
- Butacas retenidas 30 minutos mientras se paga, para que nadie compre la misma.
- **Webhook** con verificación de firma `x-signature`. El retorno consulta el pago real a Mercado Pago, nunca confía en la URL.
- **Entradas con QR firmado (HMAC)**, endpoint de verificación y de *check-in* para el personal de acceso.

### Sitio del club
- Portada, **Noticias** en vivo desde la API pública de belgrano.com.ar (saneadas con DOMPurify), Fútbol (planteles, fixture con exportación a calendario `.ics`), El Club, Polideportivo y Socios.
- **Mi cuenta** sin contraseña: link mágico por email, con compras, entradas y estado del débito.
- **Emails transaccionales** (Resend): acceso, entradas aprobadas, alta del débito y newsletter con doble opt-in.

### Calidad
- TypeScript estricto en todo el proyecto.
- **23 pruebas de UX automatizadas** que recorren el sitio como un usuario, en PC y celular, incluida accesibilidad **WCAG 2 A/AA** con axe-core.
- CI en GitHub Actions: chequeo de tipos y build en cada push.

## Cómo correrlo

Requisitos: **Node.js 22.9 o superior** (usa `--env-file-if-exists`) y npm.

```bash
npm install
npm run dev
```

Abrí <http://localhost:5173>. Sin configurar nada, el sitio funciona completo en **modo demo**: un simulador reemplaza al checkout (aprobar, dejar pendiente o rechazar) y los emails quedan en `server-data/outbox/`, visibles en `/api/dev/outbox`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Sitio + API en modo desarrollo (Vite) |
| `npm run build` | Chequea tipos y genera `dist/` (sitio) y `dist-server/` (API) |
| `npm start` | Sirve el build de producción en el puerto `PORT` (3000 por defecto) |
| `npm run test:ux` | Corre las 23 pruebas de UX/UI contra el sitio en marcha (requiere Chrome) |
| `python scripts/relevar.py` | Actualiza planteles, fixture, filiales y videos desde la web del club |

Para cobrar de verdad, ver **[Despliegue y configuración](docs/DESPLIEGUE.md)**.

## Arquitectura

```mermaid
flowchart LR
  subgraph Navegador
    UI[Sitio React<br/>rutas por hash] --> Store[(Estado<br/>zustand)]
    Store --> Scene[Estadio 3D<br/>three.js + R3F]
    UI --> Pricing[Reglas de precio<br/>src/data/pricing.ts]
  end
  subgraph Servidor Node
    API[API /api/*] --> Pricing2[Mismas reglas<br/>recalculadas]
    API --> DB[(Órdenes<br/>server-data/db.json)]
    API --> Mail[Emails<br/>Resend]
  end
  UI -- checkout --> API
  API -- preferencia / suscripción --> MP[Mercado Pago]
  MP -- webhook firmado --> API
  UI -- noticias --> WP[API pública<br/>belgrano.com.ar]
```

| Capa | Tecnología |
|---|---|
| Interfaz | React 18, TypeScript, Tailwind CSS 4 |
| 3D | three.js, @react-three/fiber, @react-three/drei, postprocessing (bloom, viñeta) |
| Estado | zustand |
| Servidor | Node.js (`node:http`), montado dentro de Vite en desarrollo |
| Pagos | Mercado Pago: Checkout Pro, suscripciones (preapproval), webhooks |
| Emails | Resend (con bandeja local cuando no hay clave) |
| Pruebas | Playwright + axe-core |

Detalle completo en **[Arquitectura](docs/ARQUITECTURA.md)** y **[Estadio 3D](docs/ESTADIO-3D.md)**.

### Estructura

```
├── public/              escudo y favicon
├── src/
│   ├── data/            todo lo que publica el club: precios, abonos, cuotas, partidos, tribunas
│   ├── three/           escena 3D: gradas, butacas, público, cancha, exterior, barrio, cámaras
│   ├── ui/              interfaz del estadio: panel, barra superior, checkout, comparador
│   ├── site/            páginas del sitio, router, Mi cuenta, pagos
│   └── store/           estado de la compra (fase, tribuna, personas, butacas)
├── server/              API: pagos, webhooks, órdenes, emails, entradas
├── tests/               pruebas de UX/UI automatizadas
├── scripts/             relevamiento de datos públicos del club
└── docs/                documentación y capturas
```

## Documentación

| Documento | Contenido |
|---|---|
| [Arquitectura](docs/ARQUITECTURA.md) | Capas, rutas, flujo de compra, API, seguridad |
| [Estadio 3D](docs/ESTADIO-3D.md) | Cómo se modela el Gigante, cámaras, rendimiento, cómo ajustar medidas |
| [Reglas del club y fuentes](docs/REGLAS-Y-FUENTES.md) | Ubicación por tribuna, abonos, grupo familiar, prioridades, fuentes y supuestos |
| [Despliegue y configuración](docs/DESPLIEGUE.md) | Variables de entorno, Mercado Pago, emails, producción, control de acceso |
| [Hoja de ruta](docs/HOJA-DE-RUTA.md) | Qué está hecho y qué falta para salir a producción |
| [Guía para colaborar](CONTRIBUTING.md) | Convenciones de código y cómo proponer cambios |

## Dónde editar

| Qué | Archivo |
|---|---|
| **Precios, abonos, cuotas, partidos, beneficios, formas de pago, tabla comparativa** | `src/data/club.ts` |
| Tribunas, tipo de ubicación y textos de cada sector | `src/data/stadium.ts` |
| Cálculo de precios (lo usan el sitio y el servidor) | `src/data/pricing.ts` |
| Textos institucionales, autoridades, polideportivo, calles | `src/data/info.ts` |
| Planteles, fixture, filiales, videos | `src/data/web.json` (se actualiza con `scripts/relevar.py`) |
| Anunciantes de los carteles LED | `SPONSORS` en `src/three/textures.ts` |
| Cámaras (vista general, tribuna, butaca) | `src/three/Scene.tsx` |

## Hoja de ruta

- [x] Estadio 3D fiel al Gigante, con vistas, día/noche y lleno/vacío
- [x] Venta de entradas, abonos y Platea Celeste con las reglas del club
- [x] Comparador partido a partido contra abono
- [x] Mercado Pago, QR firmado, Mi cuenta y emails
- [x] Sitio institucional completo (noticias, fútbol, club, socios)
- [ ] Integración con el padrón de socios (validar número y cuota al día)
- [ ] Panel de administración (cupos, partidos, precios, control de acceso)
- [ ] Base de datos de producción (Postgres/Supabase)

Ver el detalle en **[Hoja de ruta](docs/HOJA-DE-RUTA.md)**.

## Aviso legal

Propuesta independiente y **no oficial**, presentada al Club Atlético Belgrano. El nombre, el escudo, los colores y las denominaciones de las tribunas pertenecen al **Club Atlético Belgrano** y se usan solo para ilustrar la propuesta; publicarlos requiere su autorización. Los anunciantes de los carteles son ilustrativos. La traza del barrio es de © colaboradores de OpenStreetMap (licencia ODbL). Ver [LICENSE](LICENSE).
