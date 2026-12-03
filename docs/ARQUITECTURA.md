# Arquitectura

[← Volver al README](../README.md)

El proyecto es una aplicación **React + TypeScript** con un **servidor Node** liviano en el mismo repositorio. En desarrollo la API se monta dentro de Vite; en producción un único proceso sirve el sitio compilado y la API en el mismo dominio.

## Vista general

```mermaid
flowchart TB
  subgraph Cliente["Navegador"]
    Router["router.ts<br/>rutas por hash"] --> App["App.tsx"]
    App --> Site["src/site/*<br/>páginas del club"]
    App --> Stadium["src/ui/* + src/three/*<br/>estadio 3D"]
    Stadium <--> Store[("useTicketStore<br/>zustand")]
    Store --> Pricing["src/data/pricing.ts"]
    Pricing --> Club["src/data/club.ts<br/>datos publicados por el club"]
  end
  subgraph Servidor["Node (server/)"]
    API["api.ts"] --> Quote["pricing.ts<br/>mismo código"]
    API --> DB[("db.ts<br/>server-data/db.json")]
    API --> MPc["mp.ts"]
    API --> Mail["mail.ts"]
  end
  Site & Stadium -- "fetch /api/*" --> API
  MPc <--> MP["Mercado Pago"]
  Mail --> Resend["Resend"]
```

**Una sola fuente de verdad para los precios.** `src/data/pricing.ts` se importa desde el navegador (para mostrar) y desde el servidor (para cobrar). El servidor nunca acepta un monto que venga del cliente: recibe *qué* se quiere comprar y recalcula el total.

## Frontend

### Rutas

Las rutas usan el *hash* (`#/…`), así el sitio funciona en cualquier hosting estático sin configurar reescrituras.

| Ruta | Página |
|---|---|
| `#/` | Portada con el estadio 3D de fondo |
| `#/estadio` | Estadio 3D interactivo y compra |
| `#/noticias`, `#/noticias/<id>` | Noticias en vivo desde belgrano.com.ar |
| `#/futbol/<masculino\|femenino\|fixture\|formativas\|escuelas>` | Planteles y fixture |
| `#/club/<historia\|autoridades\|instalaciones\|comunidad\|contacto>` | Institucional |
| `#/polideportivo` | Actividades del polideportivo |
| `#/socios/<experiencias\|filiales\|panel>` | Cuotas, beneficios, alta |
| `#/pago/<orden>` | Estado de una compra y entradas con QR |
| `#/mi-cuenta` | Compras, entradas y débito del usuario |
| `#/suscripcion/<ok\|error>` | Retorno del alta de débito automático |

### Escena 3D y páginas

`App.tsx` mantiene **un único `<Canvas>`** montado: se ve de fondo en la portada y a pantalla completa en `#/estadio`. Cuando el usuario navega a una página de contenido o baja por la portada, la escena se **pausa** (`active=false`) para no gastar batería.

### Estado de la compra

`src/store/useTicketStore.ts` guarda todo lo que el usuario va eligiendo. La compra avanza por **fases**:

```mermaid
stateDiagram-v2
  [*] --> overview
  overview --> stand: toca una tribuna
  stand --> overview: Todos los sectores
  stand --> seat: Ver vista
  seat --> stand: Volver
  stand --> checkout: Continuar
  seat --> checkout: Comprar
  checkout --> ticket: pago aprobado
  ticket --> overview: nueva compra
```

| Campo | Qué guarda |
|---|---|
| `mode` | `partido` (activación), `abono` o `socio` (cuota social) |
| `matchId` | partido elegido |
| `sectorId` | tribuna elegida |
| `people` | personas, con categoría y butaca si la tribuna es numerada |
| `family` | si aplica el grupo familiar |
| `ambience`, `crowd`, `view` | noche/día, lleno/vacío, punto de vista |

### Datos

| Archivo | Contenido |
|---|---|
| `src/data/club.ts` | Precios, abonos, cuotas, partidos, beneficios, formas de pago. Cada bloque cita su fuente. |
| `src/data/stadium.ts` | Planta del estadio y definición de cada tribuna: tipo de ubicación, filas, bloques, capacidad. |
| `src/data/pricing.ts` | Reglas de precio, disponibilidad simulada, armado del pedido (`quote`). |
| `src/data/info.ts` | Textos institucionales, autoridades, calles de acceso. |
| `src/data/web.json` | Planteles, fixture, filiales, videos (generado por `scripts/relevar.py`). |
| `src/data/barrio.json` | Calles y manzanas del barrio Alberdi (OpenStreetMap). |

## Backend

Un único módulo, `server/api.ts`, atiende todo `/api/*` con `node:http` puro, sin frameworks.

