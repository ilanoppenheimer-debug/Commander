# Zona 5 — Flujo con el Coach

**Estado: implementado** (cortes F1 a F4; lo que quedó distinto está marcado «Quedó así»). Aprobado por Ilan (23 diciembre 2026). Mockup: `flujo-coach.png` / `flujo-coach.html` (7 estados, 360 px). En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el viejo, 0 diff.

**Idea:** de la rutina copiada a la sesión en dos toques: PEGAR RUTINA → INICIAR. Lo demás aparece solo si hace falta. Menos texto: los avisos existen solo cuando hay algo que avisar.

## 1. Pegar
- **PEGAR RUTINA lee el portapapeles** en el mismo toque (`navigator.clipboard.readText`) y pasa a los nombres o a la revisión. Mientras lee: tarjeta deshabilitada, sin saltos.
- **Si no se puede** (permiso, sin API, vacío, o no es una rutina): hoja PEGAR RUTINA con el cuadro de texto y el botón PEGAR.
  - Sin permiso, sin API o vacío: cuadro vacío, sin aviso.
  - Texto que no es una rutina: «Lo que copiaste no es una rutina», con el cuadro vacío.
  - Rutina con errores del parser: el texto queda en el cuadro, editable, con los errores que entrega el parser.
  - Con texto en el cuadro, el botón dice REVISAR y procesa ese texto. Vacío dice PEGAR e intenta leer de nuevo; si falla, enfoca el cuadro.
- Lo leído del portapapeles no se guarda ni se registra en logs mientras no sea una rutina que el atleta deje lista (sección 4).

