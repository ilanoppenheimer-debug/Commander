# Zona 9 — Crear y editar un ejercicio

**Estado: implementado.** Aprobado por Ilan (27 diciembre 2026). Mockup: `formulario.png` / `formulario.html`. Solo con «Diseño nuevo»; con el viejo, 0 diff.

Se crean pocos ejercicios. La **familia** es lo que mantiene la lista ordenada: va arriba y la app la propone.

**Cambia el aspecto y el orden, no lo que se guarda.** Las reglas de hoy (qué se escribe, cuándo, y qué no se toca) son las de `CreateExerciseModal`. Los campos sin formulario se conservan como están.

## 1. Crear
Pantalla completa, de arriba a abajo:
1. «NUEVO EJERCICIO» y ✕.
2. **Nombre.** Al abrir con «+ Crear», el teclado no sale solo.
3. **Familia:** una fila que abre su hoja (sección 2).
4. **Músculo:** ocho tarjetas con los dibujos del selector y «Otro» (`sin-grupo`). Si la familia ya tiene músculo, se ve solo ese, con «Lo pone la familia».
5. **Implemento:** los nueve, con los de la familia primero. Obligatorio, como hoy.
6. **Un lado a la vez:** un interruptor para el implemento elegido. Sin implemento, apagado y sin poder tocarse. Al cambiar de implemento, vuelve a lo que corresponda a ese.
7. **CREAR**, fijo abajo. Se enciende con nombre, músculo e implemento. Con el teclado abierto se esconde.

**El nombre ya existe:** «Ya existe **X**» y un botón «Usar ese». No se puede crear.
**Se parece a otro:** «¿Es **X**?», «Sí, usar ese» y «No, es otro», que además pone la familia de X, como hoy.

**Familia propuesta:** si no hay familia elegida y el nombre contiene entero el de una existente («Remo con cable bajo» → Remo), la fila muestra «¿Remo?». Tocarlo la elige. Nunca se pone sola. Si hay varias, la de nombre más largo; si ninguna calza, nada. Por palabras completas («Remolque» no propone Remo). Editando, solo en los propios que van solos.

## 2. La hoja Familia
Buscador (el teclado sale al tocarlo) y la lista con su dibujo y «N variantes»: primero «Ninguna» («Va solo en la lista»), después la elegida y el resto por orden alfabético. Al escribir algo que no existe: «+ Nueva familia «texto»». Al tocar una, se elige y se cierra.
En una variante de la tabla no hay «Ninguna», como hoy.

## 3. Editar
«EDITAR» y los mismos campos ya puestos; abajo, **GUARDAR**.
- **Del catálogo o de la tabla:** el nombre se ve como título, sin poder cambiarse. De la tabla: solo familia, músculo cuando corresponde y «Un lado a la vez con», con los implementos que ofrece.
- **Propio:** el nombre se puede cambiar.
- **Con más de un implemento posible,** «Un lado a la vez con» es una fila de botones de varios a la vez, en lugar del interruptor.
- **Músculo de una familia propia:** «Cambia en sus N variantes», antes de guardar.

## 4. Cambiar el nombre
Al guardar con otro nombre, una pantalla antes de tocar nada: el nombre viejo, el nuevo, y cuántas sesiones y plantillas se actualizan.
- **Nombre libre:** botón **CAMBIAR**, volt.
- **Ya existe:** «Se une con uno que ya existe. Los dos historiales quedan como un solo ejercicio.» Botón **UNIR**, rojo.
- Debajo, **CANCELAR**, que vuelve al formulario con lo escrito.
- Mientras trabaja, los botones se apagan y «atrás» no hace nada.
- Los errores de hoy se conservan, con sus textos.
- **Pendiente de decidir, igual que en el viejo:** lo editado (músculo, implemento, familia, un lado) se escribe con el nombre viejo antes de esta pantalla, y CANCELAR no lo deshace. Renombrar a uno del catálogo reemplaza los datos guardados de ese (favorito incluido) por los del renombrado.

## 5. Lo demás
- ✕, «atrás» y Escape preguntan si hay cambios. La hoja Familia se cierra primero.
- Entra en la prueba de guardia. Funciona desde los tres lugares que abren el selector.
