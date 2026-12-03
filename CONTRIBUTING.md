# Guía para colaborar

Gracias por sumarte. Esta guía explica cómo trabajar en el proyecto.

## Preparar el entorno

```bash
npm install
npm run dev
```

Requiere Node.js 22.9 o superior. Sin `.env` el sitio corre completo en modo demo.

## Antes de abrir un pull request

```bash
npm run build      # chequeo de tipos + build
npm run test:ux    # con npm run dev corriendo y Chrome instalado
```

La integración continua corre el build en cada push y pull request.

## Convenciones

- **TypeScript estricto.** Sin `any` salvo en los bordes (JSON externo).
- **Textos en español rioplatense**, con voseo: "Elegí tu tribuna", "Mirá la cancha".
- **Datos del club en un solo lugar.** Precios, abonos, cuotas y partidos van en `src/data/club.ts`, con el link a la publicación oficial. Nunca escribir un precio dentro de un componente.
- **El servidor manda en los precios.** Cualquier regla nueva de precio va en `src/data/pricing.ts`, que comparten el sitio y la API.
- **3D por código.** Las medidas del estadio van en `src/data/stadium.ts`; la geometría, en `src/three/`. Mantener el sistema de coordenadas descripto en [docs/ESTADIO-3D.md](docs/ESTADIO-3D.md).
- **Accesibilidad.** Todo control con texto o `aria-label`, foco visible y contraste AA.
- **Secretos fuera del código.** Solo en `.env` (nunca se sube).

## Commits

Mensajes cortos, en presente, que digan qué cambia para el usuario:

```
Agrega el abono Apertura 2027
Corrige el encuadre de la Popular en celular
```

## Reportar un problema

Abrí un *issue* con:

1. qué esperabas que pasara,
2. qué pasó,
3. pasos para reproducirlo, navegador y dispositivo,
4. una captura si es visual.
