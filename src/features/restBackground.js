import { vibrateAlarm, stopVibration, ALARM_TONE, getLongPreAlertClipUrl } from '../services/audioService';
import { makeWavUrl } from '../utils/wavSynth';

// Rest timer outside the app. On every set completion BOTH start, inside the same tap:
//
//  - Player notification (always): a near-silent looping <audio> + Media Session metadata /
//    position / actions, so Android treats the page as "playing media" and keeps it alive
//    with the app in the background or the screen locked.
//  - Picture-in-Picture (best effort): the timer is drawn on a <canvas>, captureStream()
//    feeds a <video> and requestPictureInPicture() floats it over other apps. If it can't
//    open (unsupported, rejected, no gesture) the notification carries on alone, without a
//    visible error (the reason goes to console.info). Android closes the PiP when the
//    screen locks and it can't be reopened without a gesture: the notification covers that.
//
// Dismissing without opening the app:
//  - while COUNTING, "pause" is ignored (pausing the silent audio would let Android freeze
//    the page) and "stop" skips the rest;
//  - while the ALARM sounds, pause/stop (and closing the PiP window) silence it and
//    release everything.
//
// Everything lives in memory (module state + blob URLs); nothing is written to storage.

// Amplitud del audio "silencioso": NO es 0 a propósito. Chrome decide si una página está
// reproduciendo audio midiendo la potencia real de la salida; con silencio digital exacto
// (muestras en 0) puede no contarla como audible y Android vuelve a congelar la página con
// la pantalla bloqueada. 0.003 (~ -50 dBFS, un seno de 30 Hz que los parlantes de un celular
// ni reproducen) es inaudible y alcanzó en las pruebas en un Android real.
const SILENT_AMPLITUDE = 0.003;
const ALARM_CAP_MS = 30000;
const ALARM_VIBRATE_REPEAT_MS = 5000;

// Two ways to run the rest timer outside the app (a user setting):
//   music  (default, label "PiP"): PiP window only. No <audio> is kept playing, so a music app keeps the
//          audio focus; the pre-alert and the alarm are short <audio> clips (audioService.js)
//          that make the music duck and come back. The screen stays on (Wake Lock).
//   locked (label "Completo"): the near-silent <audio> in a loop + Media Session notification + PiP. It keeps the
//          page alive with the phone locked and the alarm sounds from that audio; it takes the
//          audio focus, so it pauses the music.
export const REST_BG_MODES = [
  { id: 'music', label: 'PiP', hint: 'PiP: la música baja en el aviso y sigue. No bloquees la pantalla.' },
  { id: 'locked', label: 'Completo', hint: 'Completo: suena con el teléfono bloqueado. Corta la música.' },
];
// The stored setting used to be 'full' | 'pip' | 'off': 'full' is the locked-screen mode, anything
// else (or nothing) is the music mode.
export const normalizeBackgroundMode = (m) => (m === 'full' || m === 'locked' ? 'locked' : 'music');
let bgMode = 'music';
export const setBackgroundMode = (m) => { bgMode = normalizeBackgroundMode(m); };
export const getBackgroundMode = () => bgMode;

let state = null; // { mode: 'media'|'pip', cleanup: [fn], getSnapshot, actions, alarming, pip: {...} | null, ... }
const note = (msg) => console.info('[restBg]', msg);
export const bgAlarming = () => !!state?.alarming;
// With the notification active the alarm is played by the <audio> element itself (the thing
// Android keeps alive), so the regular WebAudio alarm is skipped to avoid doubling it. If the
// system took that audio away (another app's audio focus) it can't carry the alarm: WebAudio does.
export const bgHandlesAlarm = () => state?.mode === 'media' && !state.audioLost;

export const bgSupport = () => ({
  pip: typeof document !== 'undefined' && !!document.pictureInPictureEnabled && typeof HTMLVideoElement !== 'undefined' && 'requestPictureInPicture' in HTMLVideoElement.prototype,
  captureStream: typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype,
  mediaSession: typeof navigator !== 'undefined' && 'mediaSession' in navigator,
  positionState: typeof navigator !== 'undefined' && !!navigator.mediaSession && 'setPositionState' in navigator.mediaSession,
});

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

