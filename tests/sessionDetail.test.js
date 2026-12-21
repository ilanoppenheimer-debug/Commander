// @vitest-environment jsdom
// PR "detalle de sesión": formato es-CL de 24 h (dateFormat), nombre único de "Guardar como plantilla" (nextTemplateName)
// y guarda de doble toque / fallo del guardado en el detalle.
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { fmtDateTime, fmtDate, fmtNumber } from '../src/utils/dateFormat.js';
import { nextTemplateName } from '../src/utils/routineNaming.js';

describe('dateFormat (es-CL, 24 h)', () => {
  it('19:02:48 se muestra 19:02:48, sin a. m./p. m. (zona del dispositivo: Santiago en los tests)', () => {
    expect(fmtDateTime('2026-11-27T22:02:48Z')).toBe('27-11-2026, 19:02:48');
  });
  it('mañana: 05:49:02 (no 5:49:02 a. m.)', () => {
    expect(fmtDateTime('2026-11-27T08:49:02Z')).toBe('27-11-2026, 05:49:02');
  });
  it('medianoche es 00:xx y no 24:xx', () => {
    expect(fmtDateTime('2026-11-28T03:00:05Z')).toBe('28-11-2026, 00:00:05');
  });
  it('mediodía es 12:xx', () => {
    expect(fmtDateTime('2026-11-27T15:30:00Z')).toBe('27-11-2026, 12:30:00');
  });
  it('acepta Date y string ISO; solo fecha y fecha corta', () => {
    expect(fmtDate(new Date('2026-11-27T22:02:48Z'))).toBe('27-11-2026');
    expect(fmtDate('2026-11-27T22:02:48Z', { day: '2-digit', month: 'short' })).toBe('27-nov');
  });
  it('números con punto de miles también en 4 cifras', () => {
    expect(fmtNumber(1234)).toBe('1.234');
    expect(fmtNumber(12345)).toBe('12.345');
    expect(fmtNumber(999)).toBe('999');
  });
});

describe('nextTemplateName', () => {
  const r = (...names) => names.map((name) => ({ name }));
  it('sin choque: "X (Plantilla)"', () => { expect(nextTemplateName('LEGS', r('Otra'))).toBe('LEGS (Plantilla)'); });
  it('con choque: "X (Plantilla 2)", luego 3', () => {
    expect(nextTemplateName('LEGS', r('LEGS (Plantilla)'))).toBe('LEGS (Plantilla 2)');
    expect(nextTemplateName('LEGS', r('LEGS (Plantilla)', 'LEGS (Plantilla 2)'))).toBe('LEGS (Plantilla 3)');
  });
  it('toma el mayor número aunque falte alguno', () => { expect(nextTemplateName('LEGS', r('LEGS (Plantilla 5)'))).toBe('LEGS (Plantilla 6)'); });
  it('compara por nombre normalizado (mayúsculas y tildes) como el clon', () => {
    expect(nextTemplateName('Café', r('cafe (PLANTILLA)'))).toBe('Café (Plantilla 2)');
  });
  it('no anida el sufijo: una sesión llamada "X (Plantilla)" sigue la misma familia', () => {
    expect(nextTemplateName('LEGS (Plantilla)', r('LEGS (Plantilla)'))).toBe('LEGS (Plantilla 2)');
  });
  it('cuenta también las archivadas (igual que clonar)', () => {
    expect(nextTemplateName('LEGS', [{ name: 'LEGS (Plantilla)', archived: true }])).toBe('LEGS (Plantilla 2)');
  });
  it('caracteres de regex en el nombre no rompen', () => {
    expect(nextTemplateName('Pierna (A+B) [1]', r('Pierna (A+B) [1] (Plantilla)'))).toBe('Pierna (A+B) [1] (Plantilla 2)');
  });
  it('nombres de otra familia no cuentan; sin nombre usa "Sesión"; sin lista no falla', () => {
    expect(nextTemplateName('LEGS', r('LEGS 2 (Plantilla)', 'TORSO (Plantilla)'))).toBe('LEGS (Plantilla)');
    expect(nextTemplateName('', [])).toBe('Sesión (Plantilla)');
    expect(nextTemplateName('LEGS', undefined)).toBe('LEGS (Plantilla)');
  });
});

