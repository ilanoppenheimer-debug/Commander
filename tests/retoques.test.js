// @vitest-environment jsdom
// Retoques: teclado de segundos, nota y «Actualizar plantilla» del diseño nuevo. Datos inventados.
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import { instalarCloseWatcher } from './helpers/closeWatcherFalso.js';
import { useDesignStore } from '../src/stores/designStore.js';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';
import { SecondsNumPad } from '../src/components/keypad/SecondsNumPad.jsx';
import { SecondsSheet } from '../src/components/session-new/SecondsSheet.jsx';
import { NoteModal } from '../src/components/session/NoteModal.jsx';
import { NoteSheet } from '../src/components/session-new/NoteSheet.jsx';
import { UpdateRoutineSheet } from '../src/components/routineUpdate/UpdateRoutineSheet.jsx';
import { BLOCK_TEMPLATES } from '../src/constants/blockTemplates.js';
import * as routineUpdate from '../src/utils/routineUpdate.js';
import { formatSetSummary } from '../src/utils/formatters.js';
import { generateSessionReport } from '../src/utils/sessionExport.js';
import { clock } from '../src/components/session-new/format.js';
import { lineaDeSerie } from '../src/utils/sessionView.js';
import { implausibleValues } from '../src/utils/dataReview/sessions.js';

const UNIDAD = 'ironcmdr_seconds_pad_unit';
let cw;
beforeEach(() => { cw = instalarCloseWatcher(); localStorage.clear(); useDesignStore.setState({ newDesign: true }); });
afterEach(() => { cleanup(); cw.quitar(); useDesignStore.setState({ newDesign: false }); vi.restoreAllMocks(); });

const boton = (name) => screen.getByRole('button', { name });
const click = (el) => fireEvent.click(el);
const confirmacion = () => screen.queryByTestId('confirm-dialog');
const pintar = (C, props) => render(h(ConfirmProvider, null, h(C, props)));
const pulsar = (el) => { fireEvent.pointerDown(el); fireEvent.pointerUp(el); };

// ── Teclado de segundos ──────────────────────────────────────────────────────
// La misma secuencia de toques en los dos teclados. `borrar` = toque corto; `largo` = dejar apretado.
const TECLAS = {
  viejo: { borrar: () => screen.getByText('⌫'), ok: () => boton('✓'), unidad: (u) => boton(u === 'min' ? 'Minutos' : 'Segundos') },
  nuevo: { borrar: () => boton('Borrar'), ok: () => boton('Listo'), unidad: (u) => screen.getByRole('radio', { name: u === 'min' ? 'Minutos' : 'Segundos' }) },
};
const correr = async (cual, { inicial, recordada, pasos }) => {
  cleanup(); localStorage.clear();
  if (recordada) localStorage.setItem(UNIDAD, recordada);
  const onSave = vi.fn(); const onClose = vi.fn();
  const vibraciones = [];
  navigator.vibrate = (v) => vibraciones.push(v);
  render(h(cual === 'viejo' ? SecondsNumPad : SecondsSheet, { open: true, onClose, initialValue: inicial, setIndex: 2, onSave, nombre: 'Plancha' }));
  const t = TECLAS[cual];
  for (const p of pasos) {
    if (p === 'borrar') pulsar(t.borrar());
    else if (p === 'largo') { vi.useFakeTimers(); fireEvent.pointerDown(t.borrar()); act(() => { vi.advanceTimersByTime(700); }); vi.useRealTimers(); fireEvent.pointerUp(t.borrar()); }
    else if (p === 'ok') click(t.ok());
    else if (p === 'min' || p === 's') click(t.unidad(p));
    else click(boton(p));
  }
  delete navigator.vibrate;
  return { guardado: onSave.mock.calls, cerrado: onClose.mock.calls.length, unidad: localStorage.getItem(UNIDAD), vibraciones };
};

