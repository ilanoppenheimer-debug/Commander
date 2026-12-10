// @vitest-environment jsdom
// E6: las piezas de Rutinas (RoutinesTab y TemplatesAccordion) se prueban sueltas, sin montar App.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import RoutinesTab from '../src/components/routines/RoutinesTab.jsx';
import TemplatesAccordion from '../src/components/routines/TemplatesAccordion.jsx';

afterEach(cleanup);
const rt = (n, extra = {}) => ({ _id: n, id: `r${n}`, name: `PLANTILLA ${n}`, exercises: [{}, {}], archived: false, lastPerformed: null, ...extra });
const rowKey = (r) => r._id ?? r.id;
const accBase = (over = {}) => ({
  activeRoutines: [rt(1), rt(2)], archivedRoutines: [rt(3, { archived: true })],
  templatesExpanded: true, setTemplatesExpanded: vi.fn(),
  showArchivedTemplates: false, setShowArchivedTemplates: vi.fn(),
  editingTemplateId: null, setEditingTemplateId: vi.fn(),
  editingTemplateName: '', setEditingTemplateName: vi.fn(),
  templateMenuUp: false, setTemplateMenuUp: vi.fn(), rowKey,
  onOpenImport: vi.fn(), onCreateRoutine: vi.fn(), onStartRoutine: vi.fn(), onStartEditName: vi.fn(), onSaveName: vi.fn(),
  onCloneRoutine: vi.fn(), onToggleArchive: vi.fn(), onRequestDelete: vi.fn(), ...over,
});
const tabBase = (over = {}) => ({
  ...accBase(), activeBlocks: [], history: [],
  onOpenBlockReport: vi.fn(), onOpenCoachContext: vi.fn(), onStartFreestyle: vi.fn(), onDownload: vi.fn(), ...over,
});
const rowOf = (name) => screen.getByText(name).closest('div.relative');

describe('TemplatesAccordion', () => {
  it('cerrado: solo el encabezado con el conteo; el encabezado llama a setTemplatesExpanded con un updater que invierte', () => {
    const p = accBase({ templatesExpanded: false }); render(h(TemplatesAccordion, p));
    expect(screen.getByText('Mis plantillas (2)')).toBeTruthy();
    expect(screen.queryByText('Nueva')).toBeNull();
    fireEvent.click(screen.getByText('Mis plantillas (2)'));
    const fn = p.setTemplatesExpanded.mock.calls[0][0];
    expect(fn(false)).toBe(true); expect(fn(true)).toBe(false);
  });

  it('abierto: lista las activas con su conteo de ejercicios; Activas/Archivadas llaman a su setter', () => {
    const p = accBase(); render(h(TemplatesAccordion, p));
    expect(screen.getByText('PLANTILLA 1')).toBeTruthy(); expect(screen.queryByText('PLANTILLA 3')).toBeNull();
    expect(screen.getAllByText(/2 ejercicios/).length).toBe(2);
    fireEvent.click(screen.getByText('Archivadas (1)')); expect(p.setShowArchivedTemplates).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByText('Activas')); expect(p.setShowArchivedTemplates).toHaveBeenCalledWith(false);
  });

  it('archivadas: muestra las archivadas y "Desarchivar" en el menú', () => {
    const p = accBase({ showArchivedTemplates: true, editingTemplateId: 'menu-3' }); render(h(TemplatesAccordion, p));
    expect(screen.getByText('PLANTILLA 3')).toBeTruthy(); expect(screen.queryByText('PLANTILLA 1')).toBeNull();
    expect(screen.getByText('Desarchivar')).toBeTruthy();
  });

  it('el menú ⋮ abre y cierra por fila (clave _id) y decide si abre hacia arriba según el lugar libre', () => {
    const p = accBase(); render(h(TemplatesAccordion, p));
    const orig = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = () => ({ bottom: 700 });
    try { fireEvent.click(rowOf('PLANTILLA 2').querySelector('button.w-9')); } finally { Element.prototype.getBoundingClientRect = orig; }
    expect(p.setTemplateMenuUp).toHaveBeenCalledWith(true);
    expect(p.setEditingTemplateId).toHaveBeenCalledWith('menu-2');
    cleanup(); const q = accBase({ editingTemplateId: 'menu-1' }); render(h(TemplatesAccordion, q));
    fireEvent.click(rowOf('PLANTILLA 1').querySelector('button.w-9')); expect(q.setEditingTemplateId).toHaveBeenLastCalledWith(null); // abierto → cierra
  });

  it('el menú abre hacia arriba solo si debajo del botón hay menos de ~170 px hasta la barra de navegación', () => {
    const orig = Element.prototype.getBoundingClientRect;
    const click = (bottom) => { const p = accBase(); render(h(TemplatesAccordion, p)); Element.prototype.getBoundingClientRect = () => ({ bottom }); try { fireEvent.click(rowOf('PLANTILLA 1').querySelector('button.w-9')); } finally { Element.prototype.getBoundingClientRect = orig; } const r = p.setTemplateMenuUp.mock.calls[0][0]; cleanup(); return r; };
    // jsdom: innerHeight 768 y la barra de navegación sin altura → se usa 80: libre = 768 - 80 - bottom
    expect(click(400)).toBe(false); // 288 px libres
    expect(click(517)).toBe(false); // 171 px: justo alcanza
    expect(click(519)).toBe(true);  // 169 px: no alcanza → hacia arriba
    expect(click(700)).toBe(true);
  });

  it('las acciones del menú llaman a su callback con la plantilla y cierran el menú', () => {
    const p = accBase({ editingTemplateId: 'menu-1' }); render(h(TemplatesAccordion, p));
    const r = p.activeRoutines[0];
    fireEvent.click(screen.getByText('Editar nombre')); expect(p.onStartEditName).toHaveBeenCalledWith(expect.anything(), r);
    fireEvent.click(screen.getByText('Clonar')); expect(p.onCloneRoutine).toHaveBeenCalledWith(expect.anything(), r);
    fireEvent.click(screen.getByText('Archivar')); expect(p.onToggleArchive).toHaveBeenCalledWith(expect.anything(), r);
    fireEvent.click(screen.getByText('Borrar')); expect(p.onRequestDelete).toHaveBeenCalledWith(1);
    expect(p.setEditingTemplateId.mock.calls.filter((c) => c[0] === null).length).toBe(3); // clonar, archivar y borrar cierran
  });

  it('el play inicia la plantilla; el nombre pasa a edición y guardar llama a onSaveName', () => {
    const p = accBase(); const { rerender } = render(h(TemplatesAccordion, p));
    fireEvent.click(within(rowOf('PLANTILLA 1')).getByTitle('Iniciar plantilla')); expect(p.onStartRoutine).toHaveBeenCalledWith(p.activeRoutines[0]);
    fireEvent.click(screen.getByText('PLANTILLA 2')); expect(p.onStartEditName).toHaveBeenCalledWith(expect.anything(), p.activeRoutines[1]);
    const q = accBase({ editingTemplateId: 2, editingTemplateName: 'X' }); rerender(h(TemplatesAccordion, q));
    const input = screen.getByDisplayValue('X'); fireEvent.change(input, { target: { value: 'Y' } }); expect(q.setEditingTemplateName).toHaveBeenCalledWith('Y');
    fireEvent.click(input.parentElement.querySelector('button')); expect(q.onSaveName).toHaveBeenCalledWith(expect.anything(), q.activeRoutines[1]);
  });

  it('estados vacíos: sin activas ofrece Importar y Crear; sin archivadas, el aviso; "Nueva" crea', () => {
    const p = accBase({ activeRoutines: [], archivedRoutines: [] }); const { rerender } = render(h(TemplatesAccordion, p));
    expect(screen.getByText('Sin plantillas guardadas.')).toBeTruthy();
    fireEvent.click(screen.getByText(/Importar rutina del Coach/)); expect(p.onOpenImport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(/Crear manual/)); fireEvent.click(screen.getByText('Nueva')); expect(p.onCreateRoutine).toHaveBeenCalledTimes(2);
    rerender(h(TemplatesAccordion, { ...p, showArchivedTemplates: true }));
    expect(screen.getByText('Sin plantillas archivadas.')).toBeTruthy(); expect(screen.queryByText('Sin plantillas guardadas.')).toBeNull();
  });
});

