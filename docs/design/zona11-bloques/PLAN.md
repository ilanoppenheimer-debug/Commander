# Zona 11 — Bloques sale de la barra, Progreso entra

**Aprobado por Ilan (28 diciembre 2026), implementado.** Mockup: `bloques.png` (datos inventados; la línea de la barra inferior queda como hoy). Solo con «Diseño nuevo»; con el viejo, 0 diff.

**Por qué:** Ilan casi no abre Bloques. Los crea y cierra el Coach al importar, y lo que manda es el Contexto. El bloque en curso ya se ve en «Ahora».

**Aquí no cambia ningún dato:** ni tabla, ni forma, ni reglas de bloques. Los textos para el Coach salen idénticos.

## 1. Barra inferior
**Ahora · Historial · (centro) · Progreso · Calculadora.** Progreso con el ícono `TrendingUp`.

- **Progreso no es una pestaña guardada nueva.** Es `history` con el modo `stats`, y Historial es `history` con `log`: los dos valores que ya se guardan. Así, volver al diseño viejo cae siempre en una pantalla que existe.
- La pestaña guardada puede ser `blocks` (quien la dejó abierta antes de actualizar, o en el diseño viejo). Con diseño nuevo se muestra «Ahora»: nunca una pantalla vacía.
- «Atrás» desde Historial o Progreso va a «Ahora», como hoy.
- Lo que hoy lleva a Progreso o a Historial desde otra pantalla sigue llegando al mismo lugar.

## 2. Historial y Progreso
- Se va el selector «Sesiones | Progreso». Cada una con su título.
- Historial: a la derecha del título, **«Bloques»** (44 px para tocar).
- Progreso: el mismo contenido de hoy, con su botón de enviar.
- Cada una conserva lo suyo al ir y volver: búsqueda, filtros, ejercicio elegido.

## 3. Bloques
Pantalla encima de Historial, con «volver».
- **En curso**, más grande. Después, si hay, **Pausados** y **Borradores**. Después **Anteriores**, del más reciente al más antiguo. Al final **Archivados ▾**, plegado. Mismos grupos de hoy: un completado sin sesiones va en Archivados.
- Fila: cuadradito con su color · nombre corto (`shortBlockName`) · fechas · «N sesiones» (con objetivo, «4 de 12»). Fechas de `startedAt` y `completedAt`; si falta alguna, se omite, no se inventa.
- **«+ Nuevo»** arriba a la derecha.
- Vacío: «Sin bloques».

## 4. La hoja de un bloque
Se abre desde la lista **y desde el bloque de «Ahora»** (hoy ahí se abre el reporte con el diseño viejo).
- Nombre, sesiones y fechas; debajo, reps y RPE del bloque si los tiene.
- **COPIAR REPORTE** (volt): el texto de `generateBlockReport`, tal cual. Al copiar, «✓ COPIADO». Si copiar falla, se abre el texto.
- **Ver sus sesiones:** va a Historial filtrado por ese bloque. El filtro se ve como los demás («6A · Intensificación · Limpiar») y no se guarda.
- Sin sesiones: no aparece ninguno de los dos.
- **⋯:** Ver reporte · Editar · Activar, Pausar o Reanudar · Completar · Repetir bloque · Archivar o Borrar. Según el estado, con las mismas funciones, confirmaciones y respaldo previo de hoy.
  - **Repetir bloque** (como «Clonar» hoy): confirma, crea un borrador con los mismos parámetros y abre su edición. El original no cambia.
  - **Completar confirma siempre** con diseño nuevo. Sin plantillas: «¿Completar el bloque?», botón «Completar». Con plantillas: la confirmación de hoy (lista y «Completar y archivar»). No dice que sea irreversible: restaurar el respaldo «Antes de cerrar un bloque» (Ajustes → Datos) lo deshace, junto con todo lo registrado después.
  - **Archivar o Borrar:** el texto sale de `previewBlockDelete`. Un archivado al que «Archivar» no le haría nada no lo ofrece.

## 5. Crear y editar
Los mismos campos y reglas de hoy, con el estilo nuevo, salvo el **color**: no se ofrece. Al editar, el color guardado no cambia; al crear, el que ya pone el tipo elegido.

«Atrás» con cambios sin guardar pregunta, como hoy.

## 6. Tamaños
384 × 782, 384 × 680, 360 × 640 y 320 × 640. Nada se corta ni desborda hacia el lado; todo lo que se toca, 44 px o más.
