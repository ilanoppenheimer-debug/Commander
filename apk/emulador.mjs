// Prueba de humo en un emulador: instala el APK, maneja la pantalla «Diagnóstico» por el protocolo de depuración del
// WebView y las teclas del sistema por adb. No reemplaza al teléfono: dice si la app arranca y si cada variante suena.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APP = 'cl.ironcommander.prueba';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6 }).trim();
const sh = (c) => adb('shell', c);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('capturas', { recursive: true });
const foto = (n) => writeFileSync(`capturas/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 }));

adb('install', '-r', process.argv[2]);
sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
sh(`appops set ${APP} SCHEDULE_EXACT_ALARM allow`);
sh('settings put secure lock_screen_show_notifications 1');
sh('settings put secure lock_screen_allow_private_notifications 1');
sh('settings put system screen_off_timeout 600000');

let ws;
let n = 0;
const espera = new Map();
const errores = [];
const conectar = async () => {
  sh(`am start -n ${APP}/.MainActivity`);
  let paginas;
  for (let i = 0; !paginas; i++) {
    await dormir(3000);
    try {
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${sh(`pidof ${APP}`)}`);
      const lista = await (await fetch('http://127.0.0.1:9222/json')).json();
      if (lista.some((p) => p.type === 'page')) paginas = lista;
    } catch (e) {
      if (i >= 30) throw e; // el emulador es lento: el WebView puede tardar en abrir su puerto
    }
  }
  ws = new WebSocket(paginas.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    espera.get(m.id)?.(m);
  };
  ws.send(JSON.stringify({ id: ++n, method: 'Runtime.enable' }));
};
const js = (expression) => new Promise((resolve, reject) => {
  const id = ++n;
  const t = setTimeout(() => reject(new Error(`sin respuesta: ${expression.slice(0, 80)}`)), 20000);
  espera.set(id, (m) => {
    clearTimeout(t);
    if (m.result?.exceptionDetails) reject(new Error(m.result.exceptionDetails.exception?.description ?? 'error'));
    else resolve(m.result?.result?.value);
  });
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } }));
});

// El emulador es lento (sin GPU): cada botón se espera hasta 60 s. Si no aparece, se escribe lo que hay en pantalla.
const tocar = async (texto) => {
  const t = JSON.stringify(texto);
  for (let i = 0; i < 60; i++) {
    const ok = await js(`(() => { const bs = [...document.querySelectorAll('button')].reverse(); const b = bs.find((e) => e.textContent.trim() === ${t}) ?? bs.find((e) => e.textContent.trim().startsWith(${t})); b?.click(); return !!b; })()`).catch(() => false);
    if (ok) return dormir(700);
    await dormir(1000);
  }
  console.log('En pantalla:', await js(`document.readyState + ' | ' + location.href + ' | ' + document.body.innerText.slice(0, 600)`));
  console.log('Errores web:', errores.slice(0, 10).join('\n'));
  console.log('Logcat:', sh('logcat -d -t 200 -s Capacitor Capacitor/Console chromium AndroidRuntime | tail -40 || true'));
  throw new Error(`no está el botón «${texto}»`);
};
const resultados = () => js(`(JSON.parse(localStorage.getItem('diag:resultados')) || []).map((r) => r.prueba + ': ' + r.detalle)`);
const lineas = () => js(`[...document.querySelectorAll('p')].map((p) => p.textContent).filter((t) => /^[ABC] #/.test(t))`);

/** Textos de la pantalla del sistema. Con un cronómetro andando, uiautomator a veces no logra volcarla: se reintenta. */
const sistema = () => {
  let xml = '';
  for (let i = 0; i < 4 && !xml.includes('<node'); i++) {
    sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true');
    xml = sh('cat /sdcard/u.xml 2>/dev/null || true');
  }
  const textos = [...xml.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]);
  const bloqueado = sh('dumpsys window | grep -m1 -E "isKeyguardShowing|mDreamingLockscreen" || true').trim();
  return `${bloqueado || 'bloqueo: ?'} · ${xml.includes('<node') ? textos.join(' | ').slice(0, 700) : 'no se pudo leer la pantalla'}`;
};
const alFrente = () => sh('dumpsys activity activities | grep -m1 -E "topResumedActivity=|mResumedActivity" || true').includes(APP);
const volver = async () => {
  sh(`am start -n ${APP}/.MainActivity`);
  await dormir(2500);
  if (await js('1').then(() => false, () => true)) await conectar();
};
const panelAbierto = async () => {
  if (!(await js(`document.body.innerText.includes('Fin del descanso')`))) await tocar('Diagnóstico');
};

