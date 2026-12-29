# Zona 12 — Ajustes

**Aprobado por Ilan (28 diciembre 2026), sin implementar.** Va después de #274 (restaurar con seguridad). Mockups: `ajustes.png` y `drive.png` (datos inventados). Solo con «Diseño nuevo»; con el viejo, 0 diff.

Lo que más usa Ilan son los **respaldos**, en Drive y descargados. La Papelera tiene que estar a mano. El color de acento, los saltos e importar de Strong no los usa.

**No cambia ningún dato ni ninguna regla de respaldo:** mismas funciones, mismas claves. Es dónde y cómo se ve.

## 1. Pantalla
Una sola, sin pestañas, con «volver». En este orden:

1. **Respaldos:** estado de Drive, botón principal, «Descargar al teléfono», **Restaurar ›**, **Papelera N ›**.
2. **Gimnasio:** **Barra ›** (peso y kg/lb) y **Discos que hay ›** (la hoja que ya existe).
3. **Descanso fuera de la app:** «Con música» (`music`) | «Bloqueada» (`locked`), con una línea que explica solo el elegido.
4. **Más ›**

Cada cambio se guarda al tocarlo.

## 2. Drive: primero conectar, después respaldar
| Estado | Se lee | Botón |
|---|---|---|
| Sin conectar | «SIN DRIVE» | **CONECTAR DRIVE** |
| Conectado | «HOY · Último en Drive, 15:20» | **RESPALDAR EN DRIVE** |
| Sesión vencida | «HACE 2 DÍAS · en Drive» | **RESPALDAR EN DRIVE** y «Google te pedirá entrar de nuevo» |
| Conectado, sin respaldos | «SIN RESPALDOS» | **RESPALDAR EN DRIVE** |

- **Conectar no respalda solo.** Quien conecta un teléfono nuevo suele querer restaurar: subir ahí un respaldo vacío estorba. Después de conectar, el botón pasa a RESPALDAR.
- Con la sesión vencida, un toque entra a Google y sigue con la subida, como hoy.
- Mientras sube: «RESPALDANDO…», sin doble toque. Al terminar, «✓ RESPALDADO» y la hora nueva.
- Punto: verde conectado y al día; amarillo vencido o cuando hoy pide atención (`needsAttention`); gris sin conectar. Nunca solo color: el texto lo dice.
- El último error de Drive se ve completo bajo el botón hasta el siguiente éxito, como hoy.
- La cuenta conectada y **Desconectar** van en Más.

## 3. Restaurar
- Selector **Drive | Este teléfono | Archivo**.
  - **Drive:** la lista, con fecha y hora. Sin conectar: «CONECTAR DRIVE» ahí mismo.
  - **Este teléfono:** los automáticos, con fecha y motivo. Cada uno se puede descargar.
  - **Archivo:** «ELEGIR ARCHIVO».
- Tocar uno usa el camino único de `services/restore.js`, con su confirmación. Es la misma información, con el estilo nuevo: Ahora y Respaldo en dos columnas, «N sesiones menos que ahora» y los avisos de sesión en curso. La lógica de #274 no se toca ni se copia.

## 4. Papelera
Lista con nombre, tipo y días que quedan. **Restaurar** a la vista; «Eliminar para siempre» al tocar la fila, con confirmación. **Vaciar** arriba, con confirmación.

## 5. Más
Cuenta de Drive y Desconectar · Revisar datos · Exportar ejercicios · Diagnóstico (ver y exportar) · Diseño nuevo · Borrar todo (sigue pidiendo escribir BORRAR y descarga antes un respaldo) · conteo de datos y versión.

## 6. Lo que sale
- **Color de acento** y **saltos del teclado.** Lo guardado no se toca. Los saltos se siguen cambiando con toque largo en el teclado de la sesión: verificarlo antes de sacarlos.
- **Importar de Strong**, también del Historial vacío: ahí el botón pasa a «Restaurar un respaldo». El código se borra junto con el diseño viejo; queda en git.

## 7. Tamaños
384 × 782, 384 × 680, 360 × 640 y 320 × 640. Aquí se puede deslizar, pero Respaldos entra completo sin hacerlo. Todo lo que se toca, 44 px o más.
