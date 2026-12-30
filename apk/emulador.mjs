// Prueba en un emulador del aviso de fin de descanso con silencio y No molestar. Maneja la pantalla «Diagnóstico» por el
// protocolo de depuración del WebView y el sistema por adb. El emulador no tiene parlante ni audífonos: «suena» significa
// que Android tiene un reproductor andando, y los audífonos se fingen. No reemplaza al teléfono.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APP = 'cl.ironcommander.prueba';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6 }).trim();
const sh = (c) => adb('shell', c);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('capturas', { recursive: true });
const foto = (n) => writeFileSync(`capturas/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 }));

adb('install', '-r', process.argv[2]);
// «adb root» a veces corta la conexión recién arrancado el emulador: se reintenta.
for (let i = 0; ; i++) {
  try {
    adb('root');
    await dormir(4000);
    adb('wait-for-device');
    break;
  } catch (e) {
    if (i >= 5) throw e;
    await dormir(5000);
  }
}
sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);
sh(`appops set ${APP} SCHEDULE_EXACT_ALARM allow`);
sh('settings put secure lock_screen_show_notifications 1');
sh('settings put secure lock_screen_allow_private_notifications 1');
sh('settings put system screen_off_timeout 600000');
sh('settings put secure lock_screen_lock_after_timeout 0'); // bloquea apenas se apaga la pantalla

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
const lineas = () => js(`[...document.querySelectorAll('p')].map((p) => p.textContent).filter((t) => /^#\\d/.test(t))`);

/** Reproductores andando, «alarma/multimedia»: 0/0 = silencio; 1/1 sería que suenan dos a la vez. */
const sonando = () => {
  const activos = sh('dumpsys audio | grep "AudioPlaybackConfiguration" | grep "state:started" || true').split('\n');
  return `${activos.filter((l) => l.includes('USAGE_ALARM')).length}/${activos.filter((l) => l.includes('USAGE_MEDIA')).length}`;
};
const avisos = () => sh('dumpsys notification --noredact | grep -c "android.title=String (Descanso terminado)" || true').trim();
const ahora = () => Number(sh('date +%s%3N'));
const hasta = async (t) => { const falta = t - ahora(); if (falta > 0) await dormir(falta); };
// La primera vez tras poner el PIN, el emulador a veces no marca el bloqueo: se enciende y se vuelve a apagar.
const bloquear = async () => {
  for (let i = 0; i < 4; i++) {
    sh('input keyevent 223'); await dormir(1500);
    if (bloqueado().includes('true')) return;
    sh('input keyevent 224'); await dormir(1500);
  }
};
const desbloquear = async () => {
  sh('input keyevent 224; wm dismiss-keyguard'); await dormir(1000);
  sh('input text 1234; input keyevent 66'); await dormir(1500);
};
const bloqueado = () => sh('dumpsys window | grep -m1 -oE "mDreamingLockscreen=(true|false)" || true').trim();
const accion = (a, id) => sh(`am startservice -n ${APP}/.RestService -a ${a} --ei id ${id}`);
const audifonos = (si) => sh(`run-as ${APP} sh -c '${si ? 'mkdir -p files && touch' : 'rm -f'} files/fingir-audifonos'`);
const matar = () => sh(`kill -9 $(pidof ${APP})`);
const abrir = async () => {
  adb('forward', '--remove-all');
  await conectar();
  if (!(await js(`document.body.innerText.includes('Fin del descanso')`))) await tocar('Diagnóstico');
};
const registro = async (cuantos = 1) => (await lineas()).filter((l) => /^#\d/.test(l)).slice(-cuantos).join('\n');
const actualizar = async () => { await tocar('Actualizar horas'); await dormir(1500); };
/** Inicia un descanso de 30 s y devuelve su hora de término. */
const empezar = async () => {
  await tocar('30 s');
  await tocar('Iniciar descanso');
  await dormir(1200);
  return js(`Capacitor.Plugins.Diag.runs().then((r) => JSON.parse(r.json).at(-1).plan)`);
};
let fallas = 0;
const esperar = (que, real, esperado) => {
  const ok = String(real) === String(esperado);
  if (!ok) fallas++;
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${que}: ${real}${ok ? '' : ` (se esperaba ${esperado})`}`);
};
const caso = async (nombre, fn) => {
  console.log(`\n=== ${nombre} ===`);
  try { await fn(); } catch (e) { fallas++; console.log(`FALLA ${nombre}: ${e.message}`); await desbloquear(); }
};

await conectar();
await tocar('Diagnóstico');
await tocar('Cargar datos inventados');
await dormir(5000);
await tocar('Diagnóstico');
console.log('Teléfono:', await js(`Capacitor.Plugins.Diag.info().then((i) => JSON.stringify(i))`));

sh('cmd notification set_dnd priority');
sh('cmd audio set-ringer-mode SILENT || true');
sh('locksettings set-disabled false; locksettings set-pin 1234');

await caso('Sin audífonos, bloqueado, hasta el tope', async () => {
  await abrir();
  const fin = await empezar();
  await bloquear();
  sh('input keyevent 224');
  esperar('teléfono bloqueado', bloqueado(), 'mDreamingLockscreen=true');
  esperar('antes de la hora', sonando(), '0/0');
  await hasta(fin + 5000);
  esperar('5 s después, suena uno solo, como alarma', sonando(), '1/0');
  await hasta(fin + 22000);
  esperar('22 s después sigue sonando', sonando(), '1/0');
  await hasta(fin + 36000);
  esperar('36 s después ya calló (tampoco sonó el respaldo)', sonando(), '0/0');
  esperar('el aviso sigue en la bandeja', avisos(), 1);
  await desbloquear();
  await actualizar();
  console.log(await registro());
});

await caso('Sin audífonos, desbloqueado, con «Apagar»', async () => {
  await abrir();
  const fin = await empezar();
  esperar('teléfono desbloqueado', bloqueado(), 'mDreamingLockscreen=false');
  await hasta(fin + 5000);
  esperar('suena uno solo', sonando(), '1/0');
  accion('apagar', 201);
  await dormir(2500);
  esperar('tras «Apagar», calla', sonando(), '0/0');
  await actualizar();
  console.log(await registro());
});

await caso('+15 bloqueado y después Saltar', async () => {
  await abrir();
  const fin = await empezar();
  await bloquear();
  accion('mas15', 201);
  await hasta(fin + 6000);
  esperar('a la hora original no suena', sonando(), '0/0');
  await hasta(fin + 15000 + 5000);
  esperar('a la hora nueva suena uno solo', sonando(), '1/0');
  accion('apagar', 201);
  await dormir(2000);
  await desbloquear();
  await actualizar();
  console.log(await registro());
  await abrir();
  const otro = await empezar();
  await bloquear();
  accion('saltar', 201);
  await hasta(otro + 6000);
  esperar('saltado: no suena nada', sonando(), '0/0');
  esperar('saltado: no hay aviso de término', avisos(), 0);
  await desbloquear();
});

await caso('Con audífonos (fingidos), bloqueado; se desconectan mientras suena', async () => {
  await abrir();
  audifonos(true);
  const fin = await empezar();
  await bloquear();
  await hasta(fin + 5000);
  esperar('suena uno solo, como multimedia', sonando(), '0/1');
  audifonos(false);
  sh('am broadcast -a android.media.AUDIO_BECOMING_NOISY');
  await dormir(3000);
  esperar('desconectados: sigue uno solo, ahora como alarma', sonando(), '1/0');
  accion('apagar', 201);
  await dormir(2500);
  esperar('tras «Apagar», calla', sonando(), '0/0');
  await desbloquear();
  await abrir();
  await actualizar();
  console.log(await registro());
});

for (const con of [false, true]) {
  await caso(`Android cierra el servicio: actúa el respaldo ${con ? 'con' : 'sin'} audífonos`, async () => {
    await abrir();
    if (con) audifonos(true);
    const fin = await empezar();
    await bloquear();
    matar();
    await dormir(3000);
    console.log('proceso tras matarlo:', sh(`pidof ${APP} || echo ninguno`));
    await hasta(fin + 7000);
    // Android 17 no deja sonar como multimedia a un servicio que arrancó una alarma: con audífonos también es alarma.
    esperar('suena uno solo', sonando(), '1/0');
    esperar('hay aviso de término', avisos(), 1);
    accion('apagar', 201);
    await dormir(2500);
    esperar('tras «Apagar», calla', sonando(), '0/0');
    audifonos(false);
    await desbloquear();
    await abrir();
    await actualizar();
    console.log(await registro());
  });
}

await caso('Tanda con el servicio cerrado a mitad', async () => {
  await abrir();
  await tocar('30 s');
  await tocar('Iniciar tanda de 5');
  await dormir(1200);
  const planes = await js(`Capacitor.Plugins.Diag.runs().then((r) => JSON.parse(r.json).slice(-5).map((x) => x.plan))`);
  await bloquear();
  await hasta(planes[0] + 5000);
  esperar('primero, con servicio: suena uno solo', sonando(), '1/0');
  accion('apagar', 201);
  await dormir(2000);
  matar();
  await hasta(planes[1] + 7000);
  esperar('segundo, sin servicio: suena uno solo', sonando(), '1/0');
  accion('apagar', 202);
  await desbloquear();
  await abrir();
  await actualizar();
  console.log(await registro(5));
  await tocar('Cancelar');
});

await caso('Sin permiso de alarma exacta', async () => {
  sh(`appops set ${APP} SCHEDULE_EXACT_ALARM deny`);
  await dormir(3000);
  await abrir();
  console.log('alarmaExacta:', await js(`Capacitor.Plugins.Diag.info().then((i) => i.alarmaExacta)`));
  const fin = await empezar();
  await bloquear();
  await hasta(fin + 5000);
  esperar('igual suena, uno solo', sonando(), '1/0');
  esperar('el servicio no se cayó', sh(`logcat -d -s AndroidRuntime:E | grep -c "${APP}" || true`), 0);
  accion('apagar', 201);
  await dormir(2000);
  await desbloquear();
  await actualizar();
  console.log(await registro());
  sh(`appops set ${APP} SCHEDULE_EXACT_ALARM allow`);
});

await caso('Respuestas Sí/No atadas al descanso', async () => {
  await abrir();
  await empezar();
  // La fila de la primera pregunta del descanso, no las de «atrás» o funciones, que no se borran.
  const fila = `[...document.querySelectorAll('span')].find((e) => e.textContent === '¿Cuenta regresiva en vivo?').parentElement`;
  await js(`[...${fila}.querySelectorAll('button')].find((b) => b.textContent === 'Sí').click()`);
  await dormir(700);
  const marcadas = () => js(`[...${fila}.querySelectorAll('button')].filter((b) => b.style.background.includes('200, 240, 49')).length`);
  esperar('marcada en este descanso', await marcadas(), 1);
  await empezar();
  esperar('en blanco al iniciar otro', await marcadas(), 0);
  await tocar('Cancelar');
});

sh('cmd notification set_dnd off');
await abrir();
await tocar('Copiar resultados');
console.log('\n' + await js(`document.querySelector('textarea').value.split('\\n').slice(0, 24).join('\\n')`));
// Drive: en el emulador no hay cuenta, así que solo se mira que la app no se caiga y que anote lo que pasó.
await caso('Entrar a Google sin cuenta en el emulador', async () => {
  await js(`localStorage.setItem('diag:correo', 'prueba@example.com')`);
  await tocar('Cerrar');
  await tocar('Diagnóstico');
  await tocar('Entrar y listar');
  await dormir(15000);
  console.log('Al frente:', sh('dumpsys activity activities | grep -m1 -E "ResumedActivity" || true'));
  if (!sh('dumpsys activity activities | grep -m1 -E "ResumedActivity" || true').includes(APP)) {
    sh('input keyevent 4'); await dormir(3000);
    sh('input keyevent 4'); await dormir(3000);
  }
  await abrir();
  console.log('Lecturas:', await js(`localStorage.getItem('diag:drive')`));
  esperar('la app no se cayó', sh(`logcat -d -s AndroidRuntime:E | grep -c "${APP}" || true`), 0);
});

console.log('\nBloqueos de audio de Android:', sh(`logcat -d | grep -i "AudioHardening" | grep -c "${APP}" || true`));
console.log('Errores del sistema:', sh(`logcat -d -s AndroidRuntime:E | grep -c "${APP}" || true`));
ws.close();
process.exit(fallas ? 1 : 0);
