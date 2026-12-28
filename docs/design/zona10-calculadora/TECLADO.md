# Zona 10 — PR 3: «hay / no hay» en toda la app y discos en el teclado de la sesión

**Aprobado por Ilan (28 diciembre 2026).** Mockup: `teclado.png`. Solo con «Diseño nuevo». Donde difiera de `DISCOS.md`, manda este.

## 1. Una sola regla de discos
Con diseño nuevo, en toda la app: un disco **hay** (cantidad mayor que 0) o **no hay**, y los que hay son de sobra. Vive en una función compartida; hoy está dentro de `Cargar`.

| Dónde | Usa los límites de ese rato |
|---|---|
| Calculadora | Sí |
| Teclado de la sesión y dibujo de la serie en curso (barra, landmine y lastre) | Sí, los mismos |
| Portada (marcas) | No: es un registro, no lo que vas a cargar |

La portada sigue acercándose sin pasarse cuando el peso no se arma exacto. El número que se muestra es siempre el real.

## 2. Límites compartidos
- Son los del store de la calculadora: lo que se limita en la sesión vale en Cargar y al revés. Reemplazan a `discsOffStore`, que se borra.
- Las 6 horas se revisan también al abrir el teclado de la sesión y al volver a la app. Usar el panel de discos cuenta como uso.
- **Volver a lo normal es una flecha en círculo** (`RotateCcw`, 44 px, `aria-label` «Usar todos los discos»), que aparece solo si hay límites en la unidad en uso. Reemplaza al texto «Quitar límites» en todas partes:
  - En el teclado, junto a «Por lado · barra 20».
  - En Cargar, al lado de «Discos ▾», **en lugar del punto volt**.
  - En la hoja «Discos que hay» ya no hace falta: se quita el texto.

## 3. El panel de discos del teclado
Cambia solo el panel. Teclas, saltos, campos, SIG, ✓ y papelera quedan igual, y sigue abriéndose con el ícono de KG.
- **La barra con el número en cada disco** (la de Cargar). Se van la lista «25 · 25 · 10» y la fila de chips.
- Debajo, una fila de alto fijo: «Por lado · barra 20».
- **Tocar un disco** lo marca, y la fila pasa a «De 25 por lado, hoy» con 0 hasta los puestos, y **Todos** (si el texto no cabe, «De 25, hoy»). Mismas reglas que en Cargar: se cierra al elegir, al escribir, al tocar fuera y con «atrás».
- **No se arma:** el texto y los pesos más cercanos. Tocar uno lo escribe en KG, como la tabla de Fuerza; no marca la serie ni avanza de campo.
- **Landmine:** su dibujo y los discos de un extremo, sin restar la barra. Se tocan igual («De 20, hoy»), y el límite cuenta los de ese extremo.
- «Atrás», en orden: el selector de saltos, la fila del disco, el teclado.
- En pantallas bajas se achica el dibujo. El teclado completo cabe en 640 px de alto sin deslizar.

## 4. Ajustes → Equipo
Con diseño nuevo, «Inventario de discos» pasa a **«Discos que hay»**: un botón que abre la misma hoja de la calculadora. Sin cantidades ni contador. Se guarda igual (`DISCOS.md` §1): misma clave y forma, sin migración. Las cantidades guardadas no se tocan al abrir ni al actualizar la app; solo cambia el disco que se toca. Con el diseño viejo, como hoy.

## 5. La barra
- La barra escrita en la calculadora vuelve a la de Equipo tras 6 horas sin usarla, junto con los límites.
- **Cargar abierto desde Progreso** parte siempre con la barra de Equipo, y lo que se cambie ahí no pasa a la pestaña.

## 6. Fuerza
Con un RPE escrito menor que 6: «RPE menor que 6: como al fallo», en el lugar de «Sin RPE: como al fallo». El cálculo no cambia.
