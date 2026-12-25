# Zona 8 — «Ahora» y el botón central

**Estado: por implementar.** Aprobado por Ilan (25 diciembre 2026). Mockup: `ahora.png` / `ahora.html`. En lo visual manda el mockup; en el comportamiento, este texto. Solo con «Diseño nuevo»; con el viejo, 0 diff. Las cifras del mockup son inventadas.

**La idea:** la primera pestaña muestra lo que has levantado y da un motivo para abrir la app sin ir a entrenar. El botón central es siempre «entrenar». Nada se repite entre los dos.

## 0. Cambia una regla
Hasta ahora la app no detectaba récords. **Desde aquí sí muestra marcas**, con un límite: una marca es un hecho (levantaste más que antes), no una opinión. La app sigue sin juzgar («vas bien», «estás atrasado»), sin comparar con el plan y sin decir qué sesión toca. **Los textos para el Coach no cambian.**

## 1. Las marcas (lógica)
Funciones puras sobre el historial. **No se guarda nada:** se calculan al mostrar, así que corregir o borrar una sesión las corrige solas.

**Series que cuentan:** hechas (`completed !== false`), sin calentamiento, con reps. La identidad del ejercicio es la de siempre (nombre normalizado + implemento).

**Total:** Sentadilla, Press Banca y Peso Muerto, **con barra**. Son esos nombres del catálogo, sin variantes: ni con pausa, ni Smith, ni mancuerna. Una aparición sin implemento cuenta solo si ese ejercicio no tiene otro implemento en el historial.
- Cada uno: el mayor peso levantado, a cualquier número de reps.
- Total: la suma. Si falta uno, el total dice «—» y los otros dos se ven igual.
- **Estimado:** la suma de los tres 1RM que recibe el Coach (`numeroDelCoach`). Si falta alguno, no aparece.

**Tabla de un levantamiento:** para 1, 2, 3, 4, 5, 6, 8, 10 y 12, el mayor peso con **esas reps o más**, con su fecha (la primera vez que se logró). Así nunca sube al aumentar las reps.

**Últimas marcas:** solo los ejercicios con estrella (`fijados`, con su misma regla cuando no hay ninguna). Una serie es marca si ninguna **sesión anterior** la iguala o supera a la vez en peso y reps, y además hay con qué compararla:
1. existe una serie anterior con esas reps o más y menos peso → «Antes» es la de mayor peso entre ellas, escrita con las reps de la marca; o
2. si no, existe una con el mismo peso y menos reps → «Antes» es esa.

- Sin nada con qué comparar no es marca: la primera vez de un ejercicio no lo es.
- Con peso, solo de 1 a 12 reps. En peso corporal compite el lastre, y sin lastre no hay tope de reps.
- Por tiempo: la serie más larga, si supera a todas las anteriores.
- Una por ejercicio y sesión: la de mayor 1RM estimado y, si no hay, la de más peso.
- Orden: de la más nueva a la más antigua; las 3 primeras. **En volt, solo las de la última sesión del historial.**

## 2. Portada
De arriba abajo:
1. IRON CMDR y ⚙.
2. Bloque activo: cuadradito, nombre corto y «Sesión N» (o «N/objetivo», como hoy). Toca → reporte del bloque. Con varios, una línea cada uno. Sin bloque, nada.
3. **Total**, con «kg de total» y «Estimado N».
4. Los tres levantamientos. Tocar uno abre su tabla.
5. **ÚLTIMAS MARCAS.** Tocar una abre esa sesión. Sin marcas, la sección no aparece.

- La tabla es una hoja: nombre, «1RM estimado N» y las casillas. Una casilla con dato abre su sesión; la más reciente va en volt solo si es de la última sesión. «Ver progreso» abre Progreso encima, como desde el detalle.
- Sin historial: una sola línea, «Aquí verás tus marcas», y nada más.
- Todo cabe a 360×760. A 360×640 se desplaza y la última fila no queda tapada por el botón.
- Peso siempre en kg, con coma.

## 3. El botón central y la barra
- La barra tiene siempre la misma forma: Ahora (casa), Historial, **botón**, Bloques, Fuerza. Alto y tamaño, los de la barra de la sesión.
- **Sin sesión:** la espalda. Abre la hoja INICIAR.
- **Con sesión, fuera de ella:** pesa rusa con borde volt o, si corre un descanso, el tiempo. Tocarlo **vuelve a la sesión**; no abre el temporizador.
- **Dentro de la sesión:** igual que hoy (descanso, o ir a la serie), incluidos los últimos 10 s en rojo.
- Con una rutina lista, sin sesión: un punto volt en el botón.

**Hoja INICIAR:** lo que hoy está en Rutinas, con las mismas piezas y el mismo comportamiento: rutina lista (primero), copiar contexto, pegar rutina, entrenamiento libre y Plantillas (se despliega ahí mismo, con ⋯). La hoja se cierra al iniciar. Al copiar el contexto queda abierta, para ver «Contexto copiado».
- Lo que hoy lleva a Rutinas («Iniciar» del Historial vacío, plantilla creada) abre esta hoja; una plantilla creada, con Plantillas desplegado.
- La sección ÚLTIMA SESIÓN desaparece: está en Historial.

**La espalda:** el dibujo definitivo lo entrega Ilan cuando confirme su origen y licencia. Mientras tanto, la del mockup, que es propia. En un archivo aparte, para cambiarla sin tocar nada más.

## 4. La sesión sale de la primera pestaña
Hoy la sesión activa se muestra cuando la pestaña es Rutinas. Pasa a ser **un lugar propio**: se entra al iniciar y con el botón central; se sale tocando cualquier pestaña. Dentro de ella, ninguna pestaña va marcada.
- Al abrir la app con una sesión en curso se entra directo a ella, como hoy.
- Al guardar o descartar, se vuelve a Ahora.
- **No cambia nada de lo que se guarda**, ni el momento en que se guarda. Salir y volver conserva la serie en curso, el descanso y lo escrito, como hoy al cambiar de pestaña.
- Apagar «Diseño nuevo» con la sesión abierta la muestra en Rutinas, como siempre.
- El gesto «atrás» se suma a lo que ese frente haya definido.

## 5. Franjas del teléfono
Las barras del sistema (la hora y la navegación) siguen en el azul del diseño viejo. Con el nuevo pasan a `ic-bg`, y al apagarlo vuelven. Decir qué parte depende de Android y no se puede cambiar.

## Qué no cambia
Schema, datos guardados, cálculos de 1RM y textos exportados. Sin dependencias nuevas.

## Cortes (un PR cada uno, base main)
- **A1 — Marcas:** la lógica de la sección 1, con pruebas. Sin cambio visible.
- **A2 — Botón, hoja INICIAR y sesión aparte** (secciones 3 y 4). La primera pestaña sigue siendo Rutinas mientras tanto.
- **A3 — Portada** (secciones 2 y 5). Reemplaza Rutinas.

## Pruebas
- Diseño viejo: goldens 0 diff.
- A1: empates, mismo día, dos sesiones con la misma hora, sin implemento, importadas de Strong, corregir una sesión antigua. Con 500 sesiones, medir.
- A2: iniciar, salir a cada pestaña y volver, con y sin descanso; recargar con sesión en curso; guardar y descartar desde fuera; doble toque; rutina lista.
- Capturas a 360×640 y 360×760 de cada estado, con total incompleto, sin marcas, dos bloques y nombres largos.
