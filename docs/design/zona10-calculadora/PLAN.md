# Zona 10 — Calculadora

**Estado: aprobado por Ilan (27 diciembre 2026), sin implementar.** Mockups: `discos.png` y `fuerza.png` (datos inventados). Solo con «Diseño nuevo»; con el viejo, 0 diff.

> **Los puntos 1 (Cargar) y 3 (Sumar) los reemplaza [`DISCOS.md`](DISCOS.md)** (aprobado el 28 diciembre 2026, mockup `discos.png`). El cálculo (punto 2) se mantiene. **El punto 4 (Fuerza) lo reemplaza [`FUERZA.md`](FUERZA.md).**

Lo que más se usa es armar la barra. Por eso la pantalla abre en los discos, con un solo nivel de pestañas: **Cargar · Sumar · Fuerza**. En la barra inferior pasa a llamarse «Calculadora», con ícono de calculadora.

**Es una calculadora: no escribe historial, Equipo ni Ajustes.** Todo su estado vive en memoria. La pantalla no lleva encabezado ni engranaje. Las fórmulas de fuerza no cambian.

## 1. Cargar

> Reemplazado por [`DISCOS.md`](DISCOS.md). Queda como historia.
De arriba a abajo: el peso en grande, a su derecha **KG/LB** y **Barra N**; un lado de la barra con el número en cada disco; los discos de Equipo; los saltos; el teclado, siempre visible (7-8-9 arriba, como el de la sesión).

- **Peso:** se arma mientras se escribe. Abre con el último peso usado mientras la app siga abierta; si no hay, 100.
- **Saltos:** los de barra configurados en Ajustes → Teclado.
- **Barra:** parte con la de Equipo. Al tocarla, el teclado escribe ahí y los saltos pasan a 20 · 15 · 10 · 0 (en lb, 45 · 35 · 15 · 0). Admite cualquier peso (una máquina de 30). Vale solo aquí: no cambia Equipo.
- **KG/LB:** cambia el inventario y convierte la barra, como hoy. **Una unidad a la vez:** aquí no se mezcla.

### Pocos discos
- **Tocar un disco de la barra** = «ese no lo tengo»: queda como máximo uno menos de ese por lado, y se completa con otros. Ej.: 142,5 con barra de 20, de `25 · 25 · 10 · 1,25` a `25 · 20 · 15 · 1,25`.
- Su chip muestra el máximo **por lado** («25 ×1»). En 0, tachado y con borde punteado.
- **Tocar un chip:** sin límite → 0; con límite o en 0 → sin límite.
- El límite sigue al cambiar de peso. Se borra al cerrar la app **o tras 6 horas sin usar la calculadora**, para que no quede puesto el de otro entrenamiento; se revisa al abrir la pantalla y al volver a la app, no en cada toque.

### Cuando no calza justo
«No se arma con estos discos» y hasta dos botones: el peso más cercano por abajo y por arriba que **sí** se arma con esa barra y esos discos. Tocar uno lo escribe. Si solo existe uno, va uno. Bajo el peso de la barra, se ofrece la barra sola. Con el campo vacío, nada.

## 2. El cálculo
`calculatePlates` toma siempre el disco más grande y no vuelve atrás. Con pocos discos falla teniendo solución: 80 kg, barra de 20, inventario `{25: 2, 20: 4, 10: 4}` → pone 25, le faltan 5 y se rinde. Se arma con `20 · 10`.

- Si el cálculo de hoy da exacto, **el resultado es el mismo de hoy**.
- Si no, se busca otra combinación exacta: menos discos; a igualdad, la que tenga el disco más grande.
- Sumas en enteros (centésimas), sin errores de decimales, y sin trabarse con el inventario completo (12 discos distintos).
- Va en una función aparte. `calculatePlates` no cambia: `discosHasta` (portada) usa su resultado aproximado.
- `platesPerSide` la usa, así que mejora también el dibujo y el teclado de la sesión: donde hoy no hay dibujo, puede haberlo. Es a propósito.