describe('teclado de segundos: la hoja nueva hace lo mismo que el anterior', () => {
  const CASOS = [
    ['escribir y confirmar', { pasos: ['4', '5', 'ok'] }],
    ['tope de segundos (10800)', { pasos: ['1', '0', '8', '0', '0', 'ok'] }],
    ['un segundo sobre el tope no entra', { pasos: ['1', '0', '8', '0', '1', 'ok'] }],
    ['tope de minutos (180)', { pasos: ['min', '1', '8', '0', 'ok'] }],
    ['un minuto sobre el tope no entra', { pasos: ['min', '1', '8', '1', 'ok'] }],
    ['minutos se guardan en segundos y se recuerda la unidad', { pasos: ['min', '2', 'ok'] }],
    ['unidad recordada al abrir', { recordada: 'min', pasos: ['3', 'ok'] }],
    ['con valor inicial parte en segundos', { inicial: 90, recordada: 'min', pasos: ['ok'] }],
    ['cambiar de unidad borra lo escrito', { pasos: ['4', '5', 'min', 'ok'] }],
    ['borrar uno', { pasos: ['4', '5', 'borrar', 'ok'] }],
    ['borrado largo', { inicial: 90, pasos: ['largo', '3', '0', 'ok'] }],
    ['0 no se guarda ni cambia la unidad', { recordada: 's', pasos: ['min', '0', 'ok'] }],
  ];
  // Lo que se guarda y la unidad que queda (los números fijos: los dos teclados comparten la lógica).
  const ESPERADO = [
    ['45', 's'], ['10800', 's'], ['1080', 's'], ['10800', 'min'], ['1080', 'min'], ['120', 'min'], ['180', 'min'], ['90', 's'], [null, null], ['4', 's'], ['30', 's'], [null, 's'],
  ];
  CASOS.forEach(([nombre, caso], i) => {
    it(nombre, async () => {
      const viejo = await correr('viejo', caso);
      expect(await correr('nuevo', caso)).toEqual(viejo);
      const [guardado, unidad] = ESPERADO[i];
      expect(viejo.guardado).toEqual(guardado == null ? [] : [[guardado]]);
      expect(viejo.unidad).toBe(unidad);
    });
  });
  it('cabecera, unidad bajo el número y teclas en el orden del teclado de peso', () => {
    render(h(SecondsSheet, { open: true, onClose: () => {}, initialValue: '', setIndex: 2, onSave: () => {}, nombre: 'Plancha' }));
    const d = screen.getByRole('dialog', { name: 'Tiempo' });
    expect(d.textContent).toContain('SERIE 2'); expect(d.textContent).toContain('Plancha');
    expect(screen.getByTestId('segundos').textContent).toBe('—segundos');
    const cifras = within(d).getAllByRole('button').map((b) => b.textContent).filter((t) => /^\d$/.test(t));
    expect(cifras.join('')).toBe('7894561230');
  });
  it('✕, tocar fuera y «atrás» cierran sin guardar', async () => {
    for (const cerrar of [() => click(boton('Cerrar')), () => click(screen.getByRole('dialog', { name: 'Tiempo' }).parentElement), () => cw.atras()]) {
      cleanup();
      const onSave = vi.fn(); const onClose = vi.fn();
      render(h(SecondsSheet, { open: true, onClose, initialValue: 45, setIndex: 1, onSave, nombre: 'Plancha' }));
      await cerrar();
      expect(onClose).toHaveBeenCalledTimes(1); expect(onSave).not.toHaveBeenCalled();
    }
  });
});

// ── Nota ─────────────────────────────────────────────────────────────────────
const area = () => screen.getByRole('textbox');
const escribir = (v) => fireEvent.change(area(), { target: { value: v } });
const nota = (props = {}) => { const p = { onClose: vi.fn(), onSave: vi.fn(), initialText: 'previa', sobre: 'Sentadilla', ...props }; pintar(NoteSheet, p); return p; };

