# Zona 2 · Teclado y calculadora contextual — plan

**Estado: terminado** (G0 a G4: PR #202, #204, #205, #206, #207 y el de limpieza). Aprobado por Ilan el 22 diciembre 2026. Mockups en esta carpeta: `teclado`, `teclado-discos` y `teclado-fuerza` (`.png` y `.html`, a 390 px). **En lo visual manda el mockup; en el comportamiento, este texto.** Probar también a 360 px.

## Qué cubre
Teclado + calculadora contextual (KG → discos; REPS / RPE → fuerza; tocar una carga propuesta llena KG), papelera de la serie en la cabecera del teclado, y que la primera tecla sobre un valor sugerido lo reemplace (el bug «908»).

## Hallazgos (estado del código al cerrar la zona 1)
- **El teclado actual lo comparten las dos vistas.** `CustomNumPad` y sus piezas (`KeypadDisplay`, `KeypadIncrements`, `KeypadGrid`) cuelgan de `useActiveSession().keypad` (`openFor`, `change`, `advance`, `switchField`, `target` con el peso derivado superpuesto). La vista nueva renderiza hoy el mismo `CustomNumPad`. La vista vieja y su golden de teclado deben quedar con **0 diff** → el teclado nuevo es un componente aparte (`CustomNumPadNew`, en `session-new/`) que habla el mismo API del hook.
- **El bug «908».** Al abrir el teclado, `openKeypad` escribe en el store el valor sugerido (p. ej. 90) en cada campo vacío; después `handleDigit` hace `valor actual + dígito` → `'90' + '8'` = `'908'`. El teclado físico tiene la misma lógica y el peso derivado (back/backoff) se muestra como superposición a la que también se le agregan dígitos. Falta saber qué campos eran sugeridos y no los escribió el atleta.
- **Las calculadoras existen como funciones puras, sin UI en el teclado.** Discos: `plateMath.calculatePlates`, `plateDrawing.platesPerSide` (los dibuja `LoadDrawing` con el inventario de Equipo y la barra; `barUnit`, `inventory` y `barWeight` ya están en `ActiveSessionNew`). Fuerza: `strengthMath.computeExercise1RM` (1RM de referencia desde el historial), `calcWorkWeight(1RM, reps, rpe)` (tabla RPE) y `estimate1RM`.
- **Borrar serie** está hoy en la fila de la lista (papelera, `deleteSet` + Deshacer); el teclado no lo tiene.
- **`SecondsNumPad` comparte `KeypadGrid`** con el teclado de peso: parametrizar el grid por tema sin cambiar su comportamiento.

## Decisiones de Ilan
1. **«Tocar una carga llena KG» = tocar una carga propuesta del panel de fuerza.** El **panel de discos muestra cómo armar el KG que está escrito**: no se toca para armar el peso. Lo único que se toca son los **chips del inventario**, para apagar un disco que no está libre en el gym (decisión 7).
2. **Fuerza = calculadora, sin evaluación.** Muestra el **1RM de referencia** (`computeExercise1RM`) y el **peso para las reps × RPE de esa serie** (`calcWorkWeight`), en una **tabla de 5 repeticiones con selector @7 / @8 / @9** (decisión 8); tocar una carga **llena KG** y solo KG. **No** se compara el 1RM de la serie con el historial: eso es análisis y lo hace el Coach.
3. **La primera tecla reemplaza solo valores sugeridos o derivados** (no un valor que el atleta ya escribió).
4. **Papelera en la cabecera del teclado: borra directo con Deshacer** (como la papelera de la lista).
5. **Implementos sin discos** (mancuerna, máquina, polea, peso corporal): **sin ícono de calculadora en KG** (no hay nada que mostrar).
6. **El panel se abre a pedido.** El campo activo lleva un ícono de calculadora en su esquina: gris con el panel cerrado, volt con el panel abierto. El panel sale arriba de los números; el teclado sigue visible y editable. Cerrado por defecto. Si queda abierto y se cambia de campo, cambia el contenido (discos ↔ fuerza).
7. **Apagar discos.** Tocar un chip lo apaga (tachado, borde punteado) y recalcula con el resto; tocarlo otra vez lo enciende. Es temporal: vive en memoria mientras dura la sesión y **no escribe en el inventario de Equipo**. Si con lo que queda no se arma el peso exacto: sin dibujo y el texto «No se arma con estos discos».
8. **Tabla de fuerza.** Repeticiones 1–5 si la serie es de 3 o menos; si es de más, las 5 centradas en las reps de la serie (8 → 6 a 10), con tope 12. El RPE elegido al abrir es el de la serie si es 7, 8 o 9; si no, @8. Los pesos se redondean al paso de Equipo del implemento.

## Cortes (un PR cada uno; el usuario mergea)
Cada corte: tests de paridad contra el teclado actual (mismas escrituras en el store para las mismas teclas), mutaciones, capturas a 390 px (@2x) y CI verde.

**G0 — Golden del teclado actual (solo tests).** Hoy el teclado solo está cubierto por el golden de la sesión activa. Caracterización explícita: dígitos, punto, borrar y borrar largo, ajuste rápido (± chico/grande), cambio de campo, siguiente / siguiente serie, límites 999 / 99 / 10, teclado físico, peso derivado, sugeridos. Mutaciones sobre `CustomNumPad`, `KeypadGrid` y `keypadConfig`.

**G1 — Hook: «la primera tecla reemplaza lo sugerido».**
- `openFor` anota qué campos se autocompletaron con un sugerido y el hook expone en `keypad.replaceOnType` esos y el peso derivado a la vista. La vista vieja lo ignora → 0 diff.
- **La marca vive en memoria** hasta que el atleta escriba en ese campo; sobrevive a cerrar y reabrir el teclado. No se guarda en Dexie (al recargar la app se pierde).
- **HECHA cuenta como aceptar el valor:** borra las marcas de esa serie.
- La serie se identifica por su id; sin id, por posición (se corre al borrar y deshacer). Sustituir el ejercicio olvida sus marcas. La marca guarda el valor: si la casilla ya no lo tiene, no cuenta.
- **Avanzar** (`keypad.advanceWithSuggestions`, solo el teclado nuevo): la serie a la que se llega recibe sugeridos y marca. Sin HECHA queda al finalizar igual que hoy una serie abierta y no marcada. `advance` no cambia.
- El sugerido se sigue escribiendo al abrir, como hoy.
- `CustomNumPadNew` lo consume (G2): la primera tecla o punto sobre un campo marcado lo **reemplaza** (`90` + `8` → `8`) y desde ahí agrega normal. Con teclado físico igual.

**G2 — `CustomNumPadNew` (tokens nuevos, mismo API).**
- Cabecera con serie, ejercicio y «Anterior».
- **Papelera roja de la serie en la cabecera:** `deleteSet` con su Deshacer, sin confirmación; cierra el teclado (o pasa a la serie que queda). La papelera de la lista se mantiene.
- Ajuste rápido con los incrementos de siempre y chips grandes. **Lo elegido en el selector se guarda** en el mismo lugar que Ajustes → Teclado, por implemento (sin almacén nuevo).
- «Siguiente» usa `advanceWithSuggestions`.
- **Errores del teclado actual que el nuevo corrige** (la vista vieja no cambia):
  - «05» pasa a «5»; «0.5» se puede escribir.
  - Máximo 2 decimales en KG y 1 en RPE. Un valor anterior con más decimales no se recorta si nadie lo edita.
  - Con el selector de incrementos abierto, el teclado físico no escribe; Escape cierra solo el selector.
- `KeypadGrid` parametrizado por tema, sin tocar el comportamiento ni `SecondsNumPad`.

**G3 — Calculadora contextual (panel que se abre con el ícono del campo activo; decisiones 6 a 8).** Puede ir en dos PR: G3a discos, G3b fuerza.
- **KG → discos:** dibujo de la barra, armado por lado («20 · 20 · 5», «por lado · barra 20») y chips del inventario. Con `platesPerSide`; los discos apagados se quitan del inventario que se le pasa. Sin cálculo nuevo.
  - Barra: discos por lado. Landmine: discos en un solo extremo, sin restar la barra (como en la tarjeta). Smith, mancuerna, máquina, polea, kettlebell, banda y peso corporal: sin ícono.
  - Si no se puede calcular con exactitud, sin dibujo (nunca inventar).
- **REPS / RPE → fuerza:** el 1RM de referencia del historial (`computeExercise1RM`), nunca el de la serie que se está escribiendo, y la tabla de cargas (`calcWorkWeight`). **Tocar una carga escribe ese peso en KG** (vía `change`, igual que teclearlo) y el foco vuelve a KG. Sin 1RM de referencia, o implemento sin 1RM comparable (`isComparable1RMEquipment`): sin ícono. **Sin comparaciones ni juicios.**

**G4 — Pulido y retiro.** README de la zona 1 → zona 2; retirar del teclado nuevo lo que sobre (p. ej. el evento `keypad-opened/closed` si nadie lo escucha: en la vista nueva no hay burbuja).
- Hecho: el teclado nuevo ya no emite `keypad-opened/closed`. Su único oyente es la burbuja del descanso, que con el diseño nuevo no se monta. El teclado de la vista vieja los sigue emitiendo.

## Fuera de alcance
Comparar el 1RM de la serie con el historial (análisis: el Coach). Cambiar datos o schema. Tocar el teclado de la vista vieja. `SecondsNumPad` (solo el grid, por tema).

## Pendiente
KG / LB en la etiqueta del campo: frente de datos aparte (Fase 4). No va en esta zona.
