# Etapa 0B: Google y Drive en la app de prueba (plan)

30-12-2026. Solo plan, sin código. Base: `spike/capacitor-etapa0` (38d104d), `main` en `b020443`, sin PR abiertos.

Marcas: **[V]** verificado en documentación oficial o en npm. **[S]** fuente secundaria o solo lo visto por el buscador. **[?]** sin confirmar.

**Dos preguntas, que se responden por separado:**
- **(a)** ¿Android entra a Google y renueva el acceso sin preguntar? Se prueba con una lectura pasada 1 hora y otra al día siguiente, con la app cerrada entremedio. El informe dice si apareció alguna ventana de Google.
- **(b)** ¿Ve los archivos que subió la web?

Si (a) pasa y (b) no, la 0B sirve igual: los datos se pasan con el `.json`.

## 1. Entrada y lectura, solo con cuenta de prueba

**Cómo**
- `Identity.getAuthorizationClient(...).authorize(...)` pidiendo solo `drive.file` [V]. Si falta permiso, muestra la pantalla de Google; si ya está dado, entrega el token sin preguntar. El token dura cerca de 1 h [V].
- Unas 100 líneas de Java propias. El token no pasa a la web de la app ni se guarda en disco.
- No va ningún ID de cliente en el APK: Google identifica la app por paquete y firma. El cliente web solo hace falta para acceso desde un servidor [V].
- El código de Drive de la web sigue fuera del APK.

**Solo lectura.** `drive.file` permite escribir, así que la garantía está en el código: únicamente peticiones GET (cuenta, lista, lectura). No existe subir, borrar ni restaurar. El workflow falla si aparece otro método.

**Para que no toque tu Drive real**
1. Antes de entrar, escribes en la app el correo de la cuenta de prueba. Queda solo en el teléfono.
2. Se pide esa cuenta a Google y, con el token, se consulta quién entró.
3. Si el correo no coincide, no se lista nada y se descarta el token.
4. No se «revoca» en ese caso: revocar quita todos los permisos de la app para esa cuenta [V] y podría desconectar tu web.
5. Al terminar, revocas solo la cuenta de prueba y la quitas del teléfono.

**Pantalla:** cuenta conectada, permiso concedido, todos los archivos visibles (nombre, tipo, tamaño, fecha), leer el más nuevo (muestra cuántas sesiones y rutinas trae, sin importarlo) y «Copiar resultados».

## 2. Lo que creas tú en Google Cloud

Antes: crea la cuenta de Google de prueba (una que nunca haya tenido respaldos) y haz los pasos de la sección 3 para tener la SHA-1.

1. Abre console.cloud.google.com y elige **el mismo proyecto de la web**. Compruébalo: en *Google Auth Platform → Clients* está el cliente web cuyo ID es el `VITE_GOOGLE_CLIENT_ID` de Vercel.
2. **Create client → Android** [V].
3. Nombre: `Cmdr prueba (Android)`.
4. Paquete: `cl.ironcommander.prueba`.
5. SHA-1: la de tu clave de prueba. Es pública, no es un secreto.
6. Crear. No hay nada que copiar ni descargar para la app.
7. En *Audience*, mira el estado. Si dice **Testing**, agrega la cuenta de prueba en *Test users*; ahí los permisos vencen a los 7 días [S]. Si dice **In production**, no agregues nada. No cambies el estado.
8. No edites el cliente web. La API de Drive ya está activa, porque la web la usa.

Después de la 0B puedes borrar este cliente. La app definitiva tendrá otro, con otro paquete y otra firma.

## 3. Clave de prueba estable

**La creas tú, en tu computador.** Los pasos para Windows, uno por uno, están en `CLAVE-WINDOWS.md`.

**En GitHub:** *Settings → Environments → New environment* `apk-prueba`; en *Deployment branches* deja solo `spike/capacitor-etapa0`. Dentro, crea los secretos `ANDROID_TEST_KEYSTORE_BASE64` y `ANDROID_TEST_KEYSTORE_PASSWORD`. Guarda el `.p12` fuera del repo. Nunca pegues la clave ni la contraseña en el chat.

