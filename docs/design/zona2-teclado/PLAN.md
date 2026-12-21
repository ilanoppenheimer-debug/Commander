# Zona 2 · Teclado y calculadora contextual — plan

**Estado:** propuesto y con las decisiones de Ilan (21 diciembre 2026). **Sin código. En pausa** hasta que Ilan use el diseño nuevo en sesiones reales y se junten las correcciones de la zona 1. Los mockups del teclado y de los paneles se pasan **al empezar la zona 2** (este plan no los reemplaza: manda el mockup en lo visual).

## Qué cubre
Teclado + calculadora contextual (KG → discos; REPS / RPE → fuerza; tocar una carga propuesta llena KG), papelera de la serie en la cabecera del teclado, y que la primera tecla sobre un valor sugerido lo reemplace (el bug «908»).

## Hallazgos (estado del código al cerrar la zona 1)
- **El teclado actual lo comparten las dos vistas.** `CustomNumPad` y sus piezas (`KeypadDisplay`, `KeypadIncrements`, `KeypadGrid`) cuelgan de `useActiveSession().keypad` (`openFor`, `change`, `advance`, `switchField`, `target` con el peso derivado superpuesto). La vista nueva renderiza hoy el mismo `CustomNumPad`. La vista vieja y su golden de teclado deben quedar con **0 diff** → el teclado nuevo es un componente aparte (`CustomNumPadNew`, en `session-new/`) que habla el mismo API del hook.
- **El bug «908».** Al abrir el teclado, `openKeypad` escribe en el store el valor sugerido (p. ej. 90) en cada campo vacío; después `handleDigit` hace `valor actual + dígito` → `'90' + '8'` = `'908'`. El teclado físico tiene la misma lógica y el peso derivado (back/backoff) se muestra como superposición a la que también se le agregan dígitos. Falta saber qué campos eran sugeridos y no los escribió el atleta.
- **Las calculadoras existen como funciones puras, sin UI en el teclado.** Discos: `plateMath.calculatePlates`, `plateDrawing.platesPerSide` (los dibuja `LoadDrawing` con el inventario de Equipo y la barra; `barUnit`, `inventory` y `barWeight` ya están en `ActiveSessionNew`). Fuerza: `strengthMath.computeExercise1RM` (1RM de referencia desde el historial), `calcWorkWeight(1RM, reps, rpe)` (tabla RPE) y `estimate1RM`.
- **Borrar serie** está hoy en la fila de la lista (papelera, `deleteSet` + Deshacer); el teclado no lo tiene.
- **`SecondsNumPad` comparte `KeypadGrid`** con el teclado de peso: parametrizar el grid por tema sin cambiar su comportamiento.

## Decisiones de Ilan
1. **«Tocar una carga llena KG» = tocar una carga propuesta del panel de fuerza.** El **panel de discos es solo lectura**: muestra cómo armar el KG que está escrito (no se toca para armar el peso).
2. **Fuerza = calculadora, sin evaluación.** Muestra el **1RM de referencia** (`computeExercise1RM`) y el **peso para las reps × RPE de esa serie** (`calcWorkWeight`), más **1–2 RPE vecinos**; tocar uno **llena KG**. **No** se compara el 1RM de la serie con el historial: eso es análisis y lo hace el Coach.
3. **La primera tecla reemplaza solo valores sugeridos o derivados** (no un valor que el atleta ya escribió).
4. **Papelera en la cabecera del teclado: borra directo con Deshacer** (como la papelera de la lista).
5. **Implementos sin discos** (mancuerna, máquina, polea, peso corporal): **la franja de discos queda vacía** (sin pila ni peso corporal).

## Cortes (un PR cada uno; el usuario mergea)
Cada corte: tests de paridad contra el teclado actual (mismas escrituras en el store para las mismas teclas), mutaciones, capturas a 390 px (@2x) y CI verde.

**G0 — Golden del teclado actual (solo tests).** Hoy el teclado solo está cubierto por el golden de la sesión activa. Caracterización explícita: dígitos, punto, borrar y borrar largo, ajuste rápido (± chico/grande), cambio de campo, siguiente / siguiente serie, límites 999 / 99 / 10, teclado físico, peso derivado, sugeridos. Mutaciones sobre `CustomNumPad`, `KeypadGrid` y `keypadConfig`.

**G1 — Hook: «la primera tecla reemplaza lo sugerido».**
- `openFor` anota qué campos se autocompletaron con un sugerido o son derivados y lo expone en `keypad` (p. ej. `replaceOnType`). La vista vieja lo ignora → 0 diff.
- `CustomNumPadNew` lo consume: la primera tecla o punto sobre un campo sugerido/derivado lo **reemplaza** (`90` + `8` → `8`) y desde ahí agrega normal. Con teclado físico igual.
- La marca se repone al cambiar de campo o de serie (`advance` / `switchField`) y se limpia al editar. Un valor escrito por el atleta antes **no** se reemplaza.
- El sugerido se sigue escribiendo al abrir, como hoy.

**G2 — `CustomNumPadNew` (tokens nuevos, mismo API).**
- Cabecera con serie, ejercicio y «Anterior».
- **Papelera roja de la serie en la cabecera:** `deleteSet` con su Deshacer, sin confirmación; cierra el teclado (o pasa a la serie que queda). La papelera de la lista se mantiene.
- Ajuste rápido con los incrementos de siempre (configurables) y chips grandes.
- `KeypadGrid` parametrizado por tema, sin tocar el comportamiento ni `SecondsNumPad`.

**G3 — Calculadora contextual (franja bajo el display que cambia con el campo activo).**
- **KG → discos (solo lectura):** los discos por lado del KG escrito, con los colores del dibujo de la tarjeta (`platesPerSide`, inventario y barra de Equipo). Sin cálculo nuevo. Implemento barra, multipower o landmine: discos; si no se puede calcular con exactitud, sin dibujo (nunca inventar). Mancuerna, máquina, polea y peso corporal: franja vacía.
- **REPS / RPE → fuerza (calculadora):** el 1RM de referencia (`computeExercise1RM`), el peso para las reps × RPE de la serie (`calcWorkWeight`) y 1–2 RPE vecinos. **Tocar una carga propuesta escribe ese peso en KG** (vía `change`, igual que teclearlo) y el foco vuelve a KG. Sin 1RM de referencia (sin historial) o con reps/RPE vacíos o fuera de la tabla: sin panel. **Sin comparaciones ni juicios.**

**G4 — Pulido y retiro.** README de la zona 1 → zona 2; retirar del teclado nuevo lo que sobre (p. ej. el evento `keypad-opened/closed` si nadie lo escucha: en la vista nueva no hay burbuja).

## Fuera de alcance
Comparar el 1RM de la serie con el historial (análisis: el Coach). Cambiar datos o schema. Tocar el teclado de la vista vieja. `SecondsNumPad` (solo el grid, por tema).

## Pendiente antes de empezar
Mockups del teclado y de los paneles (Ilan). Uso real del diseño nuevo y lista de correcciones de la zona 1.
