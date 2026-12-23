# Zona 4 — Rutinas

**Estado:** aprobado por Ilan (23 diciembre 2026). Mockup: `rutinas.png` / `rutinas.html` (4 estados, 360 px). En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el viejo, 0 diff. R1 hecho; R2 en su PR; **R3 (editor) postergado**, ver `EDITOR.md`.

**Idea:** el flujo principal es copiar el contexto → el Coach manda la rutina → pegarla. La pantalla muestra ese ciclo primero. La app marca el paso del ciclo, **nunca qué sesión toca** (por eso se descartó «Sigue: DL»).

## Pantalla, de arriba abajo
1. **Encabezado:** IRON CMDR (CMDR en volt) y Ajustes. Solo en esta pestaña; las otras cambian con su zona.
2. **Bloque activo:** cuadradito de color · nombre corto · «sesión 5» o «5/12». El nombre corto es solo cómo se ve: «Bloque 6A — Resiliencia» → «6A · Resiliencia»; cualquier otro, tal cual y truncado. Debajo, sesiones por tipo («LEGS 2 · TORSO 2 · DL 1»). Tocar abre el reporte del bloque, como hoy. Varios bloques: uno por línea. Sin bloque: nada.
3. **COPIAR CONTEXTO** y **PEGAR RUTINA**, 88 px. El volt está en el paso que viene (abajo).
4. **ENTRENAMIENTO LIBRE:** fila con borde y ▶; inicia directo.
5. **Última sesión:** nombre · cuándo · min · series. Tocar abre su detalle. Descriptivo: qué pasó, no qué toca.
6. **Plantillas (N):** una línea plegada que se abre ahí mismo. Por fila: nombre · última vez · ⋯ · ▶. Al final, «Archivadas (N)». Sin ninguna plantilla: la línea «Se crean al importar una rutina o al guardar una sesión», sin botones.

**Barra inferior (diseño nuevo):** sin sesión, cuatro íconos en todas las pestañas, con el mismo alto que en sesión (con su botón central), para que no salte al iniciar.

Sale de esta pantalla «Respaldo completo (JSON)»: ya está en Ajustes → Datos.

## El ciclo
- **COPIAR CONTEXTO** genera y copia el mismo texto de hoy (`generateCoachContext`) con un toque, sin abrir nada. Mientras genera: deshabilitado. Al terminar pasa a «CONTEXTO COPIADO · hace 2 min · Ver», con ✓ volt, y el volt pasa a PEGAR RUTINA. Tocar la tarjeta copia de nuevo, con datos frescos.
- **Ver** abre el texto (`CoachContextModal`, incluida la pestaña «Tiempos por ejercicio»): el mismo que se copió mientras la app siga abierta; después de recargar se genera de nuevo y no se presenta como el copiado.
- **Si no se puede copiar** (permiso, o el navegador exige un toque más reciente): abre ese texto para copiarlo desde ahí. Nunca decir «copiado» si no se copió (tampoco en el botón del modal).
- **PEGAR RUTINA** abre el importador de hoy. Su rediseño va en la zona del flujo con el Coach.
- **El volt vuelve a COPIAR CONTEXTO** al guardar una sesión posterior a la copia, o a las 24 h. Sin historial, el volt parte en PEGAR RUTINA: no hay contexto que mandar.
- La hora de la copia tiene que sobrevivir a que Android cierre la app mientras el atleta está en la del Coach. Es estado de pantalla, no dato del atleta: `localStorage` con try/catch, fuera de los respaldos. Si falta, parte en COPIAR.

## Plantillas
- **▶ inicia directo**, y también al importar con «iniciar»: con el diseño nuevo no hay vista previa (`showPreSessionPreview` se ignora y su ajuste no se muestra; el valor guardado no se toca).
- **⋯:** Cambiar nombre · Archivar (o Desarchivar) · Borrar (a la Papelera, con la confirmación de hoy). Sin Clonar.
- **Sin «Editar» ni «+ Nueva»** hasta el editor (`EDITOR.md`).
- Las reglas de nombres únicos entre activas no cambian.

## Cortes (un PR cada uno, base main)
- **R1 — Pantalla.** Encabezado, bloque, las dos tarjetas (COPIAR abre lo de hoy), libre, última sesión, plantillas con ▶, Cambiar nombre, Archivar y Borrar, inicio directo y la barra inferior.
- **R2 — El ciclo.** Copiar con un toque, estado copiado y volt en el paso que viene.
- **R3 — Editor.** Postergado, antes del lanzamiento: `EDITOR.md`.