**En el workflow**
- El trabajo que compila no ve los secretos. Sube el APK como hoy.
- Un trabajo aparte, `firmar`, usa el ambiente `apk-prueba`, vuelve a firmar con `apksigner`, muestra la SHA-1 y borra la clave. Ahí no corre npm ni Gradle, así que ninguna dependencia puede leerla.
- Si faltan los secretos, falla. No cae en silencio a otra firma.
- `.gitignore` para `*.p12`, `*.jks`, `*.keystore` y `*.b64`, y el workflow falla si hay uno en el repo.

La primera vez hay que desinstalar la app actual; desde ahí se actualiza encima. Si la clave se pierde, se crea otra y se cambia la SHA-1: es solo de prueba.

## 4. ¿La app ve lo que subió la web?

**Lo que sé:** no pude abrir `developers.google.com` desde aquí, incluida la página de CrossClientAuth. Foros y blogs sugieren que `drive.file` no comparte archivos entre clientes [S], y no encontré una frase oficial en un sentido ni en el otro [?]. A favor: la documentación de Portal (docs.portalhq.io/resources/backup-options/gdrive) exige un mismo proyecto de Google Cloud para recuperar entre web y Android con `drive.file` [S: dato tuyo; no pude abrir la página]. Lo decide la prueba.

**Prueba**
1. Incógnito en el computador: web de producción, cuenta de prueba. Restaura un archivo de datos inventados (te lo entrego con la compilación) y sube un respaldo.
2. En la misma web, confirma que el respaldo aparece en la lista. Ese es el control: el archivo existe.
3. En el teléfono, entra con la cuenta de prueba y lista **sin filtrar por carpeta**.
4. Comprueba que el correo mostrado es el de la prueba.
5. Si aparece, léelo y compara las cuentas de sesiones y rutinas.
6. Una hora después, lista otra vez: debe funcionar sin preguntar.

| Resultado | Qué significa | Qué hacemos |
|---|---|---|
| Ve carpeta y respaldo, y lo lee | Se comparte | La app usa Drive como la web |
| Lista vacía, con la cuenta correcta y sin errores | No se comparte | Plan alternativo |
| Ve la carpeta pero no el respaldo | Caso raro | Reviso antes de decidir |
| Error al entrar (código 10 o similar) | Paquete, SHA-1 o proyecto mal | Corregir y repetir; no responde nada |

**Si no los ve (propuesta)**
- **Restaurar:** con el selector de archivos de Android, donde aparece Drive. No usa permisos de Google, y «Elegir .json» ya funcionó en tu S24+. Que Drive salga en ese selector en tu teléfono hay que comprobarlo [?].
- **Guardar:** «Guardar en el teléfono» (etapa 2) puede tener Drive como destino, por la misma vía [?].
- **Respaldo automático de la app:** escribiría sus propios archivos en una carpeta nueva, aunque tenga el mismo nombre; la web probablemente no los vea. Decidimos entonces si vale la pena.
- **Descartado:** pedir el permiso `drive` completo. Es restringido y exige una revisión de seguridad [S].
- **No propuesto:** el selector de Google (Picker) para apps móviles existe [S], pero va por el navegador, con más código, y elegir una carpeta no da acceso a su contenido [S].

## 5. Dependencias

| Dependencia | Para qué | Licencia | Peso |
|---|---|---|---|
| `com.google.android.gms:play-services-auth:22.0.0` [V] | pedir el permiso y el token | Android SDK License, no es código abierto [?] | sin medir: no puedo descargarla aquí |