## 3. Sumar

> Reemplazado por [`DISCOS.md`](DISCOS.md). Queda como historia.
Se tocan los discos que se ven puestos **en un lado** y da el total.

- Botones grandes por disco; tocar uno lo agrega. Tocar uno en la barra lo saca. «Vaciar» los saca todos.
- Todos los discos conocidos (incluido el de 1,25 lb), no solo los de Equipo, como hoy.
- El botón de unidad dice qué discos se ven (**Discos kg / Discos lb**) y **no borra los puestos**: aquí sí se mezcla. En la barra, los de la otra unidad llevan la suya.
- Total grande en la unidad de Equipo; la otra, chica debajo.
- «Barra N» es la misma de Cargar. Al tocarla, el teclado ocupa el lugar de los botones, con LISTO.

## 4. Fuerza

> Reemplazado por [`FUERZA.md`](FUERZA.md) (mockup `fuerza.png`). Queda como historia.
- Arriba, el **1RM estimado**; debajo **KG · REPS · RPE**; debajo la tabla: 1, 2, 3, 4, 5, 6, 8, 10 y 12 reps por @7, @8, @9 y @10. Entera, sin deslizar.
- La tabla es ayuda visual rápida: cuatro columnas. **Tocar el encabezado** alterna con @7,5 · @8,5 · @9,5.
- En blanco, la celda de la serie escrita, si está en la tabla.
- **Al tocar un campo**, el teclado reemplaza la tabla; quedan el 1RM y cinco cargas al RPE escrito (sin RPE, @8), con las reps de `tableReps`. LISTO vuelve a la tabla.
- **Tocar una carga** abre Cargar con ese peso puesto.
- **Sin RPE:** «Sin RPE: como si fuera al fallo». Mismo cálculo de hoy (Epley).
- Sin datos: campos vacíos y nada más.
- Redondeo a 2,5, como hoy. Sin buscador de ejercicio en esta pestaña.
- **Desde Progreso** se abre encima, con «volver», el nombre y el implemento, y la mejor serie que ya se elige hoy. El 1RM se redondea como en Progreso. Tocar una carga abre Cargar ahí mismo, encima; «volver» regresa a Fuerza y después a Progreso. Con polea, máquina u otro implemento sin barra, la carga no se toca.

## 5. Tamaños
- El teléfono de Ilan: **384 × 782**. Ahí todo entra sin deslizar, sin tocar el círculo central. También 360 × 640 y 320 × 640; si en esos no cabe, se achica primero el dibujo, después las teclas (mínimo 44 px).
- **El mockup muestra 7 discos; el inventario puede tener 12.** Con más de 7, dos filas de chips, sin deslizar hacia el lado, y el dibujo más bajo. Mínimo 44 px de alto al tocar.
- Muchos discos en la barra: se angostan hasta caber, con zona de toque suficiente. Si varios iguales no se distinguen, se agrupan con «×N».
- «Atrás» cierra primero el teclado, después la pantalla abierta encima. Entra en `gestoAtrasConectado`.

## 6. PR, en este orden
1. **Cálculo + Cargar + Sumar**, con la pestaña y el ícono. Fuerza muestra la calculadora de hoy.
2. **Fuerza**, incluida la entrada desde Progreso.
3. **Teclado de la sesión:** tocar un disco del dibujo para limitarlo y «×N» en el chip, con los mismos límites de Cargar.

## 7. Pruebas
- Cálculo contra fuerza bruta con inventarios al azar: si hay combinación exacta, se encuentra; nunca usa más discos de los que hay; siempre suma el peso; donde hoy da exacto, da lo mismo.
- Los pesos cercanos son de verdad los más cercanos.
- Usar la pantalla no escribe en Dexie ni en localStorage.
- Con «Diseño nuevo» apagado, 0 diff.
