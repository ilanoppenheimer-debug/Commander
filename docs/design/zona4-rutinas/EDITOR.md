# Zona 4 · R3 — Editor de plantillas

**Estado: postergado, antes del lanzamiento** (Ilan, 23 diciembre 2026). Es mucho trabajo y riesgo para algo que el atleta casi no usa. Mientras tanto, con «Diseño nuevo» no salen «Editar» ni «+ Nueva»: las plantillas se crean al importar una rutina o al guardar una sesión.

## Qué hace
Un editor nuevo (`PreSessionModal` queda para el diseño viejo): nombre, agregar y quitar ejercicios y series, tipo, peso, reps, RPE y, en ejercicios de tiempo, los segundos objetivo (hoy no se pueden editar). Desde ⋯ → Editar y desde «+ Nueva»: **guarda la plantilla** (GUARDAR) y no inicia. «+ Nueva» no crea la fila hasta guardar. Cerrar con cambios pregunta. Los nombres siguen siendo únicos entre activas.

## Qué se conserva
Se parte de la fila guardada y solo cambia lo que se edita.
- **Plantilla:** `focus`, `contextNotes`, `warmupNotes`, `closingNotes`, `mesociclo`, `sessionNum`, `sessionTotal`, `duration`, `isImported`, `importedAt`, `createdAt`, `blockId`, `lastPerformed`, `archived` (y su rastro), `_id`/`routineId`.
- **Ejercicio:** `id`, `name`, `equipment`, `tag`, `restSeconds`, `backoffPct`, `notes`, `decisionAdaptativa`, `unilateral`, `supersetId`, `coachPlan`.
- **Serie:** `id`, `type`, `weight`, `reps`, `rpe`, `notes`, `restSeconds`, `planned`, `plannedRpe`, `targetSeconds`.

## Una plantilla que venía del Coach
- **Plan:** no se toca. Si se cambia el peso, en la sesión el plan sigue mostrando lo que pidió el Coach. Ejercicios y series nuevos no traen plan; un ejercicio quitado se lleva el suyo.
- **Notas:** se conservan y no se editan ahí.
- **Superset:** si al quitar uno queda un solo ejercicio, deja de ser superset (como en la sesión). Un ejercicio agregado va al final, sin superset.
- **Tiempos:** descansos intactos; segundos objetivo editables.

## Dos trampas del código actual
1. **RPE en plantillas manuales:** `startSession` solo conserva el RPE si la plantilla es importada (`isImported`); en una manual se borra al iniciar. Propuesta: no mostrar RPE en las manuales. La alternativa es cambiar el inicio de sesión, que afecta también al diseño viejo.
2. **«+ Serie»:** `PreSessionModal` copia la serie anterior con su `id` (y su plan). El editor nuevo tiene que dar `id` propio y no copiar `planned`, `plannedRpe` ni `targetSeconds`.

Además: la casilla de serie hecha no va en el editor de plantillas.

## Cómo se vuelve atrás
Apagar «Diseño nuevo» no deshace lo guardado.
- Aviso con **DESHACER** justo después de guardar, que repone esa plantilla.
- Respaldo automático antes de escribir, como «Actualizar plantilla». Restaurarlo repone toda la base, no solo la plantilla.

## Pruebas
Con una plantilla del Coach (plan, notas, superset y tiempos): guardar sin tocar deja la fila igual salvo la fecha de modificación, y editar un campo cambia solo ese campo. Golden antes de escribir el editor.