const silentUrl = () => makeWavUrl(10, 8000, (t) => SILENT_AMPLITUDE * Math.sin(2 * Math.PI * 30 * t));
// Same pulses as playTacticalAlarm (tone, envelope and peak come from ALARM_TONE).
const alarmUrl = () => makeWavUrl(ALARM_TONE.pulses * ALARM_TONE.interval, 22050, (t) => {
  const i = Math.floor(t / ALARM_TONE.interval);
  const tt = t - i * ALARM_TONE.interval;
  if (tt >= ALARM_TONE.duration) return 0;
  const env = Math.min(1, tt / ALARM_TONE.attack, (ALARM_TONE.duration - tt) / ALARM_TONE.release);
  return ALARM_TONE.peak * env * Math.sin(2 * Math.PI * ALARM_TONE.freqs[i % ALARM_TONE.freqs.length] * tt);
});

// ── Notification artwork (the picture shown on the lock screen) ──────────────────────
const wrapText = (ctx, text, maxWidth) => {
  const words = String(text).split(/\s+/); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxWidth && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
};
const makeArtwork = ({ done, name }) => {
  try {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = done ? '#f59e0b' : '#0f172a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.textAlign = 'center';
    ctx.fillStyle = done ? '#000' : '#fbbf24';
    ctx.font = `bold ${done ? 150 : 88}px system-ui, sans-serif`;
    ctx.fillText(done ? '¡FIN!' : 'DESCANSO', 256, done ? 270 : 230);
    if (name) {
      ctx.fillStyle = done ? '#1c1917' : '#cbd5e1';
      ctx.font = 'bold 40px system-ui, sans-serif';
      wrapText(ctx, name, 440).forEach((l, i) => ctx.fillText(l, 256, 340 + i * 48));
    }
    return c.toDataURL('image/png');
  } catch { return null; }
};

const setMetadata = (snap, done) => {
  if (!bgSupport().mediaSession) return;
  try {
    const art = makeArtwork({ done, name: snap.name });
    const artwork = [
      ...(art ? [{ src: art, sizes: '512x512', type: 'image/png' }] : []),
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: done ? `¡FIN! · ${snap.name || 'Descanso terminado'}` : (snap.name ? `Descanso · ${snap.name}` : 'Descanso'),
      artist: done ? (snap.next ? `Sigue: ${snap.next}` : 'Descanso terminado') : 'Iron Commander',
      album: done ? 'Toca APAGAR o abre la app' : 'Timer de descanso',
      artwork,
    });
  } catch { /* metadata is cosmetic */ }
};

// ── Release everything ───────────────────────────────────────────────────────────────
export const stopBackground = (finalNote = '') => {
  if (!state) return;
  const s = state;
  state = null;
  for (const fn of s.cleanup.slice().reverse()) { try { fn(); } catch { /* best effort */ } }
  if (finalNote) note(finalNote);
};

// ── Media Session actions shared by both experiments ─────────────────────────────────
const keepPlaying = () => {
  const el = state?.audio || state?.video;
  if (el && el.paused) el.play().catch(() => {});
};
const installActions = (st) => {
  if (!bgSupport().mediaSession) return [];
  const ms = navigator.mediaSession;
  const onPause = () => {
    if (state !== st) return;
    if (st.alarming) { note('Pausa durante la alarma → apagada.'); st.actions.onDismiss?.(); }
    else if (st.audioLost) note('Pausa: el audio ya lo tiene otra app; no se reanuda a la fuerza.');
    else { note('Pausa ignorada: la cuenta sigue (el audio no se corta).'); keepPlaying(); }
  };
  const onStopAction = () => {
    if (state !== st) return;
    if (st.alarming) { note('Stop durante la alarma → apagada.'); st.actions.onDismiss?.(); }
    else { note('Stop: descanso saltado.'); st.actions.onStop?.(); }
  };
  // "play" is the athlete's own tap on our notification: that one does take the audio back.
  const handlers = { pause: onPause, stop: onStopAction, play: () => { st.audioLost = false; keepPlaying(); } };
  const registered = [];
  for (const [a, h] of Object.entries(handlers)) {
    try { ms.setActionHandler(a, h); registered.push(a); } catch { /* unsupported action */ }
  }
  st.cleanup.push(() => { for (const a of registered) { try { ms.setActionHandler(a, null); } catch { /* ignore */ } } });
  return registered;
};

