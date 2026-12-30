# Crear la clave de prueba en Windows

Todo en una misma ventana de **PowerShell** (Inicio → escribe «PowerShell»). Copia y pega un bloque a la vez. No pegues la clave ni la contraseña en ningún chat.

## 1. Buscar keytool

```powershell
$keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source
if (-not $keytool) { $keytool = (Get-ChildItem "C:\Program Files\Eclipse Adoptium\*\bin\keytool.exe","C:\Program Files\Java\*\bin\keytool.exe","C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -ErrorAction SilentlyContinue | Select-Object -First 1).FullName }
$keytool
```

Si muestra una ruta, salta al paso 3. Si no muestra nada, sigue.

## 2. Instalar keytool (viene con Java)

```powershell
winget install EclipseAdoptium.Temurin.21.JDK
```

Acepta lo que pregunte. Cierra PowerShell, ábrelo de nuevo y repite el paso 1.

## 3. Crear una carpeta fuera del repo y entrar

```powershell
New-Item -ItemType Directory -Force "$HOME\claves-cmdr"
Set-Location "$HOME\claves-cmdr"
```

## 4. Crear la clave

```powershell
& $keytool -genkeypair -v -storetype PKCS12 -keystore "$PWD\cmdr-prueba.p12" -alias prueba -keyalg RSA -keysize 4096 -validity 10000
```

- Pide una contraseña dos veces (6 caracteres o más). No se ve mientras escribes. Guárdala en tu gestor de contraseñas.
- Pide nombre, organización, ciudad y país: puedes apretar Enter en todo.
- Al final pregunta si es correcto: escribe `sí` o `yes`, según el idioma.

## 5. Ver la SHA-1

```powershell
& $keytool -list -v -keystore "$PWD\cmdr-prueba.p12" -alias prueba
```

Copia la línea `SHA1:` (la necesitas en Google Cloud). No es secreta.

## 6. Abrir el ambiente en GitHub

En el repo: *Settings → Environments*. Abre `apk-prueba` (puede que ya exista) o créalo con ese nombre exacto.
En *Deployment branches and tags* elige *Selected branches and tags* y agrega solo `spike/capacitor-etapa0`.

## 7. Copiar la clave y pegarla como secreto

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\cmdr-prueba.p12")) | Set-Clipboard
```

En `apk-prueba`: *Add environment secret*, nombre `ANDROID_TEST_KEYSTORE_BASE64`, pega y guarda. No se crea ningún archivo aparte.

## 8. Guardar la contraseña como secreto

Otro secreto en el mismo ambiente: `ANDROID_TEST_KEYSTORE_PASSWORD`. Después limpia el portapapeles:

```powershell
Set-Clipboard -Value " "
```

Si usas el historial (Windows + V), bórralo también.

## 9. Firmar el APK

En GitHub: *Actions → APK de prueba* → la ejecución más reciente → *Re-run all jobs*. Al terminar, baja `cmdr-prueba-0b-firmado`. En el registro del trabajo `firmar` aparece la SHA-1: debe ser la del paso 5.
