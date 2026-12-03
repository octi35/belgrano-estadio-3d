# Hoja de ruta

[← Volver al README](../README.md)

## Visión

Llevar la experiencia de ir al Gigante al sitio del club en tres etapas:

1. **Estadio fiel.** Que el hincha reconozca su tribuna, su lugar y su vista.
2. **Decidir mejor.** Que sepa qué le conviene (activar, abonarse, asociarse) con los valores reales.
3. **Sitio oficial.** Que la propuesta pueda reemplazar a la web actual, integrada con los sistemas del club.

## Estado actual

### ✅ Hecho

**Estadio 3D**
- Réplica del Estadio Julio César Villagra con todas las tribunas, la doble bandeja de Cuellar, palcos y la Platea Celeste
- Barrio Alberdi con la traza real, río, Costanera y accesos por calle
- Vistas TV, Tribuna, Cancha y Aérea; noche y día; lleno y vacío
- Público, banderas, carteles LED, torres, pantalla y jugadores
- Vista en primera persona desde cualquier butaca

**Venta**
- Entradas por partido, abonos semestrales y Platea Celeste anual con precios publicados
- Ubicación libre o butaca numerada según la tribuna
- Grupo familiar en las tribunas donde aplica
- Comparador partido a partido contra abono
- Cuota social en un pago o con débito automático

**Pagos y cuentas**
- Mercado Pago Checkout Pro y suscripciones, con webhooks firmados
- Precio recalculado en el servidor y butacas retenidas durante el pago
- Entradas con QR firmado, verificación y check-in
- Mi cuenta con link mágico por email y emails transaccionales

**Sitio**
- Portada, noticias en vivo, fútbol, club, polideportivo y socios
- Fixture exportable a calendario
- 23 pruebas de UX automatizadas, con accesibilidad WCAG 2 A/AA

### 🔜 Para salir a producción

| Prioridad | Tarea | Por qué |
|:---:|---|---|
| Alta | **Integración con el padrón de socios** | Validar número de socio y cuota al día antes de vender abonos y activaciones. |
| Alta | **Disponibilidad real** | Hoy la ocupación es simulada; conectar con el sistema de ventas del club. |
| Alta | **Base de datos persistente** (Postgres / Supabase) | Reemplazar `server-data/db.json` manteniendo la interfaz de `server/db.ts`. |
| Alta | **Autorización de marca** | Uso del escudo y las marcas del club en un sitio público. |
| Media | **Panel de administración** | Cargar partidos, cupos y precios sin tocar código; ver ventas; gestionar control de acceso. |
| Media | **App de control de acceso** | Pantalla para el personal que lea QR con la cámara del celular. |
| Media | **Temporada 2027** | Cargar abonos, Platea Celeste y fixture cuando el club los publique. |

### 💡 Ideas a futuro

- Transferencia de entradas entre socios.
- Mapa de calor de tribunas con más demanda para el club.
- Recorrido virtual de "Vivo el Gigante" para la tienda de experiencias.
- Versión en inglés para hinchas del exterior.
- Carnet digital del socio en la billetera del celular.
