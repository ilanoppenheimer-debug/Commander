# Zona 3 — Cierre de sesión

**Estado: terminada.** Aprobado por Ilan (23 diciembre 2026). C0, C1, C2 y la hoja del reporte hechos. Fuera de la zona, pendiente para todas las hojas: arrastrar para cerrar y «atrás» de Android. Mockup: `cierre.png` / `cierre.html` (5 estados, 360 px). En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el diseño viejo, 0 diff.

## Regla de datos
**Cambia cómo se ve, no lo que se guarda.** `useSessionClose` escribe el historial: su orden, el backup previo, el upsert por `historyId`, `blockIds`, la plantilla y los backups posteriores quedan iguales. Para los mismos datos y elecciones, la fila guardada debe ser idéntica con los dos diseños. Sin schema ni campos nuevos. Volver atrás = apagar el interruptor.

## Hoja «Antes de guardar»
Sube sobre la sesión oscurecida. Reemplaza a `FinishMissionModal`.
1. **Encabezado:** nombre + lápiz (editar en el lugar) · fecha corta · ⋯. Hoy, con plantilla de origen, el nombre no se edita: ahora sí, y solo cambia el de esta sesión, nunca el de la plantilla.
2. **Tres cuadros:** min · series · ejercicios. Cuentan lo que se va a guardar (`pruneUnperformedExercises`). Sin total de kg: no es comparable con mancuernas y unilaterales. El `Volumen` del reporte al Coach no cambia.
3. **Avisos**, una línea cada uno, solo si existen: «N series sin marcar o vacías no se guardan» · duración (abajo) · plantilla marcada.
4. **Ejercicios:** nombre · mejor serie · series hechas («4», o «2 de 3» si quedaron pendientes). Mejor serie = la de «Última sesión» del CONTEXTO (`src/utils/bestSet.js`): completadas y con datos, sin warmup ni drop salvo que no haya otras; de tiempo, más segundos aunque lleve peso; el resto, más peso, luego más reps, luego la última. Formato de la sesión nueva: «150 × 5 @8», «PC+10 × 8», «12 reps», «0:45». La lista se desplaza; encabezado y botones quedan fijos.
5. **Botones:** GUARDAR (volt) · Volver a entrenar · Descartar (rojo). Tocar fuera = volver a entrenar; Escape cierra solo lo de más arriba. Arrastrar y «atrás» de Android van en un frente aparte, para todas las hojas.
   - **Descartar** confirma dentro de la hoja: «¿Descartar la sesión? Se pierden N series.» Sin series hechas descarta directo. Si la fila ya quedó escrita (falló a mitad): «Ya está en el Historial. Descartar no la borra.», y la fila no se borra.
   - **Mientras guarda:** todo bloqueado; tocar fuera y Escape no hacen nada.
   - **Si falla:** «No se pudo guardar. La sesión sigue abierta.» y GUARDAR reintenta.
6. **Sin series hechas:** solo el aviso, VOLVER A ENTRENAR y Descartar. Sin ⋯.

**⋯ (uso ocasional):** con plantilla de origen activa, «Actualizar plantilla X»; en sesión libre o con origen inactivo, «Guardar como plantilla». Elegirlo muestra la línea «✓ Se actualiza la plantilla X · Quitar». El detalle de cambios de hoy se ve al tocar esa línea. El conflicto de nombre se resuelve igual que hoy, dentro de la hoja. Por defecto, nada.

**Duración sobre `DURATION_ALARM_THRESHOLD_SEC`:** línea «312 min: ¿quedó abierta? · Corregir». Corregir abre en la hoja las tres salidas de hoy: escribir los minutos, guardar sin duración o dejarla así. Si toca GUARDAR sin haber elegido, se pregunta ahí mismo (la pregunta se lleva a la vista y GUARDAR queda bloqueado hasta elegir o tocar «Cerrar») y al elegir se guarda; desde «Corregir» solo queda anotada. Nunca se guarda en silencio una duración sospechosa.

