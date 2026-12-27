# Zona 8 — «Ahora» y el botón central

**Estado: A1, A2, L (logo), M (menú del botón) y A3 (portada) implementados.** Aprobado por Ilan (26 diciembre 2026). Mockups: `ahora.png` / `ahora.html`, y `boton.html` para el movimiento del menú. En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el viejo, 0 diff. Las cifras del mockup son inventadas.

**La idea:** la primera pestaña muestra lo que has levantado y da un motivo para abrir la app sin ir a entrenar. El botón central es siempre «entrenar». Nada se repite entre los dos.

## 0. Cambia una regla
Hasta ahora la app no detectaba récords. **Desde aquí sí muestra marcas**, con un límite: una marca es un hecho (levantaste más que antes), no una opinión. La app sigue sin juzgar («vas bien», «estás atrasado»), sin comparar con el plan y sin decir qué sesión toca. **Los textos para el Coach no cambian.**

## 1. Las marcas (lógica)
Funciones puras sobre el historial. **No se guarda nada:** se calculan al mostrar, así que corregir o borrar una sesión las corrige solas.

**Series que cuentan:** hechas (`completed !== false`), sin calentamiento, con reps. La identidad del ejercicio es la de siempre (nombre normalizado + implemento).

**Sin implemento:** en Sentadilla, Press Banca y Peso Muerto cuenta siempre como barra (total, tabla, marcas y escalera). En los demás, va al único implemento del nombre; si tiene varios, cuenta como serie anterior de todas las variantes y no da marcas propias.

**Total:** Sentadilla, Press Banca y Peso Muerto, **con barra**. Son esos nombres del catálogo, sin variantes: ni con pausa, ni Smith, ni mancuerna.
- Cada uno: el mayor peso levantado, a cualquier número de reps.
- Total: la suma. Si falta uno, el total dice «—» y los otros dos se ven igual.
- **«Estimado actual N»:** la suma de los tres 1RM que recibe el Coach (`numeroDelCoach`). Si falta alguno, no aparece.

**Tabla de un levantamiento:** para 1, 2, 3, 4, 5, 6, 8, 10 y 12, el mayor peso con **esas reps o más**, con su fecha (la primera vez que se logró). Así nunca sube al aumentar las reps.

**Últimas marcas:** solo los ejercicios con estrella (`fijados`, con su misma regla cuando no hay ninguna). Una serie es marca si ninguna **sesión anterior** la iguala o supera a la vez en peso y reps, y además hay con qué compararla:
1. existe una serie anterior con esas reps o más y menos peso → «Antes» es la de mayor peso entre ellas; o
2. si no, existe una con el mismo peso y menos reps → «Antes» es esa.

«Antes» lleva el peso y las reps reales de esa serie («antes 40 × 10»); con el mismo peso, la de más reps.

- Sin nada con qué comparar no es marca: la primera vez de un ejercicio no lo es.
- Con peso, solo de 1 a 12 reps. En peso corporal compite el lastre, y sin lastre no hay tope de reps.
- Por tiempo: la serie más larga, si supera a todas las anteriores.
- Una por ejercicio y sesión: si alguna supera el mayor peso de toda la historia del ejercicio, la más pesada; si no, la de mayor 1RM estimado y, sin estimado, la de más peso.
- **RPE:** cada marca y cada récord lleva el RPE anotado en esa misma serie. Si en la sesión hay varias con ese peso y esas reps, el menor; una con RPE gana a una sin. Solo informa: no cambia qué es una marca, ni el récord, ni el orden. Las de tiempo no llevan.
- Orden: de la más nueva a la más antigua. **En volt, solo las de la última sesión del historial.**
- **Escalera de una marca:** los récords sucesivos a esas reps o más, del más antiguo al más nuevo. En peso corporal sin lastre y en «mismo peso, más reps», los escalones son reps con ese peso o más.

## 2. Portada
De arriba abajo:
1. IRON CMDR y ⚙.
2. Bloque activo: cuadradito, nombre corto y «Sesión N» (o «N/objetivo», como hoy). Toca → reporte del bloque. Con varios, una línea cada uno. Sin bloque, nada.
3. **Total**, con «kg de total» y «Estimado actual N».
4. **Tres barras cargadas**, una por levantamiento, con su máximo real. En la portada no se eligen reps: el peso al centro, los discos reales a cada lado y el nombre debajo.
   - Los discos salen de la misma cuenta y el mismo inventario que usa el dibujo de la sesión, con sus colores. Si el peso no se puede armar exacto, el dibujo se acerca sin pasarse; el número siempre es el real.
   - Con muchos discos se angostan para caber, no se achican de alto. Probar de 20 a 350 kg.
   - Medidas: el disco más grande, 64 px (76 % del primer diseño); el peso, 48 px; el nombre, 14 px, bajo la barra sin montarse. Al menos 28 px entre los discos de una barra y los de la siguiente, y 20 px entre el total y la primera. La hoja usa la misma barra.
   - Sin dato: la barra vacía y «—».
   - Tocar una abre su hoja.