// ── A) Picture-in-Picture ────────────────────────────────────────────────────────────
// Colores y fuente de la ventana PiP. Clásico: slate/ámbar y monoespaciada (como siempre). «Diseño nuevo» (`snap.newDesign`): fondo ic-bg, volt, rojo de la
// intensidad y Barlow Condensed 800 en los números. Solo cambia el dibujo: cómo se abre / cierra la ventana y el audio no se tocan.
const PIP_CLASSIC = { bg: '#0f172a', bgDone: '#f59e0b', label: '#94a3b8', time: '#fff', timeRed: '#ef4444', doneInk: '#000', track: '#1e293b', fill: '#f59e0b', font: (px) => `bold ${px}px ui-monospace, monospace` };
// (los nombres de fuente CSS no distinguen mayúsculas: en minúscula para no confundirse con texto de pantalla en el escáner de vocabulario)
const COND_FAMILY = ['barlow condensed', 'arial narrow', 'system-ui', 'sans-serif'].map((f) => (f.includes(' ') ? JSON.stringify(f) : f)).join(', ');
const PIP_NEW = { bg: '#101215', bgDone: '#C8F031', label: '#9AA0A8', time: '#C8F031', timeRed: '#D7262B', doneInk: '#101215', track: '#2C3036', fill: '#C8F031', font: (px) => ['800', `${px}px`, COND_FAMILY].join(' ') };
export const drawFrame = (ctx, w, h, { remainingSecs, totalSecs, name, newDesign }, done) => {
  const t = newDesign ? PIP_NEW : PIP_CLASSIC;
  if (newDesign) { try { document.fonts?.load?.(['800', '84px', COND_FAMILY].join(' ')); } catch { /* best effort: si no está cargada, se dibuja con la de respaldo */ } }
  ctx.fillStyle = done ? t.bgDone : t.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = done ? t.doneInk : t.label;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const label = (name || 'Descanso').length > 26 ? `${(name || '').slice(0, 25)}…` : (name || 'Descanso');
  ctx.fillText(label, w / 2, 34);
  ctx.fillStyle = done ? t.doneInk : (remainingSecs <= 10 ? t.timeRed : t.time);
  ctx.font = t.font(done ? 40 : (newDesign ? 104 : 84));
  ctx.fillText(done ? '¡FIN!' : fmt(remainingSecs), w / 2, done ? h / 2 + 14 : h / 2 + 30);
  if (!done && totalSecs > 0) {
    // «Diseño nuevo»: lo que QUEDA, como la fila de la tarjeta. Clásico: lo que pasó.
    const left = remainingSecs / totalSecs;
    const p = Math.min(1, Math.max(0, newDesign ? left : 1 - left));
    ctx.fillStyle = t.track; ctx.fillRect(20, h - 28, w - 40, 8);
    ctx.fillStyle = newDesign && remainingSecs <= 10 ? t.timeRed : t.fill; ctx.fillRect(20, h - 28, (w - 40) * p, 8);
  }
};

// Best effort, attached to the running media state. Must run inside the user gesture that
// started the rest (the tap on a set's check button).
const releasePip = (st, msg) => {
  const pip = st.pip;
  if (!pip) return;
  st.pip = null;
  for (const fn of pip.cleanup.slice().reverse()) { try { fn(); } catch { /* best effort */ } }
  if (msg && state === st) note(msg);
};

