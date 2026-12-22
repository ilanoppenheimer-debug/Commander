# Zona 1 · Serie actual grande y dibujos de carga

Aprobado por Ilan el 22-dic (lámina: `lamina.png`, tarjetas a 323 px = teléfono de 360 px). Los SVG de `svg/` son los trazos exactos: portarlos, no redibujarlos. Manda este texto.

Solo diseño nuevo, series de PESO/REPS (tarjeta suelta y de superset). Las series de tiempo siguen con el cronómetro.

## 1. Disposición
- Dos zonas: dibujo a la izquierda, centrado en una caja de ~138×146 px; a la derecha (flex-1, ~149 px) el número y las reps, centrados.
- Número (`font-cond`) según largo: ≤2 caracteres 118 px · 3 → 108 · 4-5 → 82 · más largo → el que quepa. **Nunca se sale de su zona**: probar 255, 102,5, 21,75, 122,25, +17,5 y +12,25.
- Debajo, una línea: insignia T/B/W/D/A + «× reps» (38 px) + «@rpe» (27 px). Sin peso: el número grande son las reps y debajo «reps @rpe».
- Mismos toques y `aria-label` que hoy.

## 2. Dibujo según implemento
| Implemento | Dibujo |
|---|---|
| Barra | Discos por lado a escala 1,4. Si no caben, se comprime solo el ANCHO, no la altura. |
| Mancuerna | ~134 px de ancho |
| Máquina / polea | Pila de ~118 px (barras de 19 px, separación 6) |
| Pesa rusa | `pesa-rusa.svg` (rellena), ~136 px. Reemplaza el dibujo de `KettlebellIcon`, también en el botón central. |
| Peso corporal **sin** lastre | Silueta del movimiento (§3) |
| Peso corporal **con** lastre | Discos del lastre (§4), sin persona |
| Otros, o si no se puede calcular | Sin dibujo; número centrado en la tarjeta |

## 3. Siluetas (una por movimiento, no por familia)
Persona en `ic-text`, equipo en `ic-faint`. Push-Ups (también en Paralelas), Decline Push-Ups (también en Paralelas), Dominadas, Muscle-Up, Knee Raises, Leg Raises, Ab Wheel, Crunch Abdominal, Dragon Flag, Nordic Curl, Sissy Squat, Hip Thrust, Sentadilla Búlgara. Se resuelven por variante canónica. Un ejercicio propio de peso corporal no lleva silueta. En la fila plegada, la misma silueta a ~34 px (con o sin lastre).

## 4. Lastre
- El número grande es «+10» (en la lista sigue «PC+10 × 6 @8», y los textos exportados no cambian).
- **Colgado** (`lastre-colgado-*.svg`): cinturón, cadena por los dos lados y discos de canto. Para lo que se hace colgado: Dominadas, Muscle-Up, Knee Raises, Leg Raises.
- **Apoyado** (`lastre-apoyado-*.svg`): discos acostados, apilados sobre una base, el más grande abajo. Para el resto (Push-Ups, etc.).
- Colores de los discos: los de la barra (`plateColor`).
- Los discos muestran el lastre COMPLETO, no la mitad, y se cuentan por unidad, no por pares: +20 es un disco de 20 aunque en Equipo haya solo dos.
- Si el inventario no alcanza para ese lastre exacto: silueta + número, sin discos.
