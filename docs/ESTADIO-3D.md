# Estadio 3D

[← Volver al README](../README.md)

El Gigante de Alberdi **no es un modelo importado**: se genera por código a partir de números (planta, perfiles de grada, bloques, bocas de acceso). Eso permite:

- ajustar una medida y ver el cambio al instante,
- que cada butaca sepa a qué **sector, fila y número** corresponde,
- un peso muy bajo para la web (sin archivos `.glb` pesados).

<img src="img/estadio-dia.jpg" alt="Estadio de día y vacío" width="100%" />

## Sistema de coordenadas

| Eje | Sentido |
|---|---|
| Origen | Centro de la cancha |
| **+X** | Este: calle Hualfín, tribuna Cuellar |
| **−X** | Oeste: Arturo Orgaz, Platea Heredia y Platea Celeste |
| **−Z** | Norte: Costanera y río Suquía, Popular Pirata |
| **+Z** | Sur: Preferencial Escuti |
| **Y** | Arriba |
| Unidad | Metros |

## Perímetro

Las tribunas se apoyan sobre un rectángulo alrededor de la cancha (`RING` en `src/data/stadium.ts`). Una posición a lo largo del perímetro es un número **`s` entre 0 y 8**:

```
              Norte · Popular (s 0–1)
        ┌──────────────────────────────┐
  codo  │                              │  esquina NE
  NO    │                              │  (abierta, s 1–2)
 (7–8)  │                              │
        │                              │
 Oeste  │            CANCHA            │  Este
Heredia │           105 × 68           │  Cuellar
 (6–7)  │                              │  (2–3)
        │                              │
  codo  │                              │  esquina SE
  SO    │                              │  (abierta, s 3–4)
 (5–6)  └──────────────────────────────┘
              Sur · Preferencial (s 4–5)
```

`ringPoint(s, d)` en `src/three/ring.ts` devuelve el punto del perímetro en la posición `s`, desplazado `d` metros hacia afuera. Con eso se arma todo lo demás. Las funciones `westS`, `eastS`, `northS` y `southS` convierten una coordenada del mundo en una `s`.

## Cómo se construye una tribuna

1. **Perfil de grada** (`Tier`): distancia y altura de la primera fila, profundidad y alzada de cada escalón, pasillos longitudinales y, en bandejas altas, el frente que cuelga.
2. **Loft**: el perfil se barre a lo largo del perímetro entre `s0` y `s1` (`loftProfile`) y forma los escalones de hormigón.
3. **Butacas**: `layoutSeats(sector)` reparte butacas por fila respetando pasillos y **bocas de acceso** (vomitorios). Se dibujan con un `InstancedMesh`: miles de butacas en una sola llamada de dibujo, cada una con su color.
4. **Popular**: sin butacas, escalones de cemento para estar de pie.
5. **Palcos y Platea Celeste**: butacas premium con geometría propia.

Cada tribuna se declara en `SECTORS` (`src/data/stadium.ts`) con su tipo de ubicación (`standing`, `general` o `numbered`), filas, bloques, capacidad, color y textos.

## Estados de las butacas

En la vista de tribuna, el shader de las butacas se modifica para que **brillen** según su estado:

| Estado | Color |
|---|---|
| Libre | naranja |
| Ocupada | gris azulado apagado |
| Elegida | blanco brillante |
| Bajo el mouse | amarillo |

Para que sea fácil acertar, `pickSeat` elige la **butaca libre más cercana** al punto tocado (dentro de 1,4 m), así un click en un pasillo o en una ocupada igual funciona.

## Cámaras

`CameraRig` (`src/three/Scene.tsx`) usa `CameraControls` con transiciones suaves:

| Momento | Cámara |
|---|---|
| Vista general | Cuatro puntos de vista: **TV**, **Tribuna**, **Cancha** y **Aérea**. La portada usa siempre la aérea. |
| Tribuna | De frente al sector, a la altura del campo, siempre dentro de la cancha para no atravesar la tribuna de enfrente. |
| Butaca | Ojo 1,25 m por encima de la butaca elegida, mirando al centro. Solo se puede girar (primera persona). |
| Calle | Al tocar una calle del barrio, encuadra el acceso. |

El encuadre se corre para que el panel no tape la tribuna: hacia la derecha en escritorio y hacia arriba en celular, donde además se abre el campo de visión (56° en vez de 38°).

## Ambiente

`src/three/mood.ts` interpola cuadro a cuadro dos valores:

- **`mood`**: 0 en la vista general (techos transparentes para ver las tribunas), 1 dentro del estadio.
- **`day`**: 0 de noche con las torres encendidas, 1 de tarde con sol.

`Atmosphere.tsx` arma el cielo (resplandor urbano de noche, nubes de tarde) y las luces.

## Módulos

| Archivo | Qué dibuja |
|---|---|
| `Stands.tsx` | Gradas, butacas, selección y colores por estado |
| `ring.ts` | Geometría base: perímetro, perfiles, loft, reparto de butacas |
| `seatGeometry.ts` | Butaca plástica estándar y premium |
| `Crowd.tsx` | Público: personas mínimas (~45 triángulos) instanciadas, con colores de ropa |
| `Field.tsx` | Cancha, líneas, arcos, carteles LED animados, trapos, banderas, alambrados |
| `Exterior.tsx` | Fachadas, cabinas de prensa, estructura de Cuellar, torres de luz, pantalla |
| `City.tsx` | Barrio Alberdi con la traza de OpenStreetMap, río, árboles, edificios |
| `Players.tsx` | Jugadores con la camiseta |
| `Atmosphere.tsx` | Cielo, luces, día/noche |
| `textures.ts` | Texturas dibujadas en canvas: murales, escudo, pantalla, anunciantes (`SPONSORS`) |
| `Scene.tsx` | `Canvas`, cámaras, posprocesado |

## Rendimiento

- **Instanciado** de butacas y público: decenas de miles de objetos en pocas llamadas de dibujo.
- **Pausa** del render (`frameloop="never"`) cuando la escena no está a la vista.
- **`PerformanceMonitor`**: si los cuadros por segundo caen, baja la resolución de render (`dpr`) automáticamente.
- Resolución máxima limitada a 1,6× para pantallas de alta densidad.
- Posprocesado: oclusión ambiental (N8AO a media resolución), bloom para luces y LED, SMAA y viñeta.

## Ajustar medidas

| Para cambiar… | Tocar |
|---|---|
| Distancia de las tribunas a la cancha, codos | `RING` en `src/data/stadium.ts` |
| Filas, alturas, pasillos de una tribuna | su `tier` y `rows` en `SECTORS` |
| Dónde empieza y termina un sector | `blocks` (`s0`, `s1`, `row0`, `row1`) |
| Bocas de acceso | `vomits` |
| Encuadres de cámara | `CameraRig` en `src/three/Scene.tsx` |

Con `npm run dev`, en la consola del navegador quedan disponibles `window.__store` (estado) y `window.__cam` (cámara) para probar encuadres.

## Fuentes para la geometría

La planta se calibró con la cancha (105 × 68 m) como escala sobre fotos cenitales, las fotos de dron publicadas por el club (2025 y abril de 2026), Google Maps y el contorno del estadio en OpenStreetMap. El club no publica planos con medidas por tribuna, así que la geometría es una **aproximación fiel**, no un plano de obra.
