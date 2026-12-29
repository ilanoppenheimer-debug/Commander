# Sesión activa — Ordenar, agregar y editar ejercicios

**Aprobado por Ilan (28 diciembre 2026), sin implementar.** Va antes que Ajustes (zona 12). Mockup: `ordenar.png` (datos inventados). Solo con «Diseño nuevo»; con el viejo, 0 diff.

Hoy todo existe, pero repartido: Ordenar está escondido en el ⋯ de la cabecera, un ejercicio que cruza un superset lo separa, y el que se agrega queda cerrado al final.

**No cambia la forma de los datos.** Solo el orden de `exercises` y dónde se inserta uno nuevo. Sin schema ni migraciones.

## 1. Cabecera
- El ⋯ se reemplaza por el botón **Ordenar**: lista con flechas, 44 px, con fondo, `aria-label` «Ordenar y editar ejercicios». Abre directo la pantalla «Ejercicios».
- **Ajustes sale de la sesión activa.** Se abre desde «Ahora», también con una sesión en curso. No se usa un engranaje para ordenar: ese dibujo ya es Ajustes.
- `SessionMenuSheet` y `OrderSheet` dejan de usarse.

## 2. Pantalla «Ejercicios»
- Una fila por ejercicio: nombre y «✓ 4 series» o «1 de 3 series». Un superset es **una sola unidad**, con sus miembros adentro.
- **Arrastrar desde las rayas** (zona de 44 px o más). El resto de la fila desliza la lista. Al acercarse a un borde, la lista avanza sola. Sin dependencias nuevas: eventos de puntero.
- **Nada separa un superset al ordenar:** un ejercicio suelto pasa por encima o por debajo del grupo, nunca por el medio.
- El orden se guarda **al soltar**, una sola vez. Si el gesto se cancela, queda como estaba.
- **+ Ejercicio** al final de la lista: el nuevo aparece en ella y no se abre.
- **LISTO**, «volver» y el gesto atrás cierran. No hay nada que confirmar. Vuelve a la sesión con el mismo ejercicio abierto.

## 3. Tocar uno
**Ejercicio suelto:** Subir · Bajar · Reemplazar · Implemento, descanso y tipo · Agregar ejercicio · Unir con el de abajo · Nota · Borrar.
- Subir y Bajar son la alternativa a arrastrar. Saltan un superset entero, y se apagan en los extremos.
- «Unir con el de abajo» solo si abajo hay algo con que unir.
- Borrar funciona igual que hoy, con su «Deshacer».

**Miembro de un superset:** lo mismo, pero Subir y Bajar lo mueven **dentro del grupo**, sin «Unir». «Agregar ejercicio» lo pone después del grupo, suelto.

**Encabezado DUETO / TRÍO:** Subir · Bajar (el grupo entero) · Unir el siguiente · Separar.

El ⋯ de la tarjeta abierta sigue donde está y suma «Agregar ejercicio».

«Agregar ejercicio», en el ⋯ y en la hoja, pone el nuevo **justo después** de ese ejercicio (de su superset, si está en uno).

## 4. Al agregar
| Desde | Dónde queda | Después |
|---|---|---|
| «+ Ejercicio» de la sesión | Al final | Aviso: **INICIAR AHORA** / **ORDENAR** |
| …y se toca INICIAR AHORA | Justo después de lo que está abierto | Se abre y la pantalla baja hasta él |
| «Agregar ejercicio», desde la tarjeta | Justo después | Se abre y la pantalla baja hasta él |
| «Agregar ejercicio», desde la lista | Justo después | Sigue en la lista |
| «+ Ejercicio» de la lista | Al final | Sigue en la lista |

**El aviso:** abajo, sobre la barra, sin bloquear nada. «FACE PULL agregado al final».
- INICIAR AHORA lo mueve justo después de la unidad abierta en ese momento (después del grupo y suelto, si es un superset), lo abre y baja hasta él. Vale la que se ve al tocar el botón: el en curso, una elegida a mano o la retenida por el descanso. Si ya estaba justo debajo, solo se abre. Queda abierto aunque haya subido por encima de otro pendiente, cuenta como elegido a mano y «Sigue» se recalcula sin tocar el tiempo.
- ORDENAR abre la pantalla «Ejercicios». Con ORDENAR, o ignorando el aviso, queda al final.
- Se va solo a los 8 segundos, o antes si se toca otro ejercicio, se abre el teclado o se agrega otro (queda el aviso del último). Ignorarlo deja el ejercicio al final, cerrado.
- Si el nuevo ya quedó abierto por ser el único pendiente, no hay aviso.
- No tapa «Deshacer» ni el descanso.

**Lo que estaba a medias no se toca.** Al terminar el nuevo, el ejercicio en curso vuelve a ser el que diga la regla de hoy.

**Con una serie por tiempo corriendo,** nada le quita la tarjeta: el aviso solo ofrece ORDENAR, y «Agregar ejercicio» agrega sin abrir. Abrir la pantalla «Ejercicios» no puede cortar el cronómetro ni soltar el bloqueo de pantalla: la tarjeta sigue montada debajo.

## 5. Reglas de datos
- `moveExercise` y `addExercise` del diseño viejo quedan iguales. Mover por unidades e insertar en una posición van en acciones o parámetros aparte.
- Mover no cambia series, marcas de hecho, notas, plan del Coach, `supersetId`, `finishedAt` ni ids. Mover por unidades nunca cierra ni reabre un ejercicio.
- Descanso y cronómetros siguen con su ejercicio.
- Recargar justo después de mover o agregar conserva el orden.

## 6. Pruebas
- Fuzz: listas al azar con sueltos, duetos y tríos, y movimientos al azar. Siempre los mismos ejercicios con el mismo contenido, y los mismos grupos con sus miembros juntos.
- Los cuatro caminos de agregar, el aviso y su cierre, y la serie por tiempo corriendo.
- Arrastrar en navegador real con táctil: soltar, cancelar y lista más larga que la pantalla.
- 384 × 782, 384 × 680, 360 × 640 y 320 × 640.