const attachPip = async (st) => {
  if (st.pip) return true; // already open: the next set just keeps it
  const sup = bgSupport();
  if (!sup.pip || !sup.captureStream) { console.info('[restBg] PiP no disponible', sup); return false; }

  const W = 320, H = 180;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const pip = { cleanup: [], draw: null, video: null };
  st.pip = pip;

  pip.draw = () => drawFrame(ctx, W, H, st.getSnapshot(), st.alarming);
  pip.draw();
  const drawTimer = setInterval(pip.draw, 250);
  pip.cleanup.push(() => clearInterval(drawTimer));

  const video = document.createElement('video');
  video.muted = true; video.playsInline = true;
  video.setAttribute('autopictureinpicture', '');
  try { video.autoPictureInPicture = true; } catch { /* attribute only exists in some builds */ }
  video.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0';
  const stream = canvas.captureStream(5);
  video.srcObject = stream;
  document.body.appendChild(video);
  pip.video = video;
  pip.cleanup.push(() => { stream.getTracks().forEach(t => t.stop()); video.srcObject = null; video.remove(); });

  // Does the browser accept the "enter PiP automatically on leaving" handler at all?
  let autoNote = 'enterpictureinpicture: no soportado';
  try {
    navigator.mediaSession.setActionHandler('enterpictureinpicture', () => { video.requestPictureInPicture().catch(() => {}); });
    autoNote = 'enterpictureinpicture: aceptado';
    pip.cleanup.push(() => { try { navigator.mediaSession.setActionHandler('enterpictureinpicture', null); } catch { /* ignore */ } });
  } catch { /* unsupported action name throws */ }

  try {
    await video.play();
    await video.requestPictureInPicture();
  } catch (e) {
    console.info('[restBg] PiP rechazado', e?.name, e?.message);
    releasePip(st);
    return false;
  }
  if (state !== st || st.pip !== pip) { releasePip(st); return false; } // the rest ended meanwhile

  // Closing the floating window: with the alarm sounding it is "apagar" (everything is
  // released); while counting it only drops the PiP (notification and timer carry on).
  // Coming back to the app through the window (visible page) must not wipe the end alert.
  const onLeave = () => {
    if (state !== st || st.pip !== pip) return;
    const vis = document.visibilityState;
    if (st.alarming && vis !== 'visible') {
      note(`Ventana flotante cerrada durante la alarma (visibilityState=${vis}) → apagada.`);
      st.actions.onDismiss?.();
    } else if (st.alarming) {
      releasePip(st, 'PiP cerrado al volver a la app: la alerta queda en pantalla.');
    } else {
      releasePip(st, `PiP cerrado (visibilityState=${vis}): sigue la notificación.`);
    }
  };
  video.addEventListener('leavepictureinpicture', onLeave);
  pip.cleanup.push(() => video.removeEventListener('leavepictureinpicture', onLeave));
  pip.cleanup.push(() => { if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {}); });
  note(`PiP abierto (${autoNote}).`);
  return true;
};

// ── B) Player notification (silent audio + Media Session) ────────────────────────────
// Must run inside the user gesture that started the rest.
const startMediaCore = async ({ getSnapshot, onStop, onDismiss }) => {
  // A new rest while the notification is already counting: refresh it, keep the audio (and, if
  // the system took the audio away, do not ask for it back).
  if (state?.mode === 'media' && !state.alarming) {
    state.getSnapshot = getSnapshot; state.actions = { onStop, onDismiss };
    setMetadata(getSnapshot(), false);
    note(state.audioLost ? 'Media: descanso nuevo; el audio lo tiene otra app, no se pide de vuelta.' : 'Media: descanso nuevo, notificación actualizada (el audio sigue).');
    return true;
  }
  stopBackground();
  const sup = bgSupport();
  const cleanup = [];
  const st = { mode: 'media', cleanup, getSnapshot, actions: { onStop, onDismiss }, alarming: false, switching: false, audioLost: false };
  state = st;
  cleanup.push(() => releasePip(st));

  const sUrl = silentUrl();
  const aUrl = alarmUrl();
  cleanup.push(() => { URL.revokeObjectURL(sUrl); URL.revokeObjectURL(aUrl); });
  const audio = new Audio(sUrl);
  audio.loop = true;
  st.audio = audio; st.alarmSrc = aUrl; st.silentSrc = sUrl;
  cleanup.push(() => { audio.pause(); audio.removeAttribute('src'); audio.load(); });

  // Android can pause the element on its own (another app took the audio focus: music, a call).
  // During the alarm that means "apagar". During the count we do NOT fight for it: taking the
  // focus back would pause the other app again and again. The count carries on with what is
  // left (the PiP window, the in-app timer) and the alarm falls back to WebAudio, which mixes.
  const onNativePause = () => {
    if (state !== st || st.switching) return;
    if (st.alarming) { note('El sistema pausó el audio durante la alarma → apagada.'); st.actions.onDismiss?.(); }
    else if (!st.audioLost) { st.audioLost = true; note('El sistema pausó el audio (otra app tomó el foco): no se reanuda a la fuerza.'); }
  };
  audio.addEventListener('pause', onNativePause);
  cleanup.push(() => audio.removeEventListener('pause', onNativePause));

  try {
    await audio.play(); // needs the tap that started the rest
  } catch (e) {
    note(`Audio falló: ${e?.name || 'error'} — ${e?.message || ''}`);
    stopBackground(`Audio falló: ${e?.name || 'error'}`);
    return false;
  }

  const notes = [];
  if (sup.mediaSession) {
    const ms = navigator.mediaSession;
    const snap = getSnapshot();
    setMetadata(snap, false);
    try { ms.playbackState = 'playing'; } catch { /* ignore */ }
    notes.push('metadata OK');
    const updatePosition = () => {
      if (!sup.positionState || state !== st || st.alarming) return;
      const s = st.getSnapshot();
      const duration = Math.max(1, s.totalSecs);
      const position = Math.min(duration, Math.max(0, duration - s.remainingSecs));
      try { ms.setPositionState({ duration, playbackRate: 1, position }); } catch { /* ignore */ }
    };
    updatePosition();
    const posTimer = setInterval(updatePosition, 1000);
    cleanup.push(() => clearInterval(posTimer));
    notes.push(sup.positionState ? 'setPositionState OK' : 'sin setPositionState');
    const registered = installActions(st);
    notes.push(`acciones registradas: ${registered.join('/') || 'ninguna'}`);
    cleanup.push(() => {
      try { ms.setPositionState(); } catch { /* ignore */ }
      try { ms.playbackState = 'none'; ms.metadata = null; } catch { /* ignore */ }
    });
  } else {
    notes.push('sin Media Session');
  }
  note(`Media activa: ${notes.join(', ')}.`);
  return true;
};

