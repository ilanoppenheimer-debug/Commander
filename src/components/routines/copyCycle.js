// Zona 4, R2: el ciclo «copiar contexto → pegar rutina». La app marca en qué paso va, nunca qué sesión toca.

// La hora de la última copia: estado de pantalla (no es dato del atleta ni va en los respaldos). Tiene que sobrevivir a que Android
// cierre la app mientras el atleta está en la del Coach.
export const COPIED_AT_KEY = 'iron_context_copied_at';
export const VIGENCIA_MS = 24 * 60 * 60 * 1000;

export const readCopiedAt = () => {
  try { const n = Number(localStorage.getItem(COPIED_AT_KEY)); return Number.isFinite(n) && n > 0 ? n : null; } catch { return null; }
};
export const writeCopiedAt = (ms) => { try { localStorage.setItem(COPIED_AT_KEY, String(ms)); } catch { /* sin almacenamiento: no sobrevive a recargar */ } };

// `copied`: la tarjeta dice «copiado». Deja de decirlo a las 24 h o al guardar una sesión posterior a la copia.
export const cycleState = ({ copiedAt, history, now = Date.now() }) => {
  const age = copiedAt == null ? null : now - copiedAt;
  const copied = age != null && age > -60000 && age < VIGENCIA_MS && !history.some((s) => Date.parse(s.completedAt) > copiedAt);
  return { copied, volt: copied || history.length === 0 ? 'pegar' : 'copiar' };
};

export const copiadoHace = (copiedAt, now = Date.now()) => {
  const min = Math.floor((now - copiedAt) / 60000);
  if (min < 1) return 'Hace un momento';
  return min < 60 ? `Hace ${min} min` : `Hace ${Math.floor(min / 60)} h`;
};

// Copia y dice si de verdad se copió.
export const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* sigue con el método viejo */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { return document.execCommand('copy') === true; } catch { return false; } finally { document.body.removeChild(ta); }
};
