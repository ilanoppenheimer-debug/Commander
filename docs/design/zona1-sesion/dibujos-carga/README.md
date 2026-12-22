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
| Smith (`smith`) | `smith.svg`: dibujo FIJO, igual con cualquier peso (§5) |
| Landmine | Barra corta inclinada con los discos reales en la punta (§5) |
| Banda elástica, otros, o si no se puede calcular | Sin dibujo; número centrado en la tarjeta |

## 3. Siluetas (una por movimiento, no por familia)
Persona en `ic-text`, equipo en `ic-faint`. Push-Ups (también en Paralelas), Decline Push-Ups (también en Paralelas), Dominadas, Muscle-Up, Knee Raises, Leg Raises, Ab Wheel, Crunch Abdominal, Dragon Flag, Nordic Curl, Sissy Squat, Hip Thrust, Sentadilla Búlgara. Se resuelven por variante canónica. Un ejercicio propio de peso corporal no lleva silueta. En la fila plegada, la misma silueta a ~34 px (con o sin lastre).

**22-dic (lámina: `lamina-fondos-dominadas.png`):** Dominadas se rediseña con postes y la cabeza delante de la barra, unida a los hombros; Fondos es nueva (de lado, en paralelas). Dominadas Supinas usa la de Dominadas. En `silueta-fondos.svg` los trazos `#1A1D22` son la separación entre brazo, barra y torso: van en `ic-surface`, el fondo de la tarjeta y de la fila.

## 4. Lastre
- El número grande es «+10» (en la lista sigue «PC+10 × 6 @8», y los textos exportados no cambian).
- **Colgado** (`lastre-colgado-*.svg`): cinturón, cadena por los dos lados y discos de canto. Para lo que se hace colgado: Dominadas, Muscle-Up, Knee Raises, Leg Raises, Fondos, Fondos en Paralelas, Dips, Chin-Ups, Dominadas Supinas.
- **Apoyado** (`lastre-apoyado-*.svg`): discos acostados, apilados sobre una base, el más grande abajo. Para el resto (Push-Ups, etc.).
- **Regla general:** todo ejercicio de peso corporal con lastre usa discos apoyados, incluidos los nuevos y los propios. La única excepción es la lista de colgados (`HUNG_LOAD_NAMES`), comparada sin distinguir mayúsculas ni tildes. Es solo del dibujo: esos nombres no se agregan a la tabla de familias ni al selector. «Push-Ups en Paralelas» no es un fondo: va apoyado.
- Colores de los discos: los de la barra (`plateColor`).
- Los discos muestran el lastre COMPLETO, no la mitad, y se cuentan por unidad, no por pares: +20 es un disco de 20 aunque en Equipo haya solo dos.
- Si el inventario no alcanza para ese lastre exacto: silueta + número, sin discos.

## 5. Smith y landmine (22-dic, lámina: `lamina-smith-landmine.png`)
- **Smith:** `smith.svg` tal cual, sin calcular discos. La barra guiada no tiene un peso estándar, así que un armado calculado podría ser falso. Los discos del dibujo van en `ic-text`, sin colores reales. En la fila plegada, el mismo dibujo a ~34 px.
- **Landmine:** el peso anotado son **solo los discos** (sin la barra), todos en un extremo. `landmine-20/45/77_5.svg` son la referencia de los trazos.
  - Se calculan como el lastre: peso completo, por unidad y no por pares (`platesForLoad`). Sin restar `barWeight`.
  - Colores de `plateColor`. El más grande, más cerca del pivote.
  - La barra se alarga lo justo para los discos. Si no caben en 138 px, se comprime solo el ancho de los discos.
  - Sin peso o inventario que no alcanza: barra sin discos + número. En la fila plegada: barra con un disco genérico a ~34 px.
- **Nombre:** «Multipower» pasa a «Smith» en toda la app y en los textos exportados (`· smith`). El id guardado ya es `smith`: no cambia ningún dato. Los textos exportados son un contrato: va con el Contrato v1.8.8.
