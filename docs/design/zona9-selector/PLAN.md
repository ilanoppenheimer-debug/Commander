# Zona 9 — Selector de ejercicios

**Estado: implementado.** Aprobado por Ilan (27 diciembre 2026). Mockup: `selector.png` / `selector.html`. Solo con «Diseño nuevo»; con el viejo, 0 diff.

Se usa entrenando y a la rápida: se encuentra primero el músculo y después el nombre.

## 1. La pantalla
De arriba a abajo, a pantalla completa y sin nada que se deslice hacia el lado:
1. «EJERCICIO», **+ Crear** y ✕.
2. **Buscador.** El teclado sale solo al tocarlo. Texto de 16 px o más.
3. **Tres pestañas** de 46 px: **Recientes**, **Favoritos** y **Todos ▾**. La elegida, en blanco.
4. **La lista.** Es lo único que se desplaza; lo de arriba queda fijo.

Abre siempre en Recientes. Sin pie de página ni contador.

**Todos ▾** es un selector: al tocarlo despliega Todos, Pecho, Espalda, Piernas, Hombros, Brazos, Core y Cardio, con su dibujo. Al elegir, la pestaña queda activa y dice el grupo. Al volver a abrir el selector parte otra vez en «Todos». Si no cabe, el menú se desplaza por dentro.

## 2. Las filas
- Dibujo del músculo (tarjeta de 48 px), nombre y, debajo, el implemento. Mínimo 60 px. Tocar la fila lo elige.
- El corazón junto al nombre, si es favorito.
- **⋯** de 44 px: Favorito (o «Quitar de favoritos»), Editar y, solo en los propios, Eliminar, que ahora pregunta. Eliminar solo lo saca del selector: las sesiones, las plantillas y los datos del ejercicio se conservan, y el aviso lo dice. **Desaparece el toque largo.**
- **Familias:** en Todos y en los grupos, como hoy: una fila con «N variantes» que se despliega. Una familia de una sola variante es una fila normal. Las variantes van sin dibujo, bajo su familia. En Recientes y Favoritos, lista plana.
- Implemento: el que se usaría al agregarlo (`defaultImplement`). Si no hay, nada.

**Recientes:** los de las últimas 4 semanas, del más nuevo al más antiguo, sin repetir el mismo ejercicio escrito distinto. Si no hay, los últimos 20 distintos de todo el historial. Sin historial, abre en Todos.

**Buscar:** esconde las pestañas y busca en todo, por nombre y por familia, sin tildes. Resultados en filas planas con su dibujo: primero los que empiezan con lo escrito. Al final, «+ Crear «texto»», salvo que ya exista uno con ese nombre; el formulario se abre con ese nombre escrito. Borrar el texto vuelve a la pestaña donde se estaba.

**Vacíos:** Favoritos, «Sin favoritos»; un grupo, «Sin ejercicios».

## 3. Los dibujos
`musculos.svg`: siete grupos y «sin grupo» (cuerpo sin nada encendido). En un archivo aparte en `src`, para cambiarlos sin tocar nada más.
- Músculo en `ic-text`, cuerpo en gris `#454B54`. Sin colores por grupo: el color ya significa discos e intensidad.
- Decorativos para lectores de pantalla; el grupo se dice en texto.
- El grupo de cada ejercicio sale de la misma regla de hoy (`muscleOf`). No se guarda nada.

## 4. Dos marcas distintas
- **Corazón:** favorito del selector. Es el dato `favorite` que ya existe; los marcados antes siguen.
- **Estrella:** Progreso y las marcas de la portada. No cambia.
- Son independientes: tocar una no toca la otra.

## 5. Modo «solo elegir» (`pickOnly`)
Sin + Crear, sin ⋯ y sin «+ Crear «texto»». Los corazones se ven, pero no se tocan. No escribe nada.

## 6. Lo que no cambia
- Lo que recibe quien lo abre: nombre e implemento. Los tres lugares del diseño nuevo: sesión, editor del historial e importar rutina.
- La lista de ejercicios, las familias y el formulario de crear y editar, que sigue con su diseño actual hasta tener mockup propio.
- «Atrás»: cierra primero ⋯ o el menú de grupos, después el selector. Escape, igual. Entran en la prueba de guardia.
