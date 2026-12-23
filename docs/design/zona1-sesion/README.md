# Fase 3 · Zona 1 — Sesión activa (diseño nuevo)

**v1.2 · 17 diciembre 2026** (lo decidido en Z1-B a Z1-E; ver «Cambios de la v1.2» al final).

> **Teclado:** desde la zona 2, «Diseño nuevo» usa su propio teclado con calculadora contextual. Manda `../zona2-teclado/PLAN.md`. Fuente: decisiones del rediseño (proyecto de la app, `IRON_COMMANDER_REDISENO.md` v1.5) y mockups validados a ojo en el gym el 14-dic. Las imágenes (`png/`) y el HTML de cada mockup están en esta carpeta; el HTML trae medidas y colores exactos (390 px de ancho = teléfono).

> Los mockups usan números de ejemplo. Donde un mockup y este texto no coincidan, manda este texto.

## Principios
- **Datos, no análisis.** Sin marcas de PR, sin "subiste/bajaste", sin comparar con el plan.
- **Volt `#C8F031` es el único color de acción y avance:** HECHA, barra de avance de la sesión, serie actual (barra a la izquierda), chincheta de nota fija. Lo seleccionado va en blanco. Texto sobre volt: `#101215`.
- **Escala de intensidad solo donde aporta, nunca sola:** tipo de serie **T rojo** (`int-red`), **B azul** (`int-blue`), **W gris contorno**. RPE sin color. Grupo muscular y nombres en gris.
- **Cifras y nombres de ejercicio en `font-cond`** (Barlow Condensed 800). Texto corrido en `system-ui`.
- **Nada flota sobre el contenido** (cuando llegue el descanso nuevo, ver "Fuera de la zona 1").
- **Menos texto** (`docs/IRON_COMMANDER_VOCABULARIO_UI.md`). Toques ≥ 44 px. Un pulgar, manos sudadas.

## Pantalla (ver `png/HoySesion.png`, `png/AppSesionCompleta.png`)
**Cabecera (pegada arriba, sticky):** nombre de la sesión (gris, mayúsculas espaciadas; debajo, en gris tenue, solo el nombre del **bloque activo**, p. ej. «Bloque 3A», y **nada** si no hay bloque) · cronómetro de la sesión (`font-cond`) · **⋯** · botón **Finalizar** con contorno (abre el cierre actual). Debajo, **barra de avance** en volt = series hechas / series totales. Ocupa su lugar en el flujo: no tapa la primera tarjeta al cargar. La cabecera vieja de la app se esconde durante la sesión y la vista va de borde a borde con fondo `ic-bg`; la barra inferior queda.
- **⋯ de la sesión** (hoja): **Ordenar ejercicios** · **Ajustes**.

**Plan del Coach:** una fila plegada arriba con resumen de una línea (lo que hoy es "Plan del Coach ▸").

**Sesión plegable:** solo el ejercicio en curso está abierto; los demás son filas compactas (nombre + resumen de su serie: `18,25 × 10`). Tocar una fila compacta la abre (y pliega la anterior). Ejercicio en curso = el que tiene la próxima serie sin hacer según el orden de la sesión; propón la regla exacta.

**Tarjeta del ejercicio abierto:**
- Nombre grande (`font-cond`, mayúsculas) · ícono de **cadena** (superset) · **⋯**.
- Línea gris "Barra · 5:00 · Principal" (implemento · descanso · tipo; **sin tipo no se escribe «Sin tipo»**: queda «Barra · 5:00»); tocarla abre la hoja «Implemento, descanso y tipo» (el **descanso es un stepper** −30 / +30 con el tiempo grande al centro, piso 0:15, techo 10:00; tocar el número abre el teclado de segundos). Chips chicos **Coach ▸** y **Objetivo ▸** (mismo contenido que hoy).
- **Serie actual en grande:** dibujo de la carga a la izquierda + peso enorme (sin peso numérico, la cifra grande son las reps) + `× reps @rpe` + insignia del tipo (T/B/W).
  - Dibujo según implemento: barra/multipower/landmine → discos por lado con los colores reales (25 rojo, 20 azul, 15 amarillo, 10 verde, 5 blanco; los chicos con el color de su par grande), calculados con la lógica de placas existente y el inventario de Equipo. Mancuernas → mancuerna. Máquina/polea → pila de placas. Peso corporal → por ahora sin dibujo (siluetas: después). Si algo no se puede calcular, sin dibujo; nunca inventar.