describe('RoutinesTab', () => {
  const block = { id: 'b1', name: 'Bloque X', color: '#f00', fase: 'intensificacion_pura', sessionsTarget: 8, params: { repsRange: [3, 6], rpeRange: [7, 8] } };
  const sess = (n, over = {}) => ({ historyId: `h${n}`, name: n % 2 ? 'LEGS' : 'TORSO', completedAt: '2026-11-2' + n + 'T10:00:00Z', durationSec: 3600, blockIds: ['b1'], exercises: [{ sets: [{ weight: 100, reps: 5, completed: true }] }], ...over });

  it('sin bloque ni historial: ni tarjeta de bloque ni "Última sesión"; los botones llaman a sus callbacks', () => {
    const p = tabBase(); render(h(RoutinesTab, p));
    expect(screen.queryByText('Última sesión')).toBeNull(); expect(screen.queryByText(/Sesión \d/)).toBeNull();
    fireEvent.click(screen.getByText('Contexto para el Coach')); expect(p.onOpenCoachContext).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Importar rutina del Coach')); expect(p.onOpenImport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Entrenamiento Libre')); expect(p.onStartFreestyle).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(/Respaldo completo/)); expect(p.onDownload).toHaveBeenCalledTimes(1);
  });

  it('con bloque: línea de sesiones/fase/params, tocarla abre el reporte; "Sesiones por tipo" y "Última sesión" derivan del historial', () => {
    const otro = sess(2, { name: 'DL', blockIds: ['otro'] }); const sinBloque = sess(1, { name: 'ACC', blockIds: undefined });
    const p = tabBase({ activeBlocks: [block], history: [sess(4), sess(3), otro, sinBloque] }); render(h(RoutinesTab, p));
    expect(screen.getByText('Sesión 2/8 · intensificacion pura · 3-6 reps @ RPE 7-8')).toBeTruthy();
    fireEvent.click(screen.getByText('Bloque X')); expect(p.onOpenBlockReport).toHaveBeenCalledWith(block);
    expect(screen.getByText('Última sesión')).toBeTruthy(); expect(screen.getByText('TORSO')).toBeTruthy();
    expect(screen.getByText(/1 serie|series/)).toBeTruthy();
    expect(screen.getByText('Sesiones por tipo')).toBeTruthy();
  });

  it('el acordeón recibe las props: abre/cierra y las acciones llegan a App', () => {
    const p = tabBase({ templatesExpanded: false }); render(h(RoutinesTab, p));
    fireEvent.click(screen.getByText('Mis plantillas (2)')); expect(p.setTemplatesExpanded).toHaveBeenCalledTimes(1);
    cleanup(); const q = tabBase({ templatesExpanded: true }); render(h(RoutinesTab, q));
    fireEvent.click(within(screen.getByText('PLANTILLA 1').closest('div.relative')).getByTitle('Iniciar plantilla'));
    expect(q.onStartRoutine).toHaveBeenCalledWith(q.activeRoutines[0]);
  });
});