describe('Guardar como plantilla en el detalle', () => {
  let SessionDetailModal, db, repo;
  beforeAll(async () => {
    SessionDetailModal = (await import('../src/components/history/SessionDetailModal.jsx')).default;
    ({ db } = await import('../src/db/database.js'));
    repo = await import('../src/db/repository.js');
  });
  afterEach(() => { cleanup(); }); // el último test dejaba el modal montado: su temporizador de foco (50 ms) disparaba tras cerrar el entorno («document is not defined» en CI)
  beforeEach(async () => { cleanup(); vi.restoreAllMocks(); await Promise.all(db.tables.map((t) => t.clear())); });
  const st = (w, r) => ({ id: `s${w}${r}`, type: 'normal', weight: w, reps: r, rpe: 8, completed: true });
  const SESSION = { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T22:02:48Z', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', sets: [st(100, 5)] }] };
  const open = async () => {
    const props = { session: SESSION, onClose: vi.fn(), onDeleted: vi.fn(), onEdit: vi.fn(), onOpenTrend: vi.fn(), onGoToRoutines: vi.fn() };
    render(h(SessionDetailModal, props));
    await screen.findByText('LEGS');
    return props;
  };

  it('el botón se deshabilita mientras guarda y el segundo toque no crea otra plantilla', async () => {
    let release;
    const gate = new Promise((res) => { release = res; });
    const real = repo.saveRoutine;
    const spy = vi.spyOn(repo, 'saveRoutine').mockImplementation(async (r) => { await gate; return real(r); });
    const props = await open();
    const btn = screen.getByTitle('Guardar como plantilla');
    fireEvent.click(btn);
    await waitFor(() => expect(btn.disabled).toBe(true));
    fireEvent.click(btn); fireEvent.click(btn);
    release();
    await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalledTimes(1));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(await db.routines.count()).toBe(1);
  });

  it('dos toques en el mismo ciclo (antes de que React redibuje y deshabilite el botón) crean una sola plantilla: la guarda de reentrada', async () => {
    const props = await open();
    const btn = screen.getByTitle('Guardar como plantilla');
    await act(async () => { btn.click(); btn.click(); }); // dentro de un mismo act el botón sigue habilitado para el segundo click
    await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 100));
    expect(props.onGoToRoutines).toHaveBeenCalledTimes(1);
    expect(await db.routines.count()).toBe(1);
  });

  it('el nombre se calcula con la lista de la base al tocar (no con la del modal), aunque se haya creado otra después de abrir', async () => {
    const props = await open();
    await db.routines.add({ routineId: 'r-x', id: 'r-x', name: 'LEGS (Plantilla)', exercises: [], lastPerformed: null });
    fireEvent.click(screen.getByTitle('Guardar como plantilla'));
    await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalled());
    expect(props.onGoToRoutines).toHaveBeenCalledWith('LEGS (Plantilla 2)');
    expect((await db.routines.toArray()).map((r) => r.name).sort()).toEqual(['LEGS (Plantilla 2)', 'LEGS (Plantilla)']);
  });

  it('si el guardado falla: no navega, no cierra y el botón vuelve a habilitarse para reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const real = repo.saveRoutine;
    let fail = true;
    vi.spyOn(repo, 'saveRoutine').mockImplementation(async (r) => { if (fail) throw new Error('disco lleno'); return real(r); });
    const props = await open();
    const btn = screen.getByTitle('Guardar como plantilla');
    fireEvent.click(btn);
    await waitFor(() => expect(btn.disabled).toBe(false));
    expect(props.onGoToRoutines).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(await db.routines.count()).toBe(0);
    fail = false;
    fireEvent.click(btn);
    await waitFor(() => expect(props.onGoToRoutines).toHaveBeenCalledWith('LEGS (Plantilla)'));
    expect(await db.routines.count()).toBe(1);
  });

  it('el botón de actualizar plantilla dice lo que hace y abre el modal con diff y "Aplicar cambios"', async () => {
    await db.routines.add({ routineId: 'r-o', id: 'r-o', name: 'Pierna', exercises: [{ id: 'x', name: 'Sentadilla', equipment: 'barbell', sets: [{ weight: 90, reps: 5, rpe: 0, type: 'normal' }] }] });
    await open();
    const b = await screen.findByTitle('Actualizar plantilla con esta sesión');
    expect(b.getAttribute('aria-label')).toBe('Actualizar plantilla con esta sesión');
    expect(screen.queryByTitle('Actualizar plantilla origen')).toBeNull();
    fireEvent.click(b);
    await screen.findByText('Elegir plantilla a actualizar');
    fireEvent.click(screen.getByText('Pierna'));
    await screen.findByText('Aplicar cambios');
  });
});