- La cifra grande va **siempre en blanco** (sugerida o escrita: HECHA registra lo que se ve). Con la serie vacía (sin peso, reps ni sugerido) es una raya tenue y **HECHA va deshabilitado** (gris, sin volt) hasta que haya datos o un sugerido.
- **HECHA** (volt, ancho completo): marca la serie actual con sus valores (mismo camino que el ✓ de hoy: `completeSet`, con su descanso y placeholders) y pasa a la siguiente. Si hay que cambiar algo: tocar la serie → teclado → ✓ (guarda y cierra, no completa) → HECHA. Una serie hecha se desmarca tocando su ✓.
- **Lista de series**, sin círculos por fila: hechas en gris con ✓; la actual resaltada con barra volt a la izquierda; próximas tenues. Cada fila: insignia de tipo (T rojo, B azul; W, D y A en gris contorno), `peso × reps @rpe` (`font-cond`), ícono de nota (blanco si tiene nota; el texto queda escondido y se ve al tocarlo).
- Pie de la tarjeta: **+ Serie** (contorno punteado) y **Finalizar ejercicio** (contorno).

**Superset en curso (`png/HoySuperset.png`):** una tarjeta "DUETO / TRÍO · ronda N de M" con cadena y ⋯; arriba el ejercicio que toca (letra A/B/C + nombre + peso grande); **HECHA · SIGUE B**; debajo **una fila por ejercicio** con sus series en línea (hecha con ✓, la actual subrayada en volt, próximas tenues). Abajo, "Descanso al terminar C · 1:30". El descanso sigue corriendo solo tras el último del grupo (regla actual).
- **Tocar la fila de un miembro abre una HOJA** (como el ⋯) con su nombre, sus series en lista (tipo, valores, nota, papelera) y **+ Serie**. La tarjeta del grupo no cambia (encabezado, HECHA · SIGUE y filas quedan donde están). **No existe «abrir suelto»**: un miembro nunca sale del grupo.
- **⋯ del grupo**: además de lo del ejercicio que toca, **Unir el siguiente** (suma al grupo el ejercicio de justo debajo del último miembro; solo si está libre).
- Un grupo con un ejercicio **por tiempo** muestra sus miembros de a uno hasta el mockup de las series por tiempo.

"+ Agregar al superset" del mockup **no** va en la zona 1 (superset como unidad, Fase 4).

**Pie de la sesión:** solo **+ Ejercicio** (agrega al final, como hoy). **Ordenar** está en el ⋯ de la cabecera. Cuando **todas las series están hechas (avance 100 %)** aparece al final de la lista **FINALIZAR SESIÓN**, grande y en volt (mismo cierre que Finalizar de arriba); antes no se muestra.

**⋯ del ejercicio (`png/HoyMenu.png`, hoja que sube):** **Nota del ejercicio** (el mockup dice "de la sesión": error del mockup) · Reemplazar ejercicio · Implemento, descanso y tipo · **Borrar ejercicio** (rojo). Sin "Mover" (va en Ordenar).

**Borrar serie:** obligatorio que exista. Diseño: papelera roja en la cabecera del teclado de esa serie. Está en el teclado (zona 2); la papelera de la fila se mantiene.

## Qué entra en la zona 1 (vista sobre `useActiveSession`, sin cambios de datos)
Cabecera, avance, plan del Coach, plegado, tarjeta abierta, serie actual con dibujo, HECHA, lista de series, notas por serie a un toque, + Serie, Finalizar ejercicio, superset en curso, + Ejercicio, Ordenar (con `moveExercise` tal como existe hoy), ⋯ como hoja, cadena con el comportamiento actual de `toggleSuperset`.

## Fuera de la zona 1 (cada uno con su plan)
- **Teclado + calculadora contextual:** zona 2, ya implementada (`../zona2-teclado/PLAN.md`). La vista actual conserva su teclado.
- **Descanso nuevo** (`png/AppDescanso.png`; implementado en Z1-D2, ver «Descanso nuevo (Z1-D2)» abajo): fila dentro del ejercicio + hoja + el tiempo en la pestaña de la sesión; solo cuenta regresiva, sin «Cambiar», sin pausa, sin atajos. Con el interruptor apagado, la burbuja de siempre.
- **Cierre de sesión** (hoja con dos estados): zona 3. En la zona 1, Finalizar abre el cierre actual.
- **Frentes de datos (Fase 4):** nota fija (`png/HoyNotaFija.png`; la chincheta no se muestra hasta que exista el dato), superset como unidad en Ordenar y la hoja de cadena Unir / Separar (`png/HoyMover.png`, `png/HoyUnir.png`, `png/HoySeparar.png`), finalizar ejercicio automático, kg/lb por ejercicio.
- **Serie por tiempo en pantalla completa:** falta mockup; `TimedSetRow` se reusa tal cual.

## Decisiones tomadas para la zona 1
- Solo Barlow Condensed 800 (los 600 del mockup salen en 800); no se aloja otro peso.
- Cada fila lleva un 🗑 tenue (además de la papelera del teclado).
- La barra inferior de la app sigue del diseño viejo hasta su zona (la cabecera vieja se esconde durante la sesión).
- **Una sola columna**, centrada con ancho máximo, también en tablet/escritorio (la app se usa en el teléfono).
- Modales y pickers compartidos se reusan sin tocar, aunque se vean del diseño viejo.
- Paridad con la vista vieja: mismo store, eventos de descanso, avisos y llamadas para las mismas acciones (test de paridad).