**Quedó así (limpieza del texto):** lo que se pega desde un chat trae cosas alrededor y el parser exige que empiece en `---`. Antes de parsear (`cleanRoutineText`, el parser no cambia) se normalizan saltos de línea y BOM, se parte en el primer `---` cuyo bloque tenga `nombre:`, y si antes quedaba una cerca ``` abierta se corta en la de cierre (lo que venga después se descarta). Sin ese bloque el texto pasa sin cambios.

## 2. Nombres: «¿Quisiste decir…?»
Antes de la revisión y solo para los ejercicios `fuzzy` (familia incluida) o `none`, de a uno («1 de 2»; con uno solo, sin contador).
- **`fuzzy`:** los candidatos en filas (de una familia, todas sus variantes; si no, los primeros 4). **Ninguno preseleccionado.** Un toque elige y avanza. Debajo «Buscar otro» y «Crear «X» como nuevo».
- **`none`:** «No está en tus ejercicios», «Buscar otro» y CREAR.
- **«Buscar otro»** abre el selector de ejercicios que ya existe, en modo elegir uno. Si exige cambiarlo por dentro, avisar antes.
- **Elegir uno existente solo cambia el nombre en esta rutina.** No fusiona historiales, no renombra nada y **no se recuerda** para la próxima.
- `exact` y `probable` no preguntan. Un `probable` se ve en la revisión con su nombre resuelto y, en gris, el del Coach («Coach: X»); al expandirlo se puede cambiar.
- El nombre que se repite en la rutina se pregunta una vez.
- ✕ cierra todo el flujo sin escribir nada.
- **Quedó así (solo elegir):** `ExerciseSelectorModal` tiene `pickOnly`, apagado por defecto: sin crear, favorito, editar ni borrar, tampoco manteniendo apretado.

Así, al llegar a la revisión no queda ninguno sin resolver: **nunca se crea un ejercicio sin que el atleta lo haya tocado** (hoy se crea en silencio).

## 3. Revisión
De arriba abajo:
1. Nombre · foco · duración.
2. **Bloque:** cuadradito · nombre corto · a la derecha «Semana 2», o «Nuevo», y «cierra 6A» si corresponde. Sin bloque: nada.
3. **Avisos, una línea cada uno:** «Se archivan N plantillas de X · Ver» (Ver despliega los nombres ahí mismo), sesión repetida del bloque, bloque ya cerrado (**hoy se avisa después; aquí, antes**), `cierra:` que no se encuentra, y las advertencias del parser. Más de 3: los 3 primeros y «+N más». Primero los que cambian datos.
4. **Ejercicios:** nombre, N series, ⌄. Expandido: series (tipo, peso, reps, RPE), notas y decisión adaptativa; las superseries se distinguen. Bajo el nombre, en ámbar y solo si aplica:
   - **Medición en conflicto:** «La tenías en reps · viene en tiempo». Al expandir, Reps | Tiempo, con la actual marcada. Sin tocar nada queda como está (regla de hoy).
   - **Medición detectada por primera vez** (`auto`): se aplica como hoy, sin aviso; expandido se puede cambiar.
   - **Sin equipo** y con sugerencia: «Sin equipo · ¿Barra?»; al expandir, un botón para usarlo. No se aplica solo.
5. **Plantilla:** «Reemplaza la plantilla LEGS · Cambiar» si existe una con ese nombre; si no, «Se guarda como plantilla · Cambiar». Cambiar abre ahí mismo las opciones de hoy: Reemplazar (solo si existe) · Nueva · Solo iniciar. Por defecto, la de hoy: Reemplazar si existe, si no Nueva.
6. **INICIAR** (volt, un solo botón principal): aplica todo y parte la sesión. Debajo, «Dejar lista para después».

La lista de ejercicios es lo que se desplaza; el título y los botones quedan fijos. **No hay pantalla de éxito.** Lo que pasó con el bloque se avisa con el toast de siempre.

La medición se evalúa con el nombre **resuelto**, no con el del Coach: hoy, si «Remo» se resuelve como otro, el conflicto se busca bajo un nombre que no existe.

**Quedó así (revisión):**
- Foco y duración en una línea: el foco se trunca, la duración se ve siempre.
- «Sin equipo» no se repite arriba si la fila ya ofrece el implemento.
- Los ejercicios sin tabla van juntos y antes de los demás avisos del parser: «Se omiten N ejercicios · Ver». Cada «Ver» abre solo lo suyo. Los textos del parser se reconocen en una sola función.
- Cada superserie va en su caja (fondo apenas más claro que la hoja, radio 14), con «SUPERSERIE» una vez, sin letra ni línea lateral.
- Con el bloque de la rutina ya cerrado solo se muestra ese aviso: no se archiva ni se cierra nada.
- En la revisión también se puede cambiar un ejercicio ya preguntado. Con «INICIANDO…», nombres, medición y equipo quedan bloqueados.
- El aviso del bloque sale después de partir la sesión, para que el de volumen no lo tape.

## 4. Rutina lista para después
Ni plantilla ni sesión pausada: una sesión ya tiene hora de inicio y ensuciaría los tiempos que lee el Coach.
- **Qué se guarda:** el texto original y lo que el atleta eligió (nombres, medición, equipo, plantilla), con nombre, N de ejercicios, fecha y versión del formato. En `localStorage` con try/catch, **fuera de los respaldos**. Sin cambio de schema.
- **No se escribe nada más** hasta iniciar: ni plantilla, ni bloque, ni ejercicios, ni metadatos.
- Si no se pudo guardar, se dice y la revisión sigue abierta. Nunca mostrar «Lista» si no quedó guardada.
- **En Rutinas:** tarjeta volt «LEGS · Lista · 4 ejercicios · ▶» arriba. COPIAR CONTEXTO, PEGAR OTRA RUTINA y ENTRENAMIENTO LIBRE pasan a filas con borde de 62 px. COPIANDO…, CONTEXTO COPIADO y «Ver» siguen funcionando en esa fila.
- **Tocarla inicia**, pero antes vuelve a leer el texto y a resolver contra los datos **de ahora**. Si algo cambió y necesita al atleta (un nombre sin resolver, el bloque se cerró, sesión repetida, otra lista de plantillas a archivar, otra plantilla a reemplazar), abre la revisión en vez de iniciar.
- Se borra solo cuando la sesión partió. Si falla, sigue lista. No vence.
- **Descartar:** pide confirmación; no deja rastro.
- **Hay una sola.** Dejar lista otra avisa «LEGS ya está lista», con Cancelar | Reemplazar (un nombre largo se trunca; «ya está lista», no). Pegar otra e INICIAR directo no toca la que estaba lista.
- Dato guardado ilegible o de otra versión: se ignora sin romper la pantalla.

**Quedó así:**
- Además del texto y las decisiones se guarda **lo que se le mostró al atleta** (nombres resueltos, conflictos de medición, bloque cerrado, sesión repetida, plantillas a archivar y a reemplazar), para comparar al tocarla. También abre la revisión si cambió el nombre con que se guardaría un ejercicio o si el bloque cerrado se reabrió.
- El id de la plantilla queda fijo al dejarla lista: reintentar no crea otra.
- «Borrar todos los datos» también la borra.
- Antes de aplicar se vuelve a leer lo guardado (con Web Locks si existe): dos copias de la app no la inician dos veces.

## 5. Contexto («Ver»)
La hoja de `ReportSheet`: título CONTEXTO, ✕, selector Contexto | Tiempos, texto y COPIAR. Reutilizarla, no copiarla.
- Contenido exportado: **0 diff**. «Contexto» muestra el mismo texto que se copió; «Tiempos» se genera al pedirlo.
- Sin botón de regenerar: la tarjeta de Rutinas ya copia con datos frescos.
- Solo dice «COPIADO» si se copió, y solo copiar «Contexto» marca el ciclo. El texto editado se copia tal cual y no se pierde al cambiar de pestaña.

**Quedó así:** `ContextSheet` usa `ReportSheet` con título y pestañas. El modal del diseño viejo volvió a ser el de antes de la zona 4.

## 6. Iniciar: orden y seguridad de los datos
Hoy hay dos caminos con la lógica repetida (`handleImport`, `handleStartNow`). El diseño nuevo usa **una sola función** fuera del componente, que recibe la rutina leída y las decisiones. Mismo orden que hoy: ejercicios nuevos → metadatos → medición → bloque (con su respaldo previo) → plantilla con `blockId` → sesión.
- **Mismo resultado que hoy** para las mismas decisiones: prueba de paridad contra el camino viejo (filas escritas y sesión iniciada), en Reemplazar, Nueva y Solo iniciar.
- Si falla el bloque, se avisa y sigue, como hoy: la sesión manda. Si falla la plantilla, **no** se inicia: se avisa y la revisión queda abierta. Reintentar no puede duplicar ejercicios, plantillas ni bloques.
- Doble toque: una sola vez. Mientras trabaja: «INICIANDO…».
- **Nunca pisa una sesión activa:** si hay una en curso, no inicia y lo dice.
- «Solo iniciar» con bloque: conservar lo de hoy (el bloque no bloquea el inicio).

## Qué no cambia
Parser, matching, formato YAML, Contrato, textos exportados, schema y migraciones. El asistente viejo queda intacto con el diseño viejo.

## Cortes (un PR cada uno, base main)
- **F1 — Lógica.** Extraer leer/resolver y aplicar a funciones puras o de datos, con las pruebas de paridad. Sin cambio visible, ni en el diseño viejo.
- **F2 — Pegar, nombres y revisión.** Secciones 1, 2 y 3. Sin «Dejar lista para después» todavía.
- **F3 — Rutina lista.** Sección 4.
- **F4 — Contexto.** Sección 5.

## Pruebas
- Diseño viejo: goldens 0 diff.
- Ninguna escritura (Dexie ni metadatos) antes de INICIAR: pegar, elegir nombres, revisar, dejar lista, descartar y ✕.
- Paridad y fallas de la sección 6; lista vieja con datos cambiados; portapapeles sin permiso, sin API, vacío, con otra cosa y con errores.
- Capturas a 360×640 y 360×760 de cada estado, con nombres largos, 8 ejercicios y 5 avisos.