// Entry point, called from the tap on a set's "complete": the notification (audio + Media
// Session) and the PiP window start together. Both sync parts run before any await, so both
// keep the tap's user activation; a PiP that can't open leaves the notification running.
// Mode 'pip' (setting "PiP"): just the floating window. No <audio>, so the music app keeps
// the audio focus; the alarm is the short-clip one played by the timer (bgHandlesAlarm is false).
// The PiP is best effort.
const startPipOnly = async ({ getSnapshot, onStop, onDismiss }) => {
  if (state?.mode === 'pip' && !state.alarming) {
    state.getSnapshot = getSnapshot; state.actions = { onStop, onDismiss };
    if (state.pip) { note('Solo PiP: descanso nuevo, la ventana sigue.'); return true; }
    // The window was closed at the previous rest's T-10 (see bgPreAlert): a new rest (a new tap)
    // opens it again.
    note('Solo PiP: descanso nuevo, se vuelve a abrir la ventana.');
    return attachPip(state);
  }
  stopBackground();
  const st = { mode: 'pip', cleanup: [], getSnapshot, actions: { onStop, onDismiss }, alarming: false, switching: false, pip: null };
  state = st;
  st.cleanup.push(() => releasePip(st));
  const ok = await attachPip(st);
  if (!ok && state === st) stopBackground('Solo PiP: la ventana no se abrió; la cuenta sigue dentro de la app.');
  return ok;
};

export const startBackground = async (params) => {
  if (bgMode === 'music') return startPipOnly(params);
  const mediaP = startMediaCore(params);
  const st = state;
  const pipP = st ? attachPip(st) : Promise.resolve(false);
  const [mediaOk] = await Promise.all([mediaP, pipP]);
  return mediaOk;
};

// ── Pre-alert (T-10) ─────────────────────────────────────────────────────────────────
// Returns true when it already sounded through the background audio ("Completo"); false when
// the caller must play the short clip itself.
//  - "PiP": with the PiP video playing, ANY sound of the page takes persistent audio focus and
//    pauses the music for good. So the floating window is closed first (video paused, exit PiP,
//    stream stopped), and only then does the caller play the clip. It stays closed for the rest
//    of the count (the rest timer's Wake Lock keeps the screen on); the next rest reopens it.
//  - "Completo": the pre-alert goes out through the same <audio> element that keeps the page
//    alive (source swapped to a ~1 s triple beep, then back to the silent loop ONLY when the clip
//    fires 'ended'; if 'ended' does not come within 3 s it goes back anyway), like the alarm does.
const closePipBeforeSound = async (st) => {
  const pip = st.pip;
  if (!pip) return;
  try { pip.video?.pause(); } catch { /* ignore */ }
  try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); } catch { /* already closed */ }
  if (state === st && st.pip === pip) releasePip(st, 'PiP cerrado a T-10, antes del pre-aviso.');
};

