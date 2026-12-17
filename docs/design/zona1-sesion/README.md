# Fase 3 · Zona 1 — Sesión activa (diseño nuevo)

**v1.1 · 16 diciembre 2026** (aclaraciones tras Z1-A). Fuente: decisiones del rediseño (proyecto de la app, `IRON_COMMANDER_REDISENO.md` v1.5) y mockups validados a ojo en el gym el 14-dic. Las imágenes (`png/`) y el HTML de cada mockup están en esta carpeta; el HTML trae medidas y colores exactos (390 px de ancho = teléfono).

> Los mockups usan números de ejemplo. Donde un mockup y este texto no coincidan, manda este texto.

## Principios
- **Datos, no análisis.** Sin marcas de PR, sin "subiste/bajaste", sin comparar con el plan.
- **Volt `#C8F031` es el único color de acción y avance:** HECHA, barra de avance de la sesión, serie actual (barra a la izquierda), chincheta de nota fija. Lo seleccionado va en blanco. Texto sobre volt: `#101215`.
- **Escala de intensidad solo donde aporta, nunca sola:** tipo de serie **T rojo** (`int-red`), **B azul** (`int-blue`), **W gris contorno**. RPE sin color. Grupo muscular y nombres en gris.
- **Cifras y nombres de ejercicio en `font-cond`** (Barlow Condensed 800). Texto corrido en `system-ui`.
- **Nada flota sobre el contenido** (cuando llegue el descanso nuevo, ver "Fuera de la zona 1").
- **Menos texto** (`docs/IRON_COMMANDER_VOCABULARIO_UI.md`). Toques ≥ 44 px. Un pulgar, manos sudadas.

## Pantalla (ver `png/HoySesion.png`, `png/AppSesionCompleta.png`)
**Cabecera:** nombre de la sesión (gris, mayúsculas espaciadas) · cronómetro de la sesión al centro (`font-cond`) · botón **Finalizar** con contorno (abre el cierre actual). Debajo, **barra de avance** en volt = series hechas / series totales.

**Plan del Coach:** una fila plegada arriba con resumen de una línea (lo que hoy es "Plan del Coach ▸").

**Sesión plegable:** solo el ejercicio en curso está abierto; los demás son filas compactas (nombre + resumen de su serie: `18,25 × 10`). Tocar una fila compacta la abre (y pliega la anterior). Ejercicio en curso = el que tiene la próxima serie sin hacer según el orden de la sesión; propón la regla exacta.

**Tarjeta del ejercicio abierto:**
- Nombre grande (`font-cond`, mayúsculas) · ícono de **cadena** (superset) · **⋯**.
- Línea gris "Barra · 5:00 · Principal" (implemento · descanso · tipo); tocarla abre lo que hoy editan los pickers. Chips chicos **Coach ▸** y **Objetivo ▸** (mismo contenido que hoy).
- **Serie actual en grande:** dibujo de la carga a la izquierda + peso enorme (sin peso numérico, la cifra grande son las reps) + `× reps @rpe` + insignia del tipo (T/B/W).
  - Dibujo según implemento: barra/multipower/landmine → discos por lado con los colores reales (25 rojo, 20 azul, 15 amarillo, 10 verde, 5 blanco; los chicos con el color de su par grande), calculados con la lógica de placas existente y el inventario de Equipo. Mancuernas → mancuerna. Máquina/polea → pila de placas. Peso corporal → por ahora sin dibujo (siluetas: después). Si algo no se puede calcular, sin dibujo; nunca inventar.
- **HECHA** (volt, ancho completo): marca la serie actual con sus valores (mismo camino que el ✓ de hoy: `completeSet`, con su descanso y placeholders) y pasa a la siguiente. Si hay que cambiar algo: tocar la serie → teclado → ✓ (guarda y cierra, no completa) → HECHA. Una serie hecha se desmarca tocando su ✓.
- **Lista de series**, sin círculos por fila: hechas en gris con ✓; la actual resaltada con barra volt a la izquierda; próximas tenues. Cada fila: insignia de tipo (T rojo, B azul; W, D y A en gris contorno), `peso × reps @rpe` (`font-cond`), ícono de nota (blanco si tiene nota; el texto queda escondido y se ve al tocarlo).
- Pie de la tarjeta: **+ Serie** (contorno punteado) y **Finalizar ejercicio** (contorno).