5. **La última marca**, en una tarjeta: «82,5 × 5», el ejercicio y «antes 80 × 6», con una **escalera** de cómo subió ese récord a esas reps (hasta 6 escalones; con menos de 2, sin escalera). El peso y las reps nunca se cortan: si falta espacio, se achica la escalera. Dice NUEVA MARCA en volt solo si es de la última sesión; si no, ÚLTIMA MARCA en gris y la escalera en `ic-text`. Tocarla abre la sesión. Sin marcas, no aparece.
6. Bajo la tarjeta, si hay más: «Ver marcas», una hoja con la lista completa, de la más nueva a la más antigua. Tocar una abre su sesión.

**El RPE** va al lado del récord, «130 × 3 RPE 8», en la tarjeta, en cada marca de «Ver marcas» y en la fila de la hoja: 14 px, `ic-muted`, con coma decimal («RPE 8,5»), y también lo oyen los lectores de pantalla. En «antes …» no va. Sin RPE anotado no se muestra nada, ni guion ni espacio.

**La hoja de un levantamiento:** el nombre, un selector de reps (1 a 12), la barra cargada y una **escalera en el tiempo**. Usa **reps exactas**, no «esas reps o más» (la tabla y las escaleras de la sección 1 no cambian, ni la portada, el total o las marcas). Las reglas de qué serie cuenta y de sin implemento son las de la sección 1.
- **Con series de N reps:** el mayor peso en series de exactamente N; la escalera con cada récord a esas reps desde el primero; debajo, la serie («130 × 3 RPE 8») y su fecha, que abre su sesión.
- **Sin series de N:** la barra vacía, «—» y «Sin series de N reps». Sin escalera ni fila, y sin estimado: la hoja solo muestra lo levantado.
- Botones de 44 px en una fila que se desliza. Con series: fondo `ic-bg` y texto `ic-text`. Sin ellas: solo borde `ic-line` y texto `ic-faint`, y se dice al lector de pantalla. El elegido va en blanco, con «REP» o «REPS» bajo el número, y queda siempre a la vista. Ningún botón cambia de tamaño.
- Abre en las reps de la serie que da el máximo de la portada; si hay varias con ese peso, la de más reps. Con más de 12 o sin datos, en 1.
- La hoja mantiene el mismo alto al cambiar de reps.
- La escalera va por fecha, con los meses abajo, y llega hasta hoy. Solo llevan número el primer récord y el último. El último va en volt solo si es de la última sesión; si no, en `ic-text`.
- Con un solo récord: un punto y su peso.
- «Ver progreso» abre Progreso encima, como desde el detalle.
- Para lectores de pantalla, los récords como lista.

- Sin historial: IRON CMDR, ⚙ y los bloques activos, y debajo una sola línea, «Aquí verás tus marcas».
- **Si sobra alto**, se reparte (solo CSS): hasta 8 px más entre el total y la primera barra, 11 entre cada nombre y los discos de abajo y 14 antes de la tarjeta; con lo que quede, discos hasta 68 px y número hasta 50. «Ver marcas» queda a unos 18 px del botón, y lo que sobre después es aire. Sin sobra, las medidas de arriba.
- Todo cabe a 360×760. A 360×640 se desplaza y la última fila no queda tapada por el botón.
- Peso siempre en kg, con coma.

## 3. El botón central y la barra
- La barra tiene siempre la misma forma: Ahora (casa), Historial, **botón**, Bloques, Fuerza. El alto, el de la barra de la sesión.
- **El círculo crece de 84 a 104 px** en todos sus estados (espalda, pesa rusa, descanso, últimos 10 s), también dentro de la sesión, para que no cambie de tamaño al entrar. Lo de adentro crece igual: espalda 92 px, tiempo 34 px. El hueco central pasa de 96 a 112 px.
- Sobresale más: el contenido y los botones del final de cada pantalla necesitan el espacio que falte para no quedar debajo. Revisar a 320 y 360 px de ancho, sobre todo el final de la sesión, y que el tiempo más largo quepa. El reloj se escribe en minutos («65:00»), como en el resto de la app.
- **Sin sesión:** la espalda. Despliega el menú INICIAR.
- **Con sesión, fuera de ella:** pesa rusa con borde volt o, si corre un descanso, el tiempo. Tocarlo **vuelve a la sesión**; no abre el temporizador.
- **Dentro de la sesión:** igual que hoy (descanso, o ir a la serie), incluidos los últimos 10 s en rojo.
- Con una rutina lista, sin sesión: un punto volt en el botón.
- Con una sesión en curso no se inicia otra: todo intento entra a la abierta. La primera pestaña (Rutinas hasta A3) muestra «Sesión en curso» en lugar de rutina lista, pegar, libre y ▶.