const preAlertViaAudio = (st) => {
  const { audio, silentSrc } = st;
  st.switching = true;
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    audio.removeEventListener('ended', restore);
    if (state === st && !st.alarming) { // the alarm may already own the element
      try { audio.src = silentSrc; audio.loop = true; audio.play().catch(() => {}); } catch { /* ignore */ }
    }
    setTimeout(() => { if (state === st) st.switching = false; }, 300);
  };
  try {
    audio.loop = false;
    audio.src = getLongPreAlertClipUrl();
    audio.addEventListener('ended', restore);
    audio.play().catch((e) => { note(`Media: el pre-aviso no pudo sonar (${e?.name})`); restore(); });
  } catch { restore(); return false; }
  setTimeout(restore, 3000); // safety net if 'ended' never comes
  try { if (navigator.vibrate) navigator.vibrate(80); } catch { /* ignore */ }
  return true;
};

export const bgPreAlert = async () => {
  const st = state;
  if (!st || st.alarming) return false;
  if (st.mode === 'pip') { await closePipBeforeSound(st); return false; }
  if (st.mode === 'media' && !st.audioLost) return preAlertViaAudio(st);
  return false;
};

// ── Timer reached 0 ──────────────────────────────────────────────────────────────────
export const bgComplete = () => {
  if (!state) return;
  const st = state;
  st.alarming = true;
  st.pip?.draw(); // the floating window flips to ¡FIN! at once
  // media: the alarm goes through the same <audio> element that is keeping the page alive,
  // and the notification flips to "¡FIN!" (title, subtitle with what follows, big picture).
  // Not when the system took the audio away, and not in 'pip' mode: there the timer plays the
  // short-clip alarm (which also vibrates) itself (bgHandlesAlarm is false).
  const viaAudio = st.mode === 'media' && !st.audioLost;
  if (st.mode === 'media') {
    const { audio, alarmSrc } = st;
    const snap = st.getSnapshot();
    setMetadata(snap, true);
    try {
      if (bgSupport().positionState) navigator.mediaSession.setPositionState({ duration: Math.max(1, snap.totalSecs), playbackRate: 1, position: Math.max(1, snap.totalSecs) });
    } catch { /* ignore */ }
    if (viaAudio) {
      st.switching = true;
      try {
        audio.src = alarmSrc;
        audio.loop = true;
        audio.play().catch((e) => note(`Media: la alarma no pudo sonar (${e?.name})`));
      } catch { /* ignore */ }
      setTimeout(() => { if (state === st) st.switching = false; }, 300);
    }
  }
  const cap = setTimeout(() => stopBackground('Alarma de fondo cortada por el tope de 30 s.'), ALARM_CAP_MS);
  st.cleanup.push(() => clearTimeout(cap));
  if (viaAudio) {
    // Vibration parity with the foreground alarm (playTacticalAlarm vibrates; the <audio>
    // path doesn't). Chrome only honours it while the page is visible, so this is the
    // in-app case; in the background the sound and the notification carry the alert.
    vibrateAlarm();
    const vib = setInterval(vibrateAlarm, ALARM_VIBRATE_REPEAT_MS);
    st.cleanup.push(() => { clearInterval(vib); stopVibration(); });
  }
  note(viaAudio ? 'fin del descanso: alarma por <audio> (tope 30 s)' : `fin del descanso: alarma de clips cortos (${st.mode === 'pip' ? 'modo PiP' : 'el audio de fondo lo perdió otra app'})`);
};

// El «Sigue» cambió (se reordenó la sesión): si la alarma ya suena, la notificación de la pantalla bloqueada se vuelve a escribir.
export const bgRefresh = () => { if (state?.alarming && state.mode === 'media') setMetadata(state.getSnapshot(), true); };
