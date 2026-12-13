# Iron Commander — Vocabulario y estilo de textos de UI
**v1.2 · 12 diciembre 2026** · Decidido por Ilan en la pasada de textos (#157 en adelante). Complementa el Marco Teórico; aplica también a NutriChef salvo que se decida otra cosa.

## Principios
- **Menos texto.** Aprovechar lo autoexplicativo, resumir, sacar explicaciones que el contexto ya da. El "por qué" solo si no es obvio. La app no explica sus códigos visuales (p. ej. qué significa cada color): se entienden por uso.
- **Español de Chile con tú.** Nunca voseo ("podés", "Generá", "¿Pedís?", "Renombrá"). Test guardián `uiCopy.test.js` lo prohíbe en `src/`.
- **Voz impersonal y corta** en avisos y errores: "No se pudo…", no "No pude…". La app no es una persona.
- **Plurales reales** con `plural(n, uno, varios)`: nunca "(s)" ni "1 avisos".
- **Sentence case** en títulos y botones: "Importar rutina", no "Importar Rutina". Sin versiones internas en la UI ("v4").
- **Nunca mostrar valores crudos de datos** (`active`, `main_lift`, `draft`…): siempre pasan por un mapa a su etiqueta en español. El valor guardado no cambia.
- **Neutral respecto del proveedor del Coach.** La UI nunca nombra a Claude ni a "Claude Project": el Coach puede ser una persona o cualquier IA. Se dice "Coach" o nada ("Copiar" ya implica para quién es). El formato de importación es de Iron Commander, no de un proveedor.
- **Los textos exportados no cambian** por una pasada de UI (reporte de sesión, CONTEXTO, Enviar al Coach, reporte de bloque, tiempos por ejercicio, `PEDIDO_TEXT`, chips de nota que se guardan en la nota). Son contrato con el Coach.

## Términos
| Concepto | Término | Notas |
|---|---|---|
| Una tanda de repeticiones (10 sentadillas) | **serie** | Término único en la UI. "set" no se usa como término general. |
| El grupo de series de un mismo ejercicio | **el ejercicio** | No "set". La tarjeta y "Finalizar ejercicio" ya lo muestran así. |
| Tipos de serie | **top set, back-off, drop set, warmup, AMRAP** | Jerga de gym: se quedan en inglés (excepción aceptada). |
| Lo que se hace en el gym, de inicio a fin | **sesión** | Sin "Misión" ni "Registro". |
| Empezar una sesión | **Iniciar** | Un solo verbo (no "Comenzar" ni "Empezar a entrenar"). |
| Terminar una sesión | **Finalizar sesión** | |
| Lo guardado en la app para iniciar sesiones | **plantilla** | |
| Lo que manda el Coach | **rutina** | La pestaña se sigue llamando "Rutinas". |
| Copia de seguridad | **respaldo** | Nunca "backup" en la UI. |
| Quitar algo recuperable (Papelera/Deshacer) | **Borrar** | |
| Quitar algo definitivo | **Eliminar para siempre** | |
| Categoría de un ejercicio (`tag`) | **Tipo**: Principal / Secundario / Accesorio / Aislamiento / Acondicionamiento; **Sin tipo** si es implícito | Solo la etiqueta en pantalla; el valor guardado y el `[accessory]` del reporte no cambian. |
| Estado de un bloque | **Borrador / Activo / Pausado / Completado / Archivado** | Etiqueta de `status`; el valor guardado no cambia. |

## Inglés
- **Se queda en inglés la jerga de entrenamiento** que se usa así en un gimnasio en Chile: top set, back-off, RPE, AMRAP, drop set, superset, deload, warmup y similares.
- **Va en español lo propio de la app**: botones, avisos, estados, nombres de pantallas.
- **Nombres de ejercicio**: según el Catálogo (en castellano). Si alguno es más cómodo en inglés, se decide en el Catálogo, no en una pasada de textos.