**El menú sale del botón** (corte M; reemplaza la forma de la hoja, no su contenido):
- Una tarjeta en `ic-surface`, radio 28, que flota sobre la barra con 10 px a cada lado. Crece en círculo desde el centro del botón (unos 320 ms) y se cierra al revés. Lo de atrás se oscurece; las pestañas siguen a la vista.
- El botón queda encima de la tarjeta y la espalda pasa a ✕ en el mismo lugar. Sin título ni ✕ arriba.
- Cierran: el botón, tocar fuera y «atrás». Tocar una pestaña lo cierra y va a ella.
- Las plantillas se abren ahí mismo. Si no cabe, se desplaza la tarjeta por dentro; nunca llega a la parte de arriba de la pantalla ni deja nada bajo el botón.
- El menú ⋯ de una plantilla no puede quedar cortado por la tarjeta.
- Con movimiento reducido, aparece sin animación.
- Accesibilidad: el botón dice si está abierto y su nombre pasa a «Cerrar»; el foco entra a la tarjeta y vuelve al botón.

**Contenido de INICIAR:** lo que hoy está en Rutinas, con las mismas piezas y el mismo comportamiento: rutina lista (primero), copiar contexto, pegar rutina, entrenamiento libre y Plantillas (se despliega ahí mismo, con ⋯). Se cierra al iniciar. Al copiar el contexto queda abierta, para ver «Contexto copiado».
- Lo que hoy lleva a Rutinas («Iniciar» del Historial vacío, plantilla creada) abre este menú; una plantilla creada, con Plantillas desplegado.
- **Desde A3, con una sesión en curso, copiar contexto y las plantillas (renombrar, archivar, borrar, archivadas) esperan a que termine la sesión:** ya no hay pestaña donde usarlos. Si se crea una plantilla desde el Historial con una sesión en curso, se queda en el Historial y solo sale el aviso «Plantilla creada».
- La sección ÚLTIMA SESIÓN desaparece: está en Historial.

**La espalda:** `espalda.svg`, en esta carpeta: silueta llena con pocos cortes, simplificada a partir de una imagen que Ilan generó con IA. Un solo path (5 KB), sin dependencias, en un archivo aparte.

## 3b. El logo
La misma espalda, negra (`#101215`) sobre volt (`#C8F031`): `logo.svg`, en esta carpeta. El fondo llega a los bordes y la figura cabe en la zona segura de los íconos recortables.
- De ahí salen todos los íconos: 192 y 512 (normales y recortables), Apple, favicon PNG, ICO y SVG.
- **Hoy `icon-192.png` e `icon-512.png` son archivos vacíos**, y `restBackground.js` usa uno para el control del descanso. Una prueba comprueba que cada ícono del manifest existe, es un PNG válido y mide lo que dice.
- Vale también con el diseño viejo: el ícono es uno solo.
- El nombre de la app y el resto del manifest no cambian, para que la app instalada siga siendo la misma y conserve sus datos.

## 4. La sesión sale de la primera pestaña
Hoy la sesión activa se muestra cuando la pestaña es Rutinas. Pasa a ser **un lugar propio**: se entra al iniciar y con el botón central; se sale tocando cualquier pestaña. Dentro de ella, ninguna pestaña va marcada.
- Al abrir la app con una sesión en curso se entra directo a ella, como hoy.
- Al guardar o descartar, se vuelve a Ahora.
- **No cambia nada de lo que se guarda**, ni el momento en que se guarda. Salir y volver conserva la serie en curso, el descanso y lo escrito, como hoy al cambiar de pestaña.
- Apagar «Diseño nuevo» con la sesión abierta la muestra en Rutinas, como siempre.
- El gesto «atrás» se suma a lo que ese frente haya definido.

## 5. Franjas del teléfono
El manifest usa `#101215` en `theme_color` y `background_color` para los dos diseños, a propósito: es lo que pinta la franja de la app instalada. Las barras del sistema (la hora y la navegación) siguen en el azul del diseño viejo. Con el nuevo pasan a `ic-bg`, y al apagarlo vuelven. Decir qué parte depende de Android y no se puede cambiar.

## Qué no cambia
Schema, datos guardados, cálculos de 1RM y textos exportados. Sin dependencias nuevas.

## Cortes (un PR cada uno, base main)
- **A1 — Marcas:** la lógica de la sección 1, con pruebas. Sin cambio visible.
- **A2 — Botón, hoja INICIAR y sesión aparte** (secciones 3 y 4). La primera pestaña sigue siendo Rutinas mientras tanto.
- **L — Logo** (sección 3b).
- **M — El menú sale del botón** (sección 3).
- **A3 — Portada** (secciones 2 y 5). Reemplaza Rutinas. También arregla «COPIAR CONTEXTO», que se corta a 320 px.

## Pruebas
- Diseño viejo: goldens 0 diff.
- A1: empates, mismo día, dos sesiones con la misma hora, sin implemento, importadas de Strong, corregir una sesión antigua. Con 500 sesiones, medir.
- A2: iniciar, salir a cada pestaña y volver, con y sin descanso; recargar con sesión en curso; guardar y descartar desde fuera; doble toque; rutina lista.
- Capturas a 360×640 y 360×760 de cada estado, con total incompleto, sin marcas, con pesos de 20 y 300 kg, dos bloques y nombres largos.
