// @vitest-environment jsdom
// E5: la pestaña Historial (HistoryTab) se prueba suelta, sin montar App. Modo, filtros y sesiones abiertas viven en App.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import HistoryTab from '../src/components/history/HistoryTab.jsx';

afterEach(cleanup);
const st = (w, r, type = 'normal') => ({ id: `s${w}${r}`, type, weight: w, reps: r, rpe: '8', completed: true });
const hist = [
  { historyId: 'h1', name: 'LEGS', completedAt: '2026-11-27T10:00:00Z', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'barbell', tag: 'main_lift', sets: [st(140, 5, 'top')] }] },
  { historyId: 'h2', name: 'TORSO', completedAt: '2026-11-24T10:00:00Z', exercises: [{ id: 'e2', name: 'Press Banca', equipment: 'barbell', tag: 'main_lift', sets: [st(100, 5, 'top')] }] },
];
const base = (over = {}) => ({
  history: hist, blocksById: new Map(), barUnit: 'kg',
  historyMode: 'log', setHistoryMode: vi.fn(),
  historySearch: '', setHistorySearch: vi.fn(),
  historyExFilter: '', setHistoryExFilter: vi.fn(),
  historyPeriod: 'all', setHistoryPeriod: vi.fn(),
  historySort: 'newest', setHistorySort: vi.fn(),
  onDownload: vi.fn(), onOpenSettings: vi.fn(), onStartTraining: vi.fn(), onOpenSession: vi.fn(), onEditSession: vi.fn(), onOpenTrend: vi.fn(),
  ...over,
});
const mount = (p) => render(h(HistoryTab, p));
const cards = () => [...document.querySelectorAll('.cursor-pointer')].filter((e) => /LEGS|TORSO/.test(e.textContent));

describe('HistoryTab · Sesiones', () => {
  it('lista las sesiones con su conteo y el botón de backup llama a onDownload', () => {
    const p = base(); mount(p);
    expect(screen.getByText('2 sesiones')).toBeTruthy();
    expect(screen.getByText('Mostrando 2 de 2 sesiones')).toBeTruthy();
    fireEvent.click(screen.getByTitle('Descargar respaldo (JSON)'));
    expect(p.onDownload).toHaveBeenCalledTimes(1);
  });

  it('el filtro de búsqueda recorta la lista y cada control llama a su setter con el valor', () => {
    const p = base({ historySearch: 'torso' }); mount(p);
    expect(screen.getByText('Mostrando 1 de 2 sesiones')).toBeTruthy();
    expect(cards().length).toBe(1);
    fireEvent.change(screen.getByPlaceholderText('Buscar sesión...'), { target: { value: 'x' } });
    expect(p.setHistorySearch).toHaveBeenCalledWith('x');
    const [ex, per, sort] = document.querySelectorAll('select');
    fireEvent.change(ex, { target: { value: 'Sentadilla' } }); expect(p.setHistoryExFilter).toHaveBeenCalledWith('Sentadilla');
    fireEvent.change(per, { target: { value: 'month' } }); expect(p.setHistoryPeriod).toHaveBeenCalledWith('month');
    fireEvent.change(sort, { target: { value: 'volume' } }); expect(p.setHistorySort).toHaveBeenCalledWith('volume');
  });

  it('el selector de ejercicios lista los nombres del historial, ordenados', () => {
    mount(base());
    expect([...document.querySelectorAll('select')[0].options].map((o) => o.value)).toEqual(['', 'Press Banca', 'Sentadilla']);
  });

  it('"Limpiar filtros" solo aparece con algún filtro y restablece los cuatro', () => {
    const { rerender } = mount(base());
    expect(screen.queryByText('Limpiar filtros')).toBeNull();
    const p = base({ historySort: 'volume' });
    rerender(h(HistoryTab, p));
    fireEvent.click(screen.getByText('Limpiar filtros'));
    expect(p.setHistorySearch).toHaveBeenCalledWith(''); expect(p.setHistoryExFilter).toHaveBeenCalledWith('');
    expect(p.setHistoryPeriod).toHaveBeenCalledWith('all'); expect(p.setHistorySort).toHaveBeenCalledWith('newest');
  });

  it('sin resultados y sin sesiones muestran cada uno su aviso; el vacío ofrece Importar Strong y Empezar a entrenar', () => {
    const { rerender } = mount(base({ historySearch: 'zzz' }));
    expect(screen.getByText('Sin resultados para los filtros aplicados.')).toBeTruthy();
    const p = base({ history: [] });
    rerender(h(HistoryTab, p));
    expect(screen.getByText('Sin sesiones registradas.')).toBeTruthy();
    fireEvent.click(screen.getByText('Importar Strong')); expect(p.onOpenSettings).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Empezar a entrenar')); expect(p.onStartTraining).toHaveBeenCalledTimes(1);
  });

  it('tocar una tarjeta abre el detalle; el menú: Ver detalle, Editar y Borrar (que también abre el detalle)', () => {
    const p = base(); mount(p);
    const card = () => cards()[0];
    fireEvent.click(card()); expect(p.onOpenSession).toHaveBeenLastCalledWith(hist[0]);
    fireEvent.click(card().querySelector('button')); fireEvent.click(within(card()).getByText('Editar'));
    expect(p.onEditSession).toHaveBeenCalledWith(hist[0]);
    fireEvent.click(card().querySelector('button')); fireEvent.click(within(card()).getByText('Borrar'));
    expect(p.onOpenSession).toHaveBeenLastCalledWith(hist[0]);
    expect(p.onOpenSession).toHaveBeenCalledTimes(2);
  });
});