## Hoja «Guardada»
La misma hoja (vive en `App.jsx` desde C1), sin cerrarse, cuando el guardado **terminó bien**. Reemplaza al aviso «Sesión guardada» y a `PostSessionBanner`.
- «✓ Guardada» en volt en lugar de la fecha. Sin lápiz ni ⋯.
- Cuadros y lista salen de una copia tomada antes de guardar (incluye «2 de 3» y los minutos elegidos).
- **ENVIAR AL COACH** (volt): abre el reporte de esa sesión (`SessionExportModal`, texto sin cambios). Al cerrarlo (o con Escape), vuelve a esta hoja.
- **Listo:** texto chico en gris (zona de toque de 44 px). Cierra sin enviar y queda Rutinas. Tocar fuera y Escape = Listo. La hoja no vuelve a aparecer.
- Avisos solo si existen: «Falta el respaldo en Drive · Respaldar» (`useDriveRetry`, compartido con la tarjeta: el toque abre el popup de Google). Se sabe después de guardar: si llega con la hoja abierta sale ahí; si ya se cerró, sale la tarjeta de Drive de hoy · «N ejercicios sin tipo: no cuentan para el bloque».
- Mientras guarda: todo bloqueado (sigue en «Antes de guardar»). **Si falla:** la hoja sigue en «Antes de guardar», con el error y la posibilidad de reintentar; la sesión sigue abierta.
- Si la app se cierra aquí no se pierde nada: ya está en el Historial.

## Hoja «Reporte»
`SessionExportModal` con «Diseño nuevo» (desde «Guardada» y desde el Historial); el viejo queda igual. **El texto generado no cambia.**
- Mismo marco que la hoja de cierre (`session-new/SheetFrame.jsx`), por encima de ella y del detalle del Historial. «REPORTE» y ✕. Sin «Cancelar», rótulo ni instrucciones.
- Texto editable monoespaciado de 12 px sobre `ic-bg`, con el alto disponible. «Generando…» mientras se genera.
- **COPIAR** (volt, 56 px) copia lo que está en el editor; «✓ COPIADO» por 2 segundos. Si falla: «No se pudo copiar. Selecciona el texto y cópialo a mano.»
- «Compartir…» debajo, solo si el teléfono lo permite.
- Cierran ✕, tocar fuera y Escape (solo el reporte). Con el texto editado, tocar fuera no cierra.
- Con el teclado abierto la hoja ocupa la parte visible (`visualViewport`), así COPIAR queda a la vista.

## Cortes (un PR cada uno, base main)
- **C0 — Red de seguridad (solo tests).** Fijar la fila de historial, la plantilla y el orden de escrituras para: plantilla de origen, sesión libre, guardar como plantilla, actualizar, series sin marcar, ejercicio cortado, superset, tiempo, duración sospechosa (las tres salidas), falla de lectura de bloques y falla a mitad con reintento. Reusar lo que ya cubren `sessionClose` y `sessionCloseHook`.
- **C1 — Hoja «Antes de guardar»** (`session-new/CloseSheet.jsx`). Mismos argumentos de guardado, más la duración elegida como cuarto argumento. `handleFinishMission` informa guardada, cancelada o falló. Después de guardar, lo de hoy. El diseño viejo queda igual, incluidos sus errores. No muestra el aviso «la plantilla de origen ya no está activa»: solo ofrece «Guardar como plantilla».
- **C2 — Hoja «Guardada».** En `App.jsx`: no cerrar la hoja al guardar (guardar antes una copia de los ejercicios, para el «2 de 3»), que `handleFinishMission` devuelva la sesión y los sin tipo y no muestre el aviso, y la tarjeta del reporte solo con el diseño viejo (la de Drive sigue en los dos).
- **Reporte.** La hoja de arriba.

En C1 y C2: prueba de paridad (misma sesión y elecciones con los dos diseños → misma fila guardada), mutaciones, capturas a 360 × 640 y 360 × 760 (sesión de 9 ejercicios incluida).