describe('nota: hoja nueva', () => {
  const FRASES = [['Molestia', 'Molestia'], ['Cambio variante', 'Cambio variante'], ['Máquina ocupada', 'Máquina ocupada'], ['Set fácil', 'Fácil'], ['Casi falla', 'Casi falla']];
  it('cada botón escribe el mismo texto que en el diseño anterior; «PR personal» no está', () => {
    for (const [viejo, nuevo] of FRASES) {
      cleanup();
      const a = vi.fn(); pintar(NoteModal, { open: true, onClose: () => {}, initialText: 'previa', onSave: a });
      click(boton(`+ ${viejo}`)); click(boton('Guardar'));
      cleanup();
      const b = nota(); click(boton(nuevo)); click(boton('GUARDAR'));
      expect(b.onSave.mock.calls).toEqual(a.mock.calls);
      expect(b.onClose).toHaveBeenCalledTimes(1);
    }
    cleanup(); nota();
    expect(screen.queryByRole('button', { name: /PR personal/ })).toBeNull();
  });
  it('guarda recortado, corta en 500 y el contador aparece desde 400', () => {
    const p = nota();
    escribir('x'.repeat(399)); expect(screen.queryByText(/\/500/)).toBeNull();
    escribir('x'.repeat(400)); expect(screen.getByText('400/500')).toBeTruthy();
    escribir('x'.repeat(620)); expect(area().value).toHaveLength(500);
    escribir('  molestia en el codo  '); click(boton('GUARDAR'));
    expect(p.onSave).toHaveBeenCalledWith('molestia en el codo');
  });
  const SALIDAS = {
    '✕': () => click(boton('Cerrar')),
    'tocar fuera': () => click(screen.getByRole('dialog', { name: 'Nota' }).parentElement),
    'Escape': () => fireEvent.keyDown(document, { key: 'Escape' }),
    '«atrás»': () => cw.atras(),
  };
  for (const [como, salir] of Object.entries(SALIDAS)) {
    it(`${como}: sin cambios cierra; con cambios pregunta antes de perderla`, async () => {
      if (como === 'Escape') cw.quitar(); // sin CloseWatcher manda la tecla
      const sin = nota(); await salir();
      await waitFor(() => expect(sin.onClose).toHaveBeenCalledTimes(1)); expect(confirmacion()).toBeNull();
      cleanup();
      const p = nota(); escribir('otra cosa'); await salir();
      await waitFor(() => expect(confirmacion()).toBeTruthy());
      expect(confirmacion().textContent).toContain('¿Descartar los cambios?'); expect(p.onClose).not.toHaveBeenCalled();
      click(boton('Descartar'));
      await waitFor(() => expect(p.onClose).toHaveBeenCalledTimes(1));
      expect(p.onSave).not.toHaveBeenCalled();
    });
  }
});

describe('nota: Escape con la pregunta a la vista', () => {
  it('cancela la pregunta y no la vuelve a abrir; después se puede salir igual', async () => {
    cw.quitar();
    const p = nota(); escribir('otra cosa');
    const escape = () => fireEvent.keyDown(document, { key: 'Escape' });
    escape(); await waitFor(() => expect(confirmacion()).toBeTruthy());
    escape(); await waitFor(() => expect(confirmacion()).toBeNull());
    await new Promise((r) => setTimeout(r, 20));
    expect(confirmacion()).toBeNull(); expect(p.onClose).not.toHaveBeenCalled(); expect(area().value).toBe('otra cosa');
    click(boton('Cerrar')); await waitFor(() => expect(confirmacion()).toBeTruthy());
  });
});

// ── Actualizar plantilla ─────────────────────────────────────────────────────
const CAMBIOS = [
  { type: 'update_set', exerciseName: 'Sentadilla', setIndex: 0, before: { weight: 140, reps: 5 }, after: { weight: 145, reps: 5 } },
  { type: 'add_set', exerciseName: 'Sentadilla', set: { weight: 120, reps: 8 } },
  { type: 'add_exercise', exercise: { name: 'Face pull' }, sets: [{}, {}, {}] },
  { type: 'replace_exercise', from: 'Press banca', to: 'Press inclinado', sets: [{}] },
];
const hoja = (cambios = CAMBIOS, extra = {}) => {
  vi.spyOn(routineUpdate, 'diffRoutineVsSession').mockReturnValue(cambios);
  const p = { onClose: vi.fn(), onUpdated: vi.fn(), routine: { id: 'r1', name: 'TORSO A' }, session: { exercises: [] }, ...extra };
  pintar(UpdateRoutineSheet, p); return p;
};