- Trae otras librerías de Google Play Services. La primera compilación informará la lista, sus licencias y cuánto crece el APK (hoy el artefacto pesa 5,2 MB). Si crece demasiado, lo vemos antes de seguir.
- Requiere un teléfono con servicios de Google Play.
- No hace falta Credential Manager: el correo sale de la misma consulta que usa la web.
- **Alternativa no recomendada:** `@capawesome/capacitor-google-sign-in` 9.1.0, MIT, 159 kB sin comprimir en npm [V]. Es de terceros, toca el token y usa la misma librería de Google por debajo [?].

**Pido OK solo a `play-services-auth`.**

## Anotado para la etapa 2 (no se recompila por esto)

Resultados en el S24+ (38d104d): «atrás» con el evento nativo cierra una capa por vez, **se usa el evento nativo**. Bien: elegir .json, copiar, pitido con música, teclado. Mal: descargar (web) no crea archivo, `navigator.share` no existe, pegar da `NotAllowedError`, no vibra; guardar (plugins) solo abre el menú de compartir. Pantalla encendida: sin respuesta válida.

1. **«Guardar en el teléfono»**, además de compartir. `ACTION_CREATE_DOCUMENT` con código propio (unas 60 líneas, sin dependencias). Se escribe, se vuelve a leer y se compara; solo entonces cuenta como guardado. Cancelar no muestra error. Si falla la escritura, se avisa y se intenta borrar el archivo a medias.
2. **Pegar:** propongo `@capacitor/clipboard` 9.0.3, MIT, de Ionic, 59 kB sin comprimir en npm [V]. Alternativa: unas 25 líneas propias con `ClipboardManager`, sin dependencia.
3. **Vibrar:** permiso `VIBRATE` en el manifiesto; Android no pregunta nada.
4. **Pantalla encendida:** repetir en la próxima compilación. Para que la respuesta sea válida: apagado automático en 30 s, tocar el botón, no tocar la pantalla 1 minuto.

**Aparte, en `main` y más adelante:** el importador de Strong se borra en el mismo frente que el diseño anterior. No se toca todavía; las sesiones ya importadas no cambian.

## Orden

1. Tu OK a `play-services-auth`.
2. Tú: cuenta de prueba, clave, secretos y cliente Android.
3. Yo: compilación de la 0B, con la repetición de «pantalla encendida». VIBRATE queda para la etapa 2.
4. Tú: la prueba de la sección 4.
5. Decidimos el camino de Drive.

## Fuentes

- Autorización en Android: https://developer.android.com/identity/authorization
- Estado «Testing» y usuarios de prueba: https://support.google.com/cloud/answer/15549945
- Alcances de Drive: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Picker para apps móviles: https://developers.google.com/workspace/drive/picker/guides/overview-desktop
- `drive.file` por usuario y archivo (foro): https://discuss.google.dev/t/google-drive-sheets-api-with-drive-file-scope-on-shared-folder-files/402266

## Resultados en el S24+ (31-12-2026 y 01-01-2027, compilación fc03af4 firmada con la clave de prueba)

- **(a) Entrar y renovar: sí.** Pasadas 3 h 33 min y al día siguiente (15 h 22 min), con la app cerrada entremedio: token nuevo y ninguna ventana de Google. La primera entrada tampoco mostró ventana.
- **(b) Archivos de la web: sí.** Con `drive.file` y clientes web y Android del mismo proyecto, la app ve la carpeta y el respaldo subidos por la web y lo lee (6 sesiones, 2 rutinas). No hace falta el plan alternativo.
- **Sin probar:** que la web vea lo que suba la app (la 0B es solo lectura).
- **Aprendido:** si la cuenta pedida con `setAccount` no está en el teléfono, falla con «código 16 … Cannot find a matching credential». La app definitiva debe tratarlo como «cuenta no disponible» y dejar elegir cuenta.
- **Detalle del informe:** tras una lectura con error, la siguiente dice «token nuevo: sí» aunque no haya con qué comparar.
- **Pantalla encendida (0A): sí** (01-01-2027, respondida 69 s después de tocar el botón).
- **Pendiente de la 0A:** un entrenamiento real.