describe('HistoryTab · modo y Tendencias', () => {
  it('Tendencias ignora los filtros de Sesiones (usa todo el historial)', () => {
    mount(base({ historyMode: 'stats', historySearch: 'torso' }));
    expect(screen.getByText(/Sentadilla/)).toBeTruthy();
    expect(screen.getByText(/Press Banca/)).toBeTruthy();
  });

  it('la tarjeta muestra la fase del bloque cuando la sesión nombra exactamente uno', () => {
    const withBlock = hist.map((s, i) => (i === 0 ? { ...s, blockIds: ['b1'] } : s));
    mount(base({ history: withBlock, blocksById: new Map([['b1', { id: 'b1', fase: 'intensificacion_pura' }]]) }));
    expect(screen.getByText(/· intensificacion pura/)).toBeTruthy();
  });

  it('el interruptor de modo llama a setHistoryMode y resalta el activo', () => {
    const p = base(); mount(p);
    fireEvent.click(screen.getByRole('button', { name: 'Tendencias' })); expect(p.setHistoryMode).toHaveBeenCalledWith('stats');
    fireEvent.click(screen.getByRole('button', { name: 'Sesiones' })); expect(p.setHistoryMode).toHaveBeenCalledWith('log');
    expect(screen.getByRole('button', { name: 'Sesiones' }).className).toContain('bg-sky-600');
    expect(screen.getByRole('button', { name: 'Tendencias' }).className).not.toContain('bg-purple-600');
  });

  it('Tendencias: sin sesiones avisa; con sesiones lista ejercicio y tocarlo avisa nombre y equipo', () => {
    const { rerender } = mount(base({ historyMode: 'stats', history: [] }));
    expect(screen.getByText(/Faltan sesiones para ver tendencias/)).toBeTruthy();
    const p = base({ historyMode: 'stats' });
    rerender(h(HistoryTab, p));
    expect(screen.queryByPlaceholderText('Buscar sesión...')).toBeNull();
    fireEvent.click(screen.getByText(/Sentadilla/));
    expect(p.onOpenTrend).toHaveBeenCalledWith('Sentadilla', null); // un solo implemento: sin variante
  });

  it('un nombre con dos implementos sale como dos entradas y cada una avisa su equipo', () => {
    const two = [...hist, { historyId: 'h3', name: 'LEGS', completedAt: '2026-11-20T10:00:00Z', exercises: [{ id: 'e1', name: 'Sentadilla', equipment: 'smith', tag: 'main_lift', sets: [st(120, 5, 'top')] }] }];
    const p = base({ historyMode: 'stats', history: two }); mount(p);
    fireEvent.click(screen.getByText(/Sentadilla · multipower/i));
    expect(p.onOpenTrend).toHaveBeenLastCalledWith('Sentadilla', 'smith');
    fireEvent.click(screen.getByText(/Sentadilla · barra/i));
    expect(p.onOpenTrend).toHaveBeenLastCalledWith('Sentadilla', 'barbell');
  });
});
