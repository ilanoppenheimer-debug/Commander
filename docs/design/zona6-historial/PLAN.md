# Zona 6 — Historial: sesiones, detalle y edición

**Estado: H1 a H3 en `main`; H4 en revisión.** Aprobado por Ilan (24 diciembre 2026). Mockups: `historial.png` (sesiones, detalle, filtros, ⋯) y `historial-editar.png` (edición). En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo», salvo el corte H1.

**Para qué se usa:** abrir una sesión y mandársela al Coach; a veces, mirar un ejercicio; al editar, casi siempre corregir un peso, reps o RPE.

**No entra aquí:** la pestaña Progreso. Se llama «Progreso» y muestra el contenido de hoy (Tendencias) sin cambios, hasta su propia zona.

## 1. FC o dificultad: manda lo guardado en la serie (los dos diseños)
Una serie de tiempo guarda un solo número, `companionValue`, y la app decide si es FC o dificultad con la configuración **actual** del ejercicio. Al cambiarla, las sesiones antiguas se leen mal: los bpm desaparecen, o una dificultad 2 se vuelve «2 bpm», también en los textos para el Coach.

- **Una sola función pura** dice qué es cada valor: `1`, `2` o `3` → dificultad; de `30` a `250` → FC; cualquier otro valor → lo que diga la configuración del ejercicio, como hoy. Vacío → nada.
- La usan **todos** los que muestran o exportan un valor ya guardado: detalle, series hechas de la sesión (los dos diseños), reporte de sesión, reporte de bloque, contexto e historial por ejercicio.
- La configuración del ejercicio solo decide **qué se ofrece al anotar** una serie nueva.
- **No se migra ni se reescribe ningún dato.**
- Cambia textos exportados a propósito, solo en las series que hoy se leen mal o no se ven. Con datos coherentes, 0 diff. Va al Contrato cuando esté verificado en producción.
- El campo de FC no acepta menos de 30 ni más de 250: un 2 se leería como dificultad.

## 2. Sesiones
- Fila: día y fecha · cuadradito de la fase · nombre · minutos. Sin kg, sin series, sin ⋯. Sin bloque: sin cuadradito, con el nombre alineado. Sin duración: nada a la derecha. Tocar abre el detalle.
- Grupos: ESTA SEMANA · SEMANA PASADA · después, por mes (con año si no es el actual). La semana parte el lunes, hora local. Con «Más antigua», los mismos grupos en orden inverso.
- **Buscar** encuentra por nombre de sesión **y por ejercicio**, sin distinguir mayúsculas ni tildes.
- **Filtrar** (hoja): ejercicio (los favoritos de «Mis 1RM» y «Otros ▾», la lista completa ahí mismo) · período (Todo · Este bloque · 3 meses · 1 año) · orden (Más reciente · Más antigua). «Este bloque» solo si hay un bloque activo. El botón dice cuántas sesiones quedan; con cero, «SIN SESIONES», deshabilitado. ✕ cierra sin aplicar.
- Con filtros puestos: el ícono en volt con un punto y, bajo el buscador, una línea con lo aplicado y «Limpiar».
- Vacío total: importar o iniciar, como hoy. Sin resultados: una línea y «Limpiar».
- Al volver del detalle se conservan la posición, la búsqueda y los filtros.
- «Descargar respaldo» sale de aquí: ya está en Ajustes → Datos. Confirmarlo antes de sacarlo.
- Con historiales largos no se puede trabar: medir con 500 sesiones.

## 3. Detalle
- Pantalla completa, con volver arriba a la izquierda. Nombre · bloque · fecha, hora y minutos. Nota de la sesión, si hay, plegada como «Nota ▸».
- Un ejercicio por tarjeta; las superseries (`supersetId`) van en una sola, con «SUPERSERIE» una vez.
- Serie: tipo (T roja, B azul, W contorno; normal sin letra) · peso × reps · RPE en gris. De tiempo: tiempo · punto de color y «Baja/Media/Alta», o «142 bpm».
- Una serie no completada se distingue en gris tenue, sin texto.
- Notas: ícono en la serie; al tocar la fila se lee debajo. La del ejercicio, «Nota ▸».
- La curva abre el progreso de ese ejercicio e implemento, como hoy. Al cerrarlo se vuelve al detalle.
- Pie: **Editar** · **ENVIAR AL COACH** (volt; el reporte de siempre, `SessionExportModal`).
- **⋯:** Guardar como plantilla · Actualizar plantilla (con las condiciones de hoy) · Borrar sesión (confirma; va a la Papelera 30 días, como hoy).
- Sin kg totales ni volumen, tampoco por ejercicio.

