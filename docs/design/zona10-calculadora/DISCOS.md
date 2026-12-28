# Zona 10 — Cargar y Sumar, versión final

**Aprobado por Ilan (28 diciembre 2026)** después de probar el PR 1 en el teléfono. Mockup: `discos.png`. **Reemplaza los puntos 1 y 3 de `PLAN.md`**; el cálculo (punto 2) se mantiene. Solo con «Diseño nuevo».

**Por qué cambia:** las dos pantallas cansaban la vista (más de 30 cosas para tocar en Cargar), el número quedaba apretado contra el borde, y las cantidades de Equipo daban «No se arma» sin explicarlo. Una cantidad que nadie actualiza termina siendo falsa.

## 1. Discos: hay o no hay
- La calculadora usa de Equipo **qué** discos hay (cantidad mayor que 0), no cuántos. Se suponen de sobra. Ej.: 180 sin 25 ni 20 = `15 ×5 · 5` por lado.
- **«Discos ▾»**, en Cargar y en Sumar, abre la hoja «DISCOS QUE HAY»: grandes (25 · 20 · 15 · 10) arriba y chicos abajo. Tocar uno lo apaga o lo enciende. **LISTO** cierra. En lb: grandes 45 · 35 · 25 · 10; chicos 5 · 2,5 · 1,25.
- En la hoja está el cambio **kg / lb**. En Cargar cambia la unidad del peso; en Sumar, los discos que se ven, sin borrar los puestos.

### Qué se guarda
Lo encendido y apagado **queda guardado** en el `inventory` de siempre, con `setInventory`: misma clave, misma forma, sin migración.
- Apagar escribe 0 en ese disco. Encender escribe su cantidad de `DEFAULT_INVENTORY_STATE`. Los demás discos y la otra unidad no se tocan.
- Solo escribe al tocar un disco en la hoja. Abrir la calculadora, calcular o limitar no escribe nada.
- Todo lo demás sigue en memoria.

## 2. Límite de ese rato
Hay discos, pero están ocupados.
- Tocar un disco de la barra lo marca y muestra, debajo del dibujo, «De 25 por lado, hoy»: 0, los números menores que los puestos, y **Todos**. Con más de tres números, sin el texto, para que quepa en una fila (el nombre queda en `aria-label`); como máximo 0 y los cuatro más altos.
- La fila se cierra al escribir, al tocar fuera y con «atrás».
- Se borra tras 6 horas sin usar la calculadora.
- En la pantalla principal no hay lista de límites. Solo un **punto volt junto a «Discos»** cuando existe alguno en la unidad en uso. En la hoja, ese disco lleva «×N» y aparece «Quitar límites».
- Apagar un disco borra su límite.

## 3. Cargar
Pestañas sin caja (subrayada la activa) · el número · la fila `kg · Barra 20 ▾ · Discos ▾` · el dibujo · una fila de 46 px que casi siempre está vacía · el teclado sin cajas.
- **Número centrado**, con margen arriba y a los lados. A sus lados, **−2,5** y **+2,5**: el salto chico de barra de Ajustes → Teclado, escrito en el botón. Con números largos se achica; nunca choca con ellos.
- **Se van** los chips de discos y la fila de cuatro saltos.
- **Barra ▾:** el teclado escribe ahí, y en la fila de 46 px aparecen 20 · 15 · 10 · 0.
- La fila de 46 px guarda siempre su lugar: nada salta al aparecer.
- «No se arma con estos discos» y los pesos cercanos, igual que antes. Con todos los discos apagados, se ofrece la barra sola.

## 4. Sumar
- El total, centrado. La misma fila `kg · Barra 20 ▾ · Discos ▾`. «Vaciar», debajo del dibujo a la derecha, solo si hay discos puestos.
- Los botones son **anillos**: grandes arriba y chicos aparte, más pequeños. **Solo los discos que hay.** Al apagar uno que ya está puesto, sigue en la barra.
- La equivalencia en la otra unidad aparece solo si se mezclan.

## 5. Barra en lb
Al cambiar de unidad vale la equivalencia de gimnasio, en ambos sentidos: 20 kg = 45 lb y 15 kg = 35 lb. Cualquier otro peso se convierte como hoy. En Sumar, la barra va siempre en la unidad de Equipo, aunque Cargar esté en la otra.

## 6. Tamaños
384 × 782 (instalada) y **384 × 680 (en el navegador, donde Ilan prueba)**; también 360 × 640 y 320 × 640. Sin deslizar y sin tocar el círculo. Si falta alto se achica el dibujo, no el margen del número. Todo lo que se toca, 44 px o más.

## 7. Lo que sigue
- **PR 2, Fuerza:** mismo estilo (pestañas y teclado sin cajas, número centrado). El mockup `fuerza.png` se rehace antes de implementarlo.
- **PR 3:** «hay / no hay» también en el dibujo y el teclado de la sesión, la portada y Ajustes → Equipo (con diseño nuevo, sin cantidades).
