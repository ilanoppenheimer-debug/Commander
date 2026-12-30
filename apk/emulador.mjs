// Prueba en un emulador del aviso de fin de descanso (B y C) con silencio y No molestar. Maneja la pantalla «Diagnóstico»
// por el protocolo de depuración del WebView y el sistema por adb. El emulador no tiene parlante: «suena» significa que
// Android tiene un reproductor de volumen de alarma andando. No reemplaza al teléfono.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APP = 'cl.ironcommander.prueba';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6 }).trim();
const sh = (c) => adb('shell', c);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('capturas', { recursive: true });
const foto = (n) => writeFileSync(`capturas/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 }));

adb('install', '-r', process.argv[2]);
adb('root');
await dormir(4000);
adb('wait-for-device');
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
const lineas = () => js(`[...document.querySelectorAll('p')].map((p) => p.textContent).filter((t) => /^[ABC] #/.test(t))`);

/** Reproductores de volumen de alarma andando: 0 = silencio, 1 = suena, 2 = suenan dos a la vez. */
const sonando = () => sh('dumpsys audio | grep "AudioPlaybackConfiguration" | grep "state:started" | grep -c "USAGE_ALARM" || true').trim();
const avisos = (v) => sh(`dumpsys notification --noredact | grep -c "android.title=String (Descanso terminado (${v}))" || true`).trim();
const ahora = () => Number(sh('date +%s%3N'));
const hasta = async (t) => { const falta = t - ahora(); if (falta > 0) await dormir(falta); };
const bloquear = async () => { sh('input keyevent 223'); await dormir(1500); };
const desbloquear = async () => {
  sh('input keyevent 224; wm dismiss-keyguard'); await dormir(1000);
  sh('input text 1234; input keyevent 66'); await dormir(1500);
};
const bloqueado = () => sh('dumpsys window | grep -m1 -oE "mDreamingLockscreen=(true|false)" || true').trim();
const accion = (v, a, id) => sh(v === 'B' || !sh(`pidof ${APP} || true`)
  ? `am broadcast -n ${APP}/.RestReceiver -a ${a} --ei id ${id}`
  : `am startservice -n ${APP}/.RestService -a ${a} --ei id ${id}`);
const abrir = async () => {
  adb('forward', '--remove-all');
  await conectar();
  if (!(await js(`document.body.innerText.includes('Fin del descanso')`))) await tocar('Diagnóstico');
};
const registro = async (cuantos = 1) => (await lineas()).filter((l) => /^[BC] #/.test(l)).slice(-cuantos).join('\n');
const actualizar = async () => { await tocar('Actualizar horas'); await dormir(1500); };
/** Inicia un descanso de 30 s y devuelve su hora de término. */
const empezar = async (v) => {
  await tocar(v);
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

for (const v of ['B', 'C']) {
  const id = v === 'B' ? 101 : 201;

  await caso(`${v} · silencio y No molestar, bloqueado, hasta el tope`, async () => {
    await abrir();
    const fin = await empezar(v);
    await bloquear();
    sh('input keyevent 224');
    esperar('teléfono bloqueado', bloqueado(), 'mDreamingLockscreen=true');
    esperar('antes de la hora', sonando(), 0);
    await hasta(fin + 5000);
    esperar('5 s después de la hora, suena uno solo', sonando(), 1);
    await hasta(fin + 22000);
    esperar('22 s después sigue sonando', sonando(), 1);
    await hasta(fin + 36000);
    esperar('36 s después ya calló', sonando(), 0);
    esperar('el aviso sigue en la bandeja', avisos(v), 1);
    await desbloquear();
    await actualizar();
    console.log(await registro());
  });

  await caso(`${v} · silencio y No molestar, desbloqueado, con «Apagar»`, async () => {
    await abrir();
    const fin = await empezar(v);
    esperar('teléfono desbloqueado', bloqueado(), 'mDreamingLockscreen=false');
    await hasta(fin + 5000);
    esperar('suena uno solo', sonando(), 1);
    accion(v, 'apagar', id);
    await dormir(2500);
    esperar('tras «Apagar», calla', sonando(), 0);
    await actualizar();
    console.log(await registro());
  });

  await caso(`${v} · +15 bloqueado y después Saltar`, async () => {
    await abrir();
    const fin = await empezar(v);
    await bloquear();
    accion(v, 'mas15', id);
    await hasta(fin + 6000);
    esperar('a la hora original no suena', sonando(), 0);
    await hasta(fin + 15000 + 5000);
    esperar('a la hora nueva suena uno solo', sonando(), 1);
    accion(v, 'apagar', id);
    await dormir(2000);
    await desbloquear();
    await actualizar();
    console.log(await registro());
    await abrir();
    const otro = await empezar(v);
    await bloquear();
    accion(v, 'saltar', id);
    await hasta(otro + 6000);
    esperar('saltado: no suena nada', sonando(), 0);
    esperar('saltado: no hay aviso de término', avisos(v), 0);
    await desbloquear();
  });
}

await caso('C · Android cierra el servicio: actúa el respaldo', async () => {
  await abrir();
  const fin = await empezar('C');
  await bloquear();
  sh(`kill -9 $(pidof ${APP})`);
  await dormir(3000);
  console.log('proceso tras matarlo:', sh(`pidof ${APP} || echo ninguno`));
  await hasta(fin + 7000);
  esperar('suena uno solo', sonando(), 1);
  accion('B', 'apagar', 201); // el servicio ya no existe: «Apagar» lo atiende el receptor
  await dormir(2500);
  esperar('tras «Apagar», calla', sonando(), 0);
  await desbloquear();
  await abrir();
  await actualizar();
  console.log(await registro());
});

await caso('C · tanda con el servicio cerrado a mitad', async () => {
  await abrir();
  await tocar('C');
  await tocar('30 s');
  await tocar('Iniciar tanda de 5');
  await dormir(1200);
  const planes = await js(`Capacitor.Plugins.Diag.runs().then((r) => JSON.parse(r.json).slice(-5).map((x) => x.plan))`);
  await bloquear();
  await hasta(planes[0] + 5000);
  esperar('primero, con servicio: suena uno solo', sonando(), 1);
  accion('C', 'apagar', 201);
  await dormir(2000);
  sh(`kill -9 $(pidof ${APP})`);
  await hasta(planes[1] + 7000);
  esperar('segundo, sin servicio: suena uno solo', sonando(), 1);
  accion('B', 'apagar', 202);
  await desbloquear();
  await abrir();
  await actualizar();
  console.log(await registro(5));
  await tocar('Cancelar');
});

await caso('Respuestas Sí/No atadas al descanso', async () => {
  await abrir();
  await empezar('B');
  // La fila de la primera pregunta del descanso, no las de «atrás» o funciones, que no se borran.
  const fila = `[...document.querySelectorAll('span')].find((e) => e.textContent === '¿Cuenta regresiva en vivo?').parentElement`;
  await js(`[...${fila}.querySelectorAll('button')].find((b) => b.textContent === 'Sí').click()`);
  await dormir(700);
  const marcadas = () => js(`[...${fila}.querySelectorAll('button')].filter((b) => b.style.background.includes('200, 240, 49')).length`);
  esperar('marcada en este descanso', await marcadas(), 1);
  await empezar('B');
  esperar('en blanco al iniciar otro', await marcadas(), 0);
  console.log('guardadas:', await js(`localStorage.getItem('diag:respuestas')`));
  await tocar('Cancelar');
});

sh('cmd notification set_dnd off');
await abrir();
await tocar('Copiar resultados');
console.log('\n' + await js(`document.querySelector('textarea').value.split('\\n').slice(0, 30).join('\\n')`));
console.log('\nErrores del sistema:', sh(`logcat -d -s AndroidRuntime:E | grep -c "${APP}" || true`));
ws.close();
process.exit(fallas ? 1 : 0);