**Superset en curso (`png/HoySuperset.png`):** una tarjeta "DUETO / TRÍO · ronda N de M" con cadena y ⋯; arriba el ejercicio que toca (letra A/B/C + nombre + peso grande); **HECHA · SIGUE B**; debajo **una fila por ejercicio** con sus series en línea (hecha con ✓, la actual subrayada en volt, próximas tenues). Abajo, "Descanso al terminar C · 1:30". El descanso sigue corriendo solo tras el último del grupo (regla actual).

"+ Agregar al superset" del mockup **no** va en la zona 1 (superset como unidad, Fase 4).

**Pie de la sesión:** **+ Ejercicio** (agrega al final, como hoy) y **Ordenar**.

**⋯ del ejercicio (`png/HoyMenu.png`, hoja que sube):** **Nota del ejercicio** (el mockup dice "de la sesión": error del mockup) · Reemplazar ejercicio · Implemento, descanso y tipo · **Borrar ejercicio** (rojo). Sin "Mover" (va en Ordenar).

**Borrar serie:** obligatorio que exista. Diseño: papelera roja en la cabecera del teclado de esa serie. Como el teclado es la zona 2, en la zona 1 propón dónde queda mientras tanto (puede seguir como hoy).

## Qué entra en la zona 1 (vista sobre `useActiveSession`, sin cambios de datos)
Cabecera, avance, plan del Coach, plegado, tarjeta abierta, serie actual con dibujo, HECHA, lista de series, notas por serie a un toque, + Serie, Finalizar ejercicio, superset en curso, + Ejercicio, Ordenar (con `moveExercise` tal como existe hoy), ⋯ como hoja, cadena con el comportamiento actual de `toggleSuperset`.

## Fuera de la zona 1 (cada uno con su plan)
- **Teclado + calculadora contextual** (`png/` no incluido): zona 2. En la zona 1 se usa el teclado actual.
- **Descanso nuevo** (`png/AppDescanso.png`, `png/NavDescanso.png`): fila dentro del ejercicio + hoja + ícono de reloj en la barra inferior; solo cuenta regresiva, sin "Cambiar". Toca `AdvancedTimer`, que está montado en App y es compartido: **corte propio con plan** al terminar la zona 1. Mientras tanto, el descanso actual funciona igual sobre la vista nueva.
- **Cierre de sesión** (hoja con dos estados): zona 3. En la zona 1, Finalizar abre el cierre actual.
- **Frentes de datos (Fase 4):** nota fija (`png/HoyNotaFija.png`; la chincheta no se muestra hasta que exista el dato), superset como unidad en Ordenar y la hoja de cadena Unir / Separar (`png/HoyMover.png`, `png/HoyUnir.png`, `png/HoySeparar.png`), finalizar ejercicio automático, kg/lb por ejercicio.
- **Serie por tiempo en pantalla completa:** falta mockup; `TimedSetRow` se reusa tal cual.

## Decisiones tomadas para la zona 1
- Solo Barlow Condensed 800 (los 600 del mockup salen en 800); no se aloja otro peso.
- Mientras el teclado no tenga la papelera (zona 2), cada fila lleva un 🗑 tenue.
- La cabecera y la barra inferior de la app siguen del diseño viejo hasta su zona.
- **Una sola columna**, centrada con ancho máximo, también en tablet/escritorio (la app se usa en el teléfono).
- Modales y pickers compartidos se reusan sin tocar, aunque se vean del diseño viejo.
- Paridad con la vista vieja: mismo store, eventos de descanso, avisos y llamadas para las mismas acciones (test de paridad).