## 4. Editar
Es la misma pantalla del detalle. **Todo es un borrador hasta GUARDAR.**
- Tocar una serie abre el teclado de la sesión (`CustomNumPadNew`), con ✓ y papelera. Sin discos ni tabla de fuerza. SIG pasa por KG → REPS → RPE y a la serie siguiente. Aquí no arranca descansos, no marca horas de término, no finaliza ejercicios y no toca la sesión activa.
- **Serie de tiempo:** teclado propio con TIEMPO y, debajo, **Dificultad | FC**.
  - Se abre en lo que **esa serie tiene guardado**. Si no tiene nada, en lo que use el ejercicio.
  - Cambiar de lado y anotar reemplaza el valor **solo en esa serie**: no cambia la configuración del ejercicio ni otras sesiones. Cambiar de lado sin anotar no borra nada.
  - Quitar: tocar de nuevo la dificultad elegida, o dejar vacío BPM.
  - El tiempo se escribe como mm:ss y se guarda en segundos, igual que hoy.
- En un peso corporal, KG vacío es PC: conservar lo de hoy.
- El tipo de serie (T, B, W, normal) se cambia tocando la letra en el teclado.
- La nota de la serie y la del ejercicio se pueden editar.
- **+ Serie** agrega una fila igual a la última y abre el teclado. Al agregarla queda como completada: sin eso, una serie de tiempo no aparece en el reporte.
- **⋯ del ejercicio:** Cambiar ejercicio · Implemento · Nota · Quitar ejercicio. **+ Ejercicio** abre el selector. Mismas reglas de hoy (`swapExercise`, `dropSwapPlan`).
- Tocar el nombre de la sesión lo edita.
- **Cancelar** o atrás con cambios: «¿Descartar los cambios?». Sin cambios, sale.
- Pie: **GUARDAR**, deshabilitado si no hay cambios.

### Guardar: seguridad de los datos
1. **Respaldo previo obligatorio** con `createAutoBackup`, con un motivo propio y en **su propio grupo de 3 copias**: corregir varias sesiones no puede empujar fuera los respaldos previos a restaurar o a cerrar un bloque. Si falla, no se guarda y se avisa. Reemplaza la descarga de un archivo en cada edición (con Drive conectado, se sube además como hoy, sin bloquear el guardado).
2. Se vuelve a leer la fila por `_id`. Si ya no existe (se borró), no se crea de nuevo: se avisa.
3. Se escribe **la misma fila**, con el mismo `_id` e `historyId`. Solo cambia lo editado y `updatedAt`: fecha, duración, `blockIds`, número de sesión, `finishedAt`, plan del Coach y cualquier campo desconocido se conservan.
4. Doble toque: un solo guardado. Si falla, el borrador sigue abierto.
5. Después de guardar, el detalle muestra lo nuevo, y ENVIAR AL COACH también.
6. Si la sesión cambió en otra ventana o ya no existe, no se guarda: se avisa y el borrador queda abierto.
7. Antes de escribir se compara la fila anterior con la nueva. Ejercicios y series se emparejan por `id` cuando es único y, si no, por su posición original. Un cambio que no se pidió impide guardar; al logger van solo las rutas, sin valores.
8. Vaciar un campo guarda «» (como la sesión), nunca 0.
9. **Deshacer**, 10 s desde el aviso, y ningún otro aviso lo tapa (los demás esperan). En su propia transacción repone la fila anterior completa solo si la actual es exactamente la guardada; no recrea una sesión borrada.
10. La subida a Drive (el respaldo previo) va después de guardar y nadie la espera.

El respaldo se restaura en Ajustes → Datos y **restaura toda la base**. Una versión anterior de la app contaría los respaldos de edición en su grupo «previos».

## Cortes (un PR cada uno, base main)
- **H1 — FC o dificultad** (sección 1), en los dos diseños.
- **H2 — Sesiones y filtros** (sección 2).
- **H3 — Detalle** (sección 3). «Editar» abre el editor de hoy.
- **H4 — Editar** (sección 4). Toca datos: último, y con su propia revisión.

## Lo que no calzaba con el plan (aprobado por Ilan)
- No hay «favoritos de Mis 1RM»: se ofrecen los ejercicios marcados para mostrarse ahí; sin marcas, los tres de barra o mancuerna más repetidos.
- Historial no tiene engranaje: Ajustes se abre desde Rutinas. Con una sesión en curso, el encabezado se queda.
- Una sesión con dos bloques no lleva cuadradito; «Este bloque» junta todos los bloques activos.
- Drop y AMRAP se ven como D y A.
- El botón atrás de Android no se maneja en ninguna pantalla: «atrás» es el de la app.
- La línea de contexto «· último …» sigue sin dificultad ni FC.
- En el diseño nuevo ya no están los períodos semana, mes y 6 meses ni el orden por volumen. «Actualizar plantilla» usa la ventana de antes.
- El teclado del mockup de edición no es el de la sesión (orden 1-2-3 y tecla C). Se usó el de la sesión, como dice el texto: 7-8-9 arriba y mantener ⌫ borra todo.

## Pruebas
- Diseño viejo: goldens 0 diff (en H1, solo las series mal leídas).
- H1: cada valor con cada configuración, en cada lector; datos coherentes, textos idénticos.
- H4: editar un campo y comparar la fila completa antes y después; sesiones antiguas sin campos nuevos; Strong importadas; respaldo que falla; fila borrada mientras se edita; doble toque; editar con otra sesión en curso.
- Capturas a 360×640 y 360×760, con nombres largos, 8 ejercicios y una sesión de tiempo con FC.