describe('actualizar plantilla: hoja nueva', () => {
  it('una línea por cambio y el texto de lo que se mantiene', () => {
    hoja();
    const lineas = within(screen.getByRole('dialog', { name: 'Actualizar plantilla' })).getAllByRole('listitem').map((li) => li.textContent);
    expect(lineas[0]).toMatch(/Sentadilla · Serie 1.*140.*× 5 → 145.*× 5/);
    expect(lineas[1]).toMatch(/Serie nueva · 120.*× 8/);
    expect(lineas[2]).toBe('Face pullNuevo · 3 series');
    expect(lineas[3]).toBe('Press banca → Press inclinado1 serie de esta sesión, sin el plan del original');
    expect(screen.getByText('Lo que no hiciste en esta sesión se mantiene. Antes se guarda una copia.')).toBeTruthy();
  });
  it('sin cambios lo dice y no ofrece aplicar', () => {
    hoja([]);
    expect(screen.getByText('No hay cambios')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'APLICAR' })).toBeNull();
  });
  it('mientras guarda no se cierra; al terminar avisa y cierra', async () => {
    let terminar;
    vi.spyOn(routineUpdate, 'updateRoutineFromSession').mockReturnValue(new Promise((r) => { terminar = r; }));
    const p = hoja();
    click(boton('APLICAR'));
    expect(boton('APLICANDO…').disabled).toBe(true); expect(boton('Cerrar').disabled).toBe(true);
    click(screen.getByRole('dialog', { name: 'Actualizar plantilla' }).parentElement); await cw.atras();
    expect(p.onClose).not.toHaveBeenCalled();
    terminar({ ok: true, routine: { id: 'r1' } });
    await waitFor(() => expect(p.onClose).toHaveBeenCalledTimes(1));
    expect(p.onUpdated).toHaveBeenCalledWith({ id: 'r1' });
  });
  for (const [como, simular] of [['responde que no', (m) => m.mockResolvedValue({ ok: false, reason: 'routine-not-found' })], ['se cae', (m) => m.mockRejectedValue(new Error('disco'))]]) {
    it(`si ${como}, lo dice y no se cierra`, async () => {
      simular(vi.spyOn(routineUpdate, 'updateRoutineFromSession'));
      const p = hoja();
      click(boton('APLICAR'));
      expect((await screen.findByRole('alert')).textContent).toBe('No se pudo actualizar la plantilla.');
      expect(p.onClose).not.toHaveBeenCalled(); expect(boton('APLICAR').disabled).toBe(false);
    });
  }
});

describe('texto de la plantilla de bloque', () => {
  it('sin voseo', () => { expect(BLOCK_TEMPLATES.custom.description).toBe('Vacío, defines todo a mano'); });
});

describe('series largas (cardio): 75 min y el tope de 3 h', () => {
  const serie = { seconds: '4500', completed: true };
  it('los textos que se comparten y van al Coach dicen «75 min»', () => {
    expect(formatSetSummary(serie)).toBe('75 min');
    expect(formatSetSummary({ seconds: '10800' })).toBe('180 min');
    const texto = generateSessionReport({ name: 'CARDIO', completedAt: '2026-12-01T12:00:00-03:00', exercises: [{ name: 'Bicicleta', equipment: 'machine', sets: [serie] }] });
    expect(texto).toContain('75 min');
  });
  it('la sesión y el Historial dicen 75:00', () => {
    expect(clock(4500)).toBe('75:00');
    expect(lineaDeSerie(serie, { equipment: 'machine', measurement: 'time' }).texto).toBe('75:00');
  });
  it('«Revisar datos» no marca lo permitido; sí lo que pasa de 3 h', () => {
    const revisar = (seconds) => JSON.stringify(implausibleValues.run({ history: [{ historyId: 'h', name: 'CARDIO', completedAt: '2026-12-01T12:00:00-03:00', durationSec: 3 * 3600, exercises: [{ name: 'Bicicleta', sets: [{ seconds, completed: true }] }] }], metadata: {} }));
    expect(revisar('10800')).not.toContain('10800 s');
    expect(revisar('10801')).toContain('10801 s');
  });
});