await conectar();
foto('00-inicio');
await tocar('Diagnóstico');
await tocar('Cargar datos inventados');
await dormir(5000);
await tocar('Diagnóstico');
foto('01-diagnostico');
console.log('Teléfono:', await js(`Capacitor.Plugins.Diag.info().then((i) => JSON.stringify(i))`));
console.log('WebView:', await js('navigator.userAgent'));
console.log('Sesiones inventadas:', await js(`new Promise((r) => { const q = indexedDB.open('IronCommanderDB'); q.onsuccess = () => { try { const c = q.result.transaction('history').objectStore('history').count(); c.onsuccess = () => r(c.result); } catch (e) { r(String(e)); } }; q.onerror = () => r('sin base'); })`));

let fallas = 0;
for (const v of ['A', 'B', 'C']) {
  console.log(`\n=== Variante ${v} ===`);
  try {
    await tocar(v);
    await tocar('30 s');
    await tocar('Iniciar descanso');
    await dormir(1500);
    sh('input keyevent 223'); // apagar pantalla
    await dormir(2000);
    sh('input keyevent 224'); // encender: queda en el bloqueo
    await dormir(3000);
    foto(`${v}-1-bloqueada-contando`);
    console.log('Bloqueada contando:', sistema());
    console.log(sh(`dumpsys notification --noredact | grep -E "android.title|android.text=|android.showChronometer|android.chronometerCountDown" | head -12 || true`));
    sh('input keyevent 223');
    await dormir(30000);
    sh('input keyevent 224');
    await dormir(3000);
    foto(`${v}-2-bloqueada-al-sonar`);
    console.log('Bloqueada al sonar:', sistema());
    sh('wm dismiss-keyguard');
    await dormir(1500);
    sh(`am start -n ${APP}/.MainActivity`);
    await dormir(2500);
    await tocar('Actualizar horas');
    const fila = (await lineas()).filter((l) => l.startsWith(`${v} #`)).at(-1);
    console.log('Registro:', fila);
    if (!fila || fila.includes('sin hora real')) fallas++;
    await tocar('Cancelar');
  } catch (e) {
    fallas++;
    console.log(`FALLA ${v}: ${e.message}`);
    foto(`${v}-falla`);
  }
}

console.log('\n=== Atrás ===');
const capas = () => js(`[...document.querySelectorAll('p')].filter((p) => /^Capa \\d$/.test(p.textContent)).length`);
for (const modo of ['Apagado', 'Encendido']) {
  try {
    await volver();
    await panelAbierto();
    await tocar(modo);
    await tocar('Abrir capas');
    await tocar('Abrir otra capa');
    for (let k = 1; k <= 3; k++) {
      sh('input keyevent 4');
      await dormir(2000);
      const frente = alFrente();
      await volver();
      console.log(`${modo} · atrás ${k}: la app siguió al frente: ${frente} · capas abiertas: ${await capas()} · panel abierto: ${await js(`document.body.innerText.includes('Fin del descanso')`)}`);
    }
  } catch (e) {
    console.log(`FALLA atrás ${modo}: ${e.message}`);
  }
}
await volver();
await panelAbierto();

console.log('\n=== Funciones ===');
for (const b of ['Descargar (web)', 'Compartir (web)', 'Pantalla encendida', 'Vibrar', 'Copiar', 'Pegar', 'Pitido']) {
  await tocar(b);
  await dormir(1000);
}
console.log('Descargas en el teléfono:', sh('ls /sdcard/Download 2>/dev/null || true') || '(vacío)');
await tocar('Guardar (plugins)');
await dormir(2500);
foto('F-guardar-plugins');
sh('input keyevent 4');
await dormir(1500);
await tocar('Compartir (plugin)');
await dormir(2500);
foto('F-compartir-plugin');
sh('input keyevent 4');
await dormir(1500);
await tocar('Copiar resultados');
foto('02-resultados');
console.log((await resultados()).join('\n'));
console.log('\n=== Tanda de 5 con Doze forzado (30 s, cada 90 s) ===');
for (const v of process.env.TANDAS ? ['A', 'B', 'C'] : []) {
  try {
    await volver();
    await panelAbierto();
    await tocar(v);
    await tocar('30 s');
    await tocar('Iniciar tanda de 5');
    await dormir(1500);
    sh('dumpsys battery unplug; input keyevent 223');
    await dormir(1000);
    console.log(`${v} · ${sh('dumpsys deviceidle force-idle || true')}`);
    await dormir(400000);
    console.log(`${v} · estado al final: ${sh('dumpsys deviceidle get deep || true')}`);
    sh('dumpsys deviceidle unforce; dumpsys battery reset; input keyevent 224; wm dismiss-keyguard');
    await dormir(5000);
    await volver();
    await panelAbierto();
    await tocar('Actualizar horas');
    await dormir(1500);
    console.log((await lineas()).filter((l) => l.startsWith(`${v} #`)).slice(-5).join('\n'));
    await tocar('Cancelar');
  } catch (e) {
    console.log(`FALLA tanda ${v}: ${e.message}`);
    sh('dumpsys deviceidle unforce; dumpsys battery reset');
  }
}