| Módulo | Responsabilidad |
|---|---|
| `api.ts` | Rutas, validación, límites de pedidos, emisión de entradas, sesiones |
| `mp.ts` | Cliente de Mercado Pago: preferencias, suscripciones, consulta de pagos, firma de webhooks |
| `db.ts` | Órdenes en `server-data/db.json`, butacas tomadas, idempotencia de avisos |
| `mail.ts` | Plantillas y envío por Resend (o bandeja local) |
| `demo.ts` | Simulador de checkout para el modo demo |
| `prod.ts` | Servidor de producción: archivos estáticos + API |

### Endpoints

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/health` | Chequeo de vida |
| GET | `/api/pay/config` | Indica si se cobra con Mercado Pago o con el simulador |
| POST | `/api/pay/checkout` | Crea la orden y devuelve la URL de pago |
| GET | `/api/pay/return` | Retorno desde Mercado Pago: verifica el pago real y redirige a `#/pago/<orden>` |
| POST | `/api/mp/webhook` | Avisos de Mercado Pago (firma `x-signature`) |
| GET | `/api/demo/pay` | Simulador de checkout (solo sin credenciales) |
| POST | `/api/auth/link` | Envía el link de acceso a Mi cuenta |
| GET | `/api/auth/verify` | Valida el link y abre la sesión (cookie `HttpOnly`) |
| POST | `/api/auth/logout` | Cierra la sesión |
| GET | `/api/me` | Compras y entradas del usuario |
| POST | `/api/newsletter`, GET `/api/newsletter/confirm` | Alta con doble opt-in |
| GET | `/api/tickets/verify` | Valida un QR (público) |
| POST | `/api/tickets/checkin` | Marca el ingreso (requiere `x-staff-key`) |
| GET | `/api/dev/outbox` | Emails enviados en desarrollo (solo sin Resend y fuera de producción) |

### Flujo de pago

```mermaid
sequenceDiagram
  actor H as Hincha
  participant W as Sitio
  participant A as API
  participant M as Mercado Pago
  H->>W: elige tribuna, personas y forma de pago
  W->>A: POST /api/pay/checkout (qué compra, no cuánto)
  A->>A: quote() recalcula el total y valida butacas
  A->>M: crea preferencia (o suscripción para el débito)
  M-->>A: init_point
  A-->>W: URL de pago
  W->>M: redirige al checkout
  H->>M: paga
  M-->>A: webhook firmado (x-signature)
  A->>M: consulta el pago real
  A->>A: monto y moneda coinciden → approved, emite entradas con QR
  A-->>H: email con entradas
  M->>A: retorno /api/pay/return
  A-->>W: redirige a #/pago/orden
```

## Seguridad

| Riesgo | Cómo se resuelve |
|---|---|
| Manipular el precio desde el navegador | El servidor recalcula todo con `quote()`; el pago aprobado se compara contra el total de la orden (±$1 y moneda ARS). |
| Retornos falsos (`?status=approved`) | El retorno consulta el pago a Mercado Pago; nunca se confía en los parámetros de la URL. |
| Avisos falsos al webhook | Firma `x-signature` verificada con `MP_WEBHOOK_SECRET` y comparación en tiempo constante. |
| Avisos repetidos | Idempotencia por tipo, id y acción (`db.seenOnce`). |
| Doble venta de una butaca | Las butacas de órdenes pendientes quedan retenidas 30 minutos; aprobadas, para siempre. |
| QR falsificados | Entradas firmadas con HMAC (`TICKET_SECRET`); el check-in exige `x-staff-key`. |
| Robo de cuenta | Login sin contraseña: link de un solo uso que vence a los 20 minutos; sesión en cookie `HttpOnly; SameSite=Lax`. |
| Abuso de formularios | Límite de pedidos por IP y tamaño máximo de cuerpo (32 KB). |
| HTML de noticias externas | Saneado con DOMPurify antes de mostrarlo. |
| Secretos | Solo en `.env` del servidor (excluido de git). El navegador nunca ve el token de Mercado Pago. |

## Decisiones de diseño

- **Sin framework de servidor.** La API es chica; `node:http` evita dependencias y se monta igual en Vite y en producción.
- **Archivo JSON como base de datos.** Suficiente para la propuesta y fácil de inspeccionar. `db.ts` aísla el acceso para reemplazarlo por Postgres/Supabase sin tocar el resto (ver [Hoja de ruta](HOJA-DE-RUTA.md)).
- **Rutas por hash.** Deploy en cualquier hosting sin configuración.
- **Estadio generado por código, no un modelo importado.** Pesa poco, se ajusta cambiando números y cada butaca sabe a qué sector, fila y número corresponde (ver [Estadio 3D](ESTADIO-3D.md)).
