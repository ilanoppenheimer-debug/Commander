# Retoques: lo que sigue con el aspecto anterior dentro del diseño nuevo

**Aprobado por Ilan (29 diciembre 2026), sin implementar.** Va después de #281. Mockup: `retoques.png` (datos inventados). Con el diseño anterior, 0 diff.

Solo cambia cómo se ve. **No cambia qué se guarda, ni cuándo.**

## Diferencias con el mockup
- **Segundos (1):** las teclas van **en el mismo orden que el teclado de peso** (7-8-9 arriba), con `KeypadGrid theme="ic"` y su ✓ para confirmar. El mockup las dibujó al revés: dos teclados distintos en la misma sesión harían equivocarse.
- **Duración inusual (3): no se hace.** En el diseño nuevo esa ventana no aparece: ya lo resuelve la hoja de cierre.

## 1. Teclado de segundos
- Arriba «SERIE N», «OBJETIVO» o «DESCANSO», y el nombre del ejercicio. Número grande, centrado, con su unidad.
- Segundos | Minutos como en el resto de la app. Cambiar de unidad sigue borrando lo escrito, y se recuerda la última usada.
- Mismos topes, borrado largo y vibración. Se usa en la serie por tiempo, el superset, el objetivo y el descanso del ejercicio.

## 2. Nota
- Hoja desde abajo: «NOTA» y el nombre del ejercicio (o la serie). El cuadro primero, los botones rápidos debajo y **GUARDAR**.
- Botones: Molestia, Cambio variante, Máquina ocupada, Fácil y Casi falla. Escriben el mismo texto de hoy. Sale «PR personal»: la app ya detecta las marcas.
- Con el teclado del teléfono abierto, el cuadro y GUARDAR quedan a la vista.
- Tope de 500: el contador aparece solo desde 400.
- **Tocar fuera o ✕ pregunta si la nota cambió**, igual que «atrás». Hoy se pierde sin avisar.
- Se usa en la serie, el ejercicio, la lista «Ejercicios» y el editor del Historial.

## 3. Actualizar plantilla
- Hoja: una línea por cambio. `140 × 5 → 145 × 5`; «Nuevo · 3 series»; «A → B» al reemplazar.
- «Lo que no hiciste hoy se mantiene. Antes se guarda una copia.» y **APLICAR**. Mientras guarda no se puede cerrar.
- Si falla, lo dice y no se cierra. Sin cambios: «No hay cambios».

## 4. Más
- **Salen los Saltos del teclado.** Ilan confirmó en su teléfono que el toque largo en − o + funciona. Lo guardado no se toca.
- **Revisar datos y Diagnóstico:** solo colores del diseño nuevo, y sin el título repetido. Mismas funciones, textos y orden.

## 5. Textos
- `blockTemplates.js`: «Vacío, definís todo manualmente» → «Vacío, defines todo a mano». Vale para los dos diseños: es una falta.

## Queda para después
El editor de plantillas (`PreSessionModal` y su selector). Necesita mockup propio.

## Pruebas
- Cada lugar que abre el teclado de segundos y la nota guarda exactamente lo mismo que antes.
- «Atrás», ✕ y tocar fuera en cada hoja.
- Capturas en 384 × 782, 384 × 680, 360 × 640 y 320 × 640. Todo lo que se toca, 44 px o más.