console.log('\n=== Botones con el teléfono bloqueado (PIN) ===');
/** Toca un texto de la pantalla del sistema. Devuelve false si no lo encuentra. */
const tocarSistema = (texto) => {
  sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true');
  const nodo = sh('cat /sdcard/u.xml 2>/dev/null || true').split('<node').find((x) => x.includes(`text="${texto}"`) || x.includes(`content-desc="${texto}"`));
  const m = nodo && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(nodo);
  if (m) sh(`input tap ${(+m[1] + +m[3]) >> 1} ${(+m[2] + +m[4]) >> 1}`);
  return !!m;
};
adb('root');
await dormir(4000);
adb('wait-for-device');
/** Toca el botón en la pantalla de bloqueo; si no está a la vista, manda el mismo aviso que mandaría el botón. */
const boton = async (v, texto, accion, id) => {
  const tocado = tocarSistema(texto);
  if (!tocado) {
    const destino = v === 'B' ? `broadcast -n ${APP}/.RestReceiver` : `startservice -n ${APP}/.RestService`;
    sh(`am ${destino} -a ${accion} --ei id ${id}`);
  }
  console.log(`${v} · «${texto}»: ${tocado ? 'tocado en la pantalla de bloqueo' : 'no estaba a la vista; se mandó la acción por adb'}`);
  await dormir(2500);
};
sh('locksettings set-disabled false; locksettings set-pin 1234');
for (const [v, id] of [['B', 101], ['C', 201]]) {
  try {
    adb('forward', '--remove-all');
    await conectar();
    await panelAbierto();
    await tocar(v);
    await tocar('30 s');
    await tocar('Iniciar descanso');
    await dormir(1500);
    sh('input keyevent 223'); await dormir(1500); sh('input keyevent 224'); await dormir(3000);
    foto(`${v}-pin-1-contando`);
    console.log(`${v} · contando:`, sistema());
    await boton(v, '+15', 'mas15', id);
    await dormir(45000);
    sh('input keyevent 224'); await dormir(2000);
    foto(`${v}-pin-2-al-sonar`);
    console.log(`${v} · al sonar:`, sistema());
    await boton(v, 'Apagar', 'apagar', id);
    sh('wm dismiss-keyguard'); await dormir(1000); sh('input text 1234; input keyevent 66'); await dormir(2000);
    await volver();
    await panelAbierto();
    await tocar('Iniciar descanso');
    await dormir(1500);
    sh('input keyevent 223'); await dormir(1500); sh('input keyevent 224'); await dormir(3000);
    await boton(v, 'Saltar', 'saltar', id);
    await dormir(35000);
    console.log(`${v} · tras saltar, avisos de término: ${sh(`dumpsys notification --noredact | grep -c "Descanso terminado (${v})" || true`)}`);
    sh('input keyevent 224; wm dismiss-keyguard'); await dormir(1000); sh('input text 1234; input keyevent 66'); await dormir(2000);
    await volver();
    await panelAbierto();
    await tocar('Actualizar horas');
    await dormir(1500);
    console.log((await lineas()).filter((l) => l.startsWith(`${v} #`)).slice(-2).join('\n'));
    await tocar('Cancelar');
  } catch (e) {
    console.log(`FALLA botones ${v}: ${e.message}`);
    sh('input keyevent 224; wm dismiss-keyguard; input text 1234; input keyevent 66');
  }
}

console.log('\nErrores del sistema:', sh(`logcat -d -s AndroidRuntime:E | grep -c "${APP}" || true`));
ws.close();
process.exit(fallas ? 1 : 0);
