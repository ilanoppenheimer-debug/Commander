# Zona 10 — Fuerza

**28 diciembre 2026.** Mockup: `fuerza.png` (datos inventados). **Reemplaza el punto 4 de `PLAN.md`.** Mismo estilo que Cargar: pestañas y teclado sin cajas, número centrado, aire. Solo con «Diseño nuevo». Las fórmulas son las de `strengthMath`: sin cálculo nuevo.

## Pantalla
- **1RM estimado** grande y centrado; debajo, «1RM estimado, kg» (la unidad de Equipo).
- **Kg · Reps · RPE**, tres campos.
- **La tabla:** 1, 2, 3, 4, 5, 6, 8 y 10 reps por **@7 · @8 · @9**. Es ayuda visual rápida: sin líneas ni cajas, y sin deslizar.
- **Tocar el encabezado** alterna con @7,5 · @8,5 · @9,5.
- En blanco, la celda de la serie escrita, si está a la vista.
- Pesos a 2,5, como hoy.
- **Tocar una carga** abre Cargar con ese peso puesto.

## Escribir
- Al tocar un campo, el teclado reemplaza la tabla. El número activo va en volt; el primer dígito lo reemplaza.
- Quedan a la vista el 1RM y cinco cargas (reps de `tableReps`) al RPE escrito. Sin RPE, o si es menor que 6, a @8. También abren Cargar.
- Tocar otro campo pasa a ese. **LISTO** y «atrás» vuelven a la tabla.

## Casos
- **Sin RPE:** el cálculo de hoy (Epley) y, bajo el número, «Sin RPE: como al fallo».
- **Sin kg o sin reps:** «—» en el número y en la tabla.
- Lo escrito sigue ahí al cambiar de pestaña. En memoria: no se guarda nada.

## Desde Progreso
- Se abre encima, con «volver», el nombre del ejercicio y «1RM estimado, kg · Barra». Trae la mejor serie que ya se elige hoy y redondea el 1RM como Progreso.
- No pisa lo escrito en la pestaña Fuerza.
- Tocar una carga abre Cargar encima, sin pestañas; «volver» regresa a Fuerza y después a Progreso. Solo con barra y smith: en landmine se carga un solo extremo, y en el resto no hay barra que armar. Ahí las cargas no se tocan.

## Tamaños
Los mismos de `DISCOS.md` §6. Si falta alto, primero se achica el número y luego el alto de las filas. Para tocar, 44 px donde quepa; en las filas de la tabla, no menos de 36, sin espacio muerto entre ellas.
