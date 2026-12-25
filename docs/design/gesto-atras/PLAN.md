# Gesto «atrás» de Android

Hoy «atrás» saca de la app en vez de cerrar lo que está encima. Solo «Diseño nuevo»; con el viejo, nada cambia.

## Reglas
- «Atrás» cierra solo lo de más arriba y hace lo mismo que su ✕. Mientras guarda o inicia, nada.
- Pregunta donde se perdería algo escrito, y solo si hay cambios: editor de sesión, pegar rutina, reporte y contexto editados, crear o editar bloque, crear ejercicio, nota y renombrar. La ✕ sigue igual. En los teclados de peso y tiempo no pregunta.
- Sin nada abierto vuelve a la primera pestaña; en la primera, sale de la app. Nunca atrapa al usuario.
- Con sesión en curso no la cierra ni pierde lo escrito.
- Escape y «atrás» no cierran dos cosas de una vez.

## Cómo
- `CloseWatcher`, sin dependencias. Si el navegador no lo tiene, o crear el watcher falla, la app queda como antes.
- **Un solo watcher** para toda la app (`src/utils/atras.js`). Lo abierto forma una pila por z-index; «atrás» llama a la de arriba y se vuelve a armar.
- Por qué uno solo: varios watchers creados sin un toque previo, el navegador los cierra juntos (medido en Chromium 158).
- Se crea siempre en el turno siguiente: uno creado dentro de un `keydown` recibe ese mismo Escape.
- Con watcher, Escape llega por él: los `keydown` de las capas conectadas quedan quietos (solo con `CloseWatcher` y «Diseño nuevo»).
- No se usa el evento `cancel`.

## Inventario y cortes

| Qué | Antes se cerraba con | «Atrás» | Corte |
|---|---|---|---|
| Pestañas | — | vuelve a Rutinas | 1 |
| Hojas de sesión (menús, ordenar, ajustes, series de superserie, descanso) | tocar fuera, Escape | cerrar | 1 |
| Hojas de historial (menú, filtrar, ejercicios) | ✕, tocar fuera, Escape | cerrar | 1 |
| Detalle, Progreso encima, calculadora | «volver», Escape | volver | 1 |
| Editor de sesión | Cancelar, Escape | Cancelar (pregunta si hay cambios) | 1 |
| Hoja de cierre | por capas, Escape | igual; guardando, nada; el nombre en edición se conserva | 1 |
| Pegar rutina | ✕, Escape | pregunta si hay algo que perder; iniciando, nada | 1 |
| Reporte y contexto | ✕, Escape | pregunta si está editado | 1 |
| Confirmaciones | Cancelar, Escape | Cancelar | 1 |
| «Descanso terminado» | tocar | apagar | 1 |
| Teclado de peso y su selector de incrementos | ✕, tocar fuera, Escape | primero el selector | 2 |
| Teclados de tiempo (serie y editor) | ✕, tocar fuera | su ✕ | 2 |
| Nota | ✕, tocar fuera | su ✕; pregunta si cambió | 2 |
| Selector de ejercicio y crear ejercicio | ✕, Escape | su ✕; crear pregunta si hay algo escrito | 2 |
| Ajustes, importar Strong, registros | ✕, Escape | su ✕; importando, nada | 2 |
| Importar plantilla, borrar plantilla, restaurar y papelera | ✕, Escape | su ✕ | 2 |
| Bloques (crear, editar, reporte), actualizar plantilla | ✕, tocar fuera | su ✕; crear y editar preguntan si hay cambios; guardando, nada | 2 |
| Menú ⋯ y renombrar plantilla | tocar fuera, Escape | cerrar; renombrar pregunta si cambió | 2 |

Los avisos (toasts) no se cierran con «atrás».

Los dos cortes están hechos. Toda hoja o modal se conecta con `useAtras` (o `atras=` en `<Modal>`): `tests/gestoAtrasConectado.test.js` falla si aparece una ventana sin conectar. Lo que solo existe en el diseño viejo queda anotado en el inventario de esa prueba.

Precisiones del corte 2:
- «Guardando o importando, nada» incluye respaldar en Drive, restaurar, resetear y aplicar o deshacer en «Revisar datos».
- Importar de Strong pregunta solo si ya se decidió qué hacer con algún ejercicio.
- Crear o editar bloque pregunta si cambió algo respecto de como se abrió (al crear, respecto del tipo elegido).

## Pruebas
- **Chromium (con Escape, que es el mismo pedido de cierre):** cada fila, las pilas, guardando, diseño viejo y sin `CloseWatcher`.
- **Solo en el teléfono:** el gesto y el botón reales, la app instalada, salir desde la primera pestaña, con el teclado del sistema abierto, la alarma tras apagar la pantalla y que rearmar el watcher funcione igual que con Escape.
