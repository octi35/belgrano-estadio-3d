# Despliegue y configuración

[← Volver al README](../README.md)

## Modos de funcionamiento

| Modo | Cuándo | Qué pasa |
|---|---|---|
| **Demo** | Sin `MP_ACCESS_TOKEN` | Un simulador reemplaza al checkout (aprobar / pendiente / rechazar). No se cobra nada. Los emails quedan en `server-data/outbox/`. |
| **Pruebas** | Credenciales de prueba de Mercado Pago y `MP_SANDBOX=1` | Checkout real de Mercado Pago en modo sandbox, con tarjetas de prueba. |
| **Producción** | Credenciales productivas, `MP_SANDBOX` vacío, dominio con https | Cobros reales, webhooks y emails reales. |

## Variables de entorno

Copiar `.env.example` como `.env` y completar. **`.env` nunca se sube al repositorio** (está en `.gitignore`).

| Variable | Obligatoria en producción | Para qué |
|---|:---:|---|
| `MP_ACCESS_TOKEN` | ✓ | Token privado de Mercado Pago (*Tus integraciones › Credenciales*). Solo vive en el servidor. |
| `MP_PUBLIC_KEY` | | Clave pública de Mercado Pago |
| `MP_WEBHOOK_SECRET` | ✓ | Clave secreta de webhooks, para validar `x-signature` |
| `MP_SANDBOX` | | `1` abre el checkout de pruebas |
| `MP_STATEMENT` | | Texto en el resumen de la tarjeta (por defecto `CA BELGRANO`) |
| `PUBLIC_URL` | ✓ | URL pública con https (retornos y webhooks) |
| `TICKET_SECRET` | ✓ | Clave larga y aleatoria para firmar los QR |
| `SESSION_SECRET` | ✓ | Clave larga y aleatoria para las sesiones de Mi cuenta |
| `STAFF_KEY` | ✓ | Clave del personal de control de acceso |
| `RESEND_API_KEY` | ✓ | Envío de emails |
| `MAIL_FROM` | ✓ | Remitente, con dominio verificado en Resend |
| `PORT` | | Puerto del servidor (3000 por defecto) |

Para generar claves aleatorias:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Producción

```bash
npm ci
npm run build   # chequea tipos y genera dist/ (sitio) y dist-server/ (API)
npm start       # sirve sitio + API en el puerto PORT
```

Un solo proceso Node sirve los archivos estáticos (con caché larga para `assets/`) y la API en el mismo dominio. Funciona en cualquier servicio que ejecute Node 22.9 o superior (Railway, Render, Fly.io, una VM o un contenedor), detrás de un proxy con https.

> [!WARNING]
> Las órdenes se guardan en `server-data/db.json`. En un servicio con disco efímero se pierden al reiniciar. Para producción real hay que montar un volumen persistente o, mejor, reemplazar `server/db.ts` por una base de datos (ver [Hoja de ruta](HOJA-DE-RUTA.md)).

## Mercado Pago

1. Crear una aplicación en *Tus integraciones* (producto **Checkout Pro**).
2. Empezar con las **credenciales de prueba** y `MP_SANDBOX=1`.
3. En *Webhooks*, configurar la URL `https://<dominio>/api/mp/webhook` con los eventos **Pagos** y **Planes y suscripciones**. Copiar la clave secreta en `MP_WEBHOOK_SECRET`.
4. Probar una compra aprobada, una rechazada y un alta de débito automático.
5. Cambiar a credenciales productivas y vaciar `MP_SANDBOX`.

Qué se usa:

- **Checkout Pro** (preferencias) para entradas y abonos, con vencimiento de 30 minutos.
- **Suscripciones (preapproval)** para la cuota social con débito automático.
- **Webhooks** para enterarse de pagos y cambios de suscripción.

## Emails (Resend)

1. Crear una cuenta en Resend y verificar el dominio del club (registros **SPF** y **DKIM**).
2. Completar `RESEND_API_KEY` y `MAIL_FROM`.

Emails que envía el sitio: link de acceso a Mi cuenta, entradas al aprobarse el pago, alta del débito automático y confirmación de newsletter.

## Control de acceso

Cada entrada lleva un QR con el formato `CAB1:<código>:<firma>`, firmado con `TICKET_SECRET`.

| Endpoint | Uso |
|---|---|
| `GET /api/tickets/verify?q=<qr>` | Dice si la entrada es válida y si ya ingresó |
| `POST /api/tickets/checkin` con header `x-staff-key` | Marca el ingreso; una segunda lectura avisa "Ya ingresó" |

## Checklist antes de salir

- [ ] Autorización del club para usar nombre, escudo y marcas
- [ ] Credenciales productivas de Mercado Pago y webhook configurado
- [ ] `TICKET_SECRET`, `SESSION_SECRET` y `STAFF_KEY` generados y guardados en un gestor de secretos
- [ ] Dominio con https y `PUBLIC_URL` correcto
- [ ] Dominio verificado en Resend
- [ ] Base de datos persistente en lugar de `db.json`
- [ ] Integración con el padrón de socios
- [ ] Precios y partidos de la temporada vigente en `src/data/club.ts`
- [ ] `npm run test:ux` en verde contra el entorno de pruebas