## Cambios de la v1.2 (respecto de la v1.1)
- **Cabecera pegada arriba** con nombre/bloque, reloj, ⋯ y Finalizar; **el engranaje pasó al ⋯** (hoja con Ordenar ejercicios y Ajustes). Bloque: solo el nombre; sin bloque, nada (se fue «Modo libre · crear bloque»: los bloques los maneja el Coach).
- **De borde a borde** con fondo `ic-bg`, sin la cabecera vieja de la app durante la sesión.
- **FINALIZAR SESIÓN** grande en volt al 100 % de avance; el pie queda solo con **+ Ejercicio**.
- **Superset:** tocar un miembro abre su hoja de series (sin «abrir suelto»); **Unir el siguiente** en el ⋯ del grupo; descanso al terminar el último del grupo.
- **Descanso:** stepper ±30 (piso 0:15, techo 10:00) con teclado de segundos.
- **Hoja «Implemento, descanso y tipo» con chips (Z1-G1):** implemento (solo los que ofrece la variante; si no ofrece ninguno, todos), tipo (Principal · Secundario · Accesorio · Aislamiento · Acondicionamiento; tocar el activo lo deja sin tipo), medición (Reps · Tiempo) y, con medición = tiempo, compañero (Dificultad · FC). Un toque, sin selectores; el elegido lleva borde blanco; mismas escrituras de metadata por el hook.
- **Serie actual:** cifra siempre blanca; serie vacía → raya tenue y HECHA deshabilitado. Línea gris sin «Sin tipo».
- **Dibujo de la carga:** solo barra dibuja discos (un único peso de barra en Equipo); lo no definido por el diseño (1,25 y 0,25 kg, libras) va en gris.
- **Pendiente:** serie por tiempo en pantalla completa (mockup por llegar; hasta entonces `TimedSetRow` tal cual).


## Descanso nuevo (Z1-D2)
Con el «Diseño nuevo» encendido **no se dibuja la burbuja** (apagado, la burbuja y su hoja son idénticas a antes). Lo lee todo de **una sola instancia** (`useRestTimer`, elevada a un contexto en App: `RestTimerContext`); no hay temporizador libre.
- **Fila bajo HECHA** (tarjeta abierta, también la de superset y la de tiempo): «Descanso · 1:42» en volt + una barra fina que se vacía. Solo mientras corre el descanso; tocarla abre la hoja. Sin «Sigue: …» (eso lo dice HECHA · SIGUE).
- **Hoja** (`AppDescanso`): «Descanso · Sentadilla» y ✕, el tiempo grande en volt (rojo en los últimos 10 s), la barra, **−15 / +15** y **TERMINAR DESCANSO**. Sin pausa, sin atajos, sin «Cambiar». Al terminar el descanso (o saltarlo desde el PiP) la hoja se cierra y no reaparece sola.
- **Barra inferior:** no es un 5º botón. Mientras corre el descanso, el ícono de la pestaña de la sesión (Rutinas) muestra el tiempo en volt («1:42»). **Tocarlo en la sesión abre la hoja; desde otra pestaña te lleva a la sesión** (si no, no habría cómo volver a ella mientras corre). Sin descanso, el ícono normal.
- **Alerta de fin** a pantalla completa: mismo texto y comportamiento (alarma igual; «terminó hace…» pasados 5 s; APAGAR o tocarla), con los tokens nuevos (fondo volt, botón oscuro) en lugar del ámbar.
- **PiP y modo «Completo»: idénticos.** El evento `start-rest-timer` sigue despachándose síncrono desde el toque de HECHA y `startBackground` se llama dentro de ese mismo toque (el gesto que necesitan `audio.play()` y `requestPictureInPicture()`); la hoja no demora nada.

### Descanso nuevo · D3 (sin tarjeta con HECHA, PiP, limpieza)
- **Nunca el descanso solo en la barra.** Si la tarjeta abierta no lleva HECHA (todo hecho; o se abrió a mano un ejercicio o grupo ya terminado), la fila «Descanso · 1:42» va igual en la pantalla, **sobre «FINALIZAR SESIÓN»** (todo hecho) o **al final de la lista, antes de «+ Ejercicio»**, con su propia superficie y abriendo la misma hoja. Con una tarjeta con HECHA la fila va en ella y no se duplica.
- **PiP del descanso con el interruptor encendido:** mismo canvas, solo colores y fuente: fondo ic-bg, tiempo en volt (el rojo de la intensidad en los últimos 10 s), barra volt y **Barlow Condensed 800** en los números; al terminar, fondo volt con tinta oscura. Apagado, el dibujo es exactamente el de siempre. No se tocó cómo se abre / cierra la ventana ni el audio (ni la imagen de la notificación del modo «Completo»).
- **Limpieza:** las hojas de la vista nueva dejan de avisar a la burbuja (`keypad-opened/closed`): con el diseño nuevo ya no hay burbuja que esconder.
