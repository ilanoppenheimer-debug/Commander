// @vitest-environment jsdom
// E3: las piezas de Ajustes (SettingsModal y sus pestañas) se prueban sueltas, sin montar App.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import AppearanceTab from '../src/components/settings/AppearanceTab.jsx';
import EquipmentTab from '../src/components/settings/EquipmentTab.jsx';
import KeypadTab from '../src/components/settings/KeypadTab.jsx';
import SettingsModal from '../src/components/settings/SettingsModal.jsx';
import { ACCENT_PRESETS } from '../src/constants/gymConstants';
import { REST_BG_MODES } from '../src/features/restBackground';
import { DEFAULT_INCREMENTS_BY_EQUIPMENT } from '../src/components/keypad/keypadConfig';
import { useDesignStore } from '../src/stores/designStore.js';

beforeEach(() => { useDesignStore.setState({ newDesign: false }); }); // diseño anterior, encendido a propósito

const dataBackupProps = vi.hoisted(() => ({ last: null }));
vi.mock('../src/components/DataBackupTab', () => ({ default: (props) => { dataBackupProps.last = props; return null; } }));

afterEach(cleanup);
const apply = (fn, prev) => fn(prev); // los setters de App reciben un updater (prev => next)

describe('AppearanceTab', () => {
  const base = () => ({ accent: ACCENT_PRESETS[0].id, setAccent: vi.fn(), showPreSessionPreview: true, setShowPreSessionPreview: vi.fn(), restBgMode: REST_BG_MODES[0].id, setRestBgMode: vi.fn() });

  it('cada color llama a setAccent con su id y el actual queda resaltado', () => {
    const p = base();
    render(h(AppearanceTab, p));
    for (const a of ACCENT_PRESETS) fireEvent.click(screen.getByTitle(a.label));
    expect(p.setAccent.mock.calls.map((c) => c[0])).toEqual(ACCENT_PRESETS.map((a) => a.id));
    expect(screen.getByTitle(ACCENT_PRESETS[0].label).className).toContain('border-white');
    expect(screen.getByTitle(ACCENT_PRESETS[1].label).className).not.toContain('border-white');
  });

  it('el interruptor del editor previo pasa un updater que invierte el valor', () => {
    const p = base();
    const { container } = render(h(AppearanceTab, p));
    fireEvent.click(container.querySelector('button.inline-flex'));
    const fn = p.setShowPreSessionPreview.mock.calls[0][0];
    expect(apply(fn, true)).toBe(false);
    expect(apply(fn, false)).toBe(true);
  });

  it('el modo de descanso: un radio por modo, aria-checked del activo y clic llama a setRestBgMode', () => {
    const p = base();
    render(h(AppearanceTab, p));
    const radios = screen.getAllByRole('radio');
    expect(radios.length).toBe(REST_BG_MODES.length);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(REST_BG_MODES.map((m) => String(m.id === p.restBgMode)));
    fireEvent.click(radios[radios.length - 1]);
    expect(p.setRestBgMode).toHaveBeenCalledWith(REST_BG_MODES[REST_BG_MODES.length - 1].id);
  });
});

describe('EquipmentTab', () => {
  const base = (over = {}) => ({ inventory: { kg: { 20: 2, 10: 1 }, lb: { 45: 4 } }, setInventory: vi.fn(), barWeight: 20, setBarWeight: vi.fn(), barUnit: 'kg', setBarUnit: vi.fn(), plateInventoryExpanded: false, setPlateInventoryExpanded: vi.fn(), ...over });

  it('colapsado: muestra el total de discos de kg + lb y no lista los discos', () => {
    render(h(EquipmentTab, base()));
    expect(screen.getByText('7 discos configurados')).toBeTruthy();
    expect(screen.queryByText('Kilos')).toBeNull();
  });

  it('el encabezado del inventario llama a setPlateInventoryExpanded con un updater que invierte', () => {
    const p = base();
    render(h(EquipmentTab, p));
    fireEvent.click(screen.getByText('Inventario de discos'));
    const fn = p.setPlateInventoryExpanded.mock.calls[0][0];
    expect(apply(fn, false)).toBe(true);
    expect(apply(fn, true)).toBe(false);
  });

  it('expandido: kilos y libras ordenados de mayor a menor con su cuenta', () => {
    render(h(EquipmentTab, base({ plateInventoryExpanded: true })));
    expect(screen.getByText('Kilos')).toBeTruthy();
    expect(screen.getByText('Libras')).toBeTruthy();
    const nums = (u) => screen.getAllByText(new RegExp(`^[\\d.]+ ${u}$`)).map((e) => parseFloat(e.textContent));
    for (const u of ['kg', 'lb']) { const n = nums(u); expect(n).toEqual([...n].sort((a, b) => b - a)); }
    const row = screen.getByText('20 kg').closest('div.flex.items-center.justify-between');
    expect(within(row).getByText('2')).toBeTruthy();
  });

  it('+2 / -2 mandan un updater: suma, no baja de 0 y no toca las otras unidades ni discos', () => {
    const p = base({ plateInventoryExpanded: true });
    render(h(EquipmentTab, p));
    const row = screen.getByText('20 kg').closest('div.flex.items-center.justify-between');
    fireEvent.click(within(row).getByText('+2'));
    fireEvent.click(within(row).getByText('-2'));
    const [plus, minus] = p.setInventory.mock.calls.map((c) => c[0]);
    const prev = { kg: { 20: 2, 10: 1 }, lb: { 45: 4 } };
    expect(apply(plus, prev)).toEqual({ kg: { 20: 4, 10: 1 }, lb: { 45: 4 } });
    expect(apply(minus, prev)).toEqual({ kg: { 20: 0, 10: 1 }, lb: { 45: 4 } });
    expect(apply(minus, { kg: { 20: 1 }, lb: {} }).kg[20]).toBe(0); // piso en 0
    expect(apply(plus, {}).kg[20]).toBe(2); // unidad sin inventario previo
    expect(prev.kg[20]).toBe(2); // sin mutar
  });

  it('barra: el campo manda el texto tal cual y las unidades llaman a setBarUnit', () => {
    const p = base();
    const { container } = render(h(EquipmentTab, p));
    fireEvent.change(container.querySelector('input[type=number]'), { target: { value: '15' } });
    expect(p.setBarWeight).toHaveBeenCalledWith('15');
    fireEvent.click(screen.getByRole('button', { name: 'LB' }));
    expect(p.setBarUnit).toHaveBeenCalledWith('lb');
    expect(screen.getByRole('button', { name: 'KG' }).className).toContain('bg-slate-700');
  });

  it('inventario ausente no rompe (0 discos)', () => {
    render(h(EquipmentTab, base({ inventory: undefined, plateInventoryExpanded: true })));
    expect(screen.getByText('0 discos configurados')).toBeTruthy();
  });
});

describe('KeypadTab', () => {
  const equip = Object.keys(DEFAULT_INCREMENTS_BY_EQUIPMENT)[0];
  const defaults = DEFAULT_INCREMENTS_BY_EQUIPMENT[equip].weight;

  it('un bloque por equipo y el selector muestra el valor por defecto', () => {
    render(h(KeypadTab, { globalIncrementOverrides: undefined, setGlobalIncrementOverrides: vi.fn() }));
    expect(screen.getAllByText('Resetear').length).toBe(Object.keys(DEFAULT_INCREMENTS_BY_EQUIPMENT).length);
    const selects = document.querySelectorAll('select');
    expect(parseFloat(selects[0].value)).toBe(defaults.small);
    expect(parseFloat(selects[1].value)).toBe(defaults.large);
  });

  it('cambiar un selector escribe solo ese equipo y ese tamaño (número, no texto)', () => {
    const set = vi.fn();
    render(h(KeypadTab, { globalIncrementOverrides: undefined, setGlobalIncrementOverrides: set }));
    const sel = document.querySelectorAll('select')[0];
    const last = defaults.options[defaults.options.length - 1];
    fireEvent.change(sel, { target: { value: String(last) } });
    const out = apply(set.mock.calls[0][0], { weight: { otro: { small: 1, large: 2 } }, keep: 1 });
    expect(out.weight[equip]).toMatchObject({ small: last, large: defaults.large }); // (cur arrastra también `options`, igual que antes del refactor)
    expect(out.weight.otro).toEqual({ small: 1, large: 2 });
    expect(out.keep).toBe(1);
    expect(typeof out.weight[equip].small).toBe('number');
  });

  it('con un override guardado el selector lo muestra y Resetear lo borra', () => {
    const set = vi.fn();
    const o = { weight: { [equip]: { small: defaults.options[0], large: defaults.options[1] }, otro: { small: 9, large: 9 } } };
    render(h(KeypadTab, { globalIncrementOverrides: o, setGlobalIncrementOverrides: set }));
    expect(parseFloat(document.querySelectorAll('select')[0].value)).toBe(defaults.options[0]);
    fireEvent.click(screen.getAllByText('Resetear')[0]);
    const out = apply(set.mock.calls[0][0], o);
    expect(out.weight[equip]).toBeUndefined();
    expect(out.weight.otro).toEqual({ small: 9, large: 9 });
    expect(o.weight[equip]).toBeTruthy(); // sin mutar
  });
});

describe('SettingsModal', () => {
  const base = (over = {}) => ({
    inventory: { kg: { 20: 2 }, lb: {} }, setInventory: vi.fn(), barWeight: 20, setBarWeight: vi.fn(), barUnit: 'kg', setBarUnit: vi.fn(),
    accent: ACCENT_PRESETS[0].id, setAccent: vi.fn(), showNotify: vi.fn(), onClose: vi.fn(), onGoToHistory: vi.fn(),
    showPreSessionPreview: false, setShowPreSessionPreview: vi.fn(), restBgMode: REST_BG_MODES[0].id, setRestBgMode: vi.fn(),
    globalIncrementOverrides: {}, setGlobalIncrementOverrides: vi.fn(), ...over,
  });
  const tab = (n) => fireEvent.click(screen.getByRole('button', { name: n }));

  it('abre en Apariencia y las 4 pestañas muestran su contenido, una a la vez', () => {
    render(h(SettingsModal, base()));
    expect(screen.getByText('Color de acento')).toBeTruthy();
    tab('Equipo'); expect(screen.getByText('La barra')).toBeTruthy(); expect(screen.queryByText('Color de acento')).toBeNull();
    tab('Teclado'); expect(screen.getByText(/Teclado personalizado/)).toBeTruthy(); expect(screen.queryByText('La barra')).toBeNull();
    tab('Datos'); expect(dataBackupProps.last).toBeTruthy(); expect(screen.queryByText(/Teclado personalizado/)).toBeNull();
    tab('Apariencia'); expect(screen.getByText('Color de acento')).toBeTruthy();
  });

  it('la pestaña activa se marca con el acento', () => {
    render(h(SettingsModal, base()));
    expect(screen.getByRole('button', { name: 'Apariencia' }).className).toContain('border-accent-500');
    expect(screen.getByRole('button', { name: 'Equipo' }).className).toContain('border-transparent');
  });

  it('Cerrar (X) y Escape llaman a onClose', () => {
    const p = base();
    render(h(SettingsModal, p));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(p.onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(p.onClose).toHaveBeenCalledTimes(2);
  });

  it('el inventario expandido sobrevive al cambio de pestaña y se reinicia al reabrir', () => {
    const { unmount } = render(h(SettingsModal, base()));
    tab('Equipo'); fireEvent.click(screen.getByText('Inventario de discos'));
    expect(screen.getByText('Kilos')).toBeTruthy();
    tab('Teclado'); tab('Equipo');
    expect(screen.getByText('Kilos')).toBeTruthy();
    unmount();
    render(h(SettingsModal, base()));
    expect(screen.getByRole('button', { name: 'Apariencia' }).className).toContain('border-accent-500'); // vuelve a la pestaña inicial
    tab('Equipo');
    expect(screen.queryByText('Kilos')).toBeNull();
  });

  it('Datos recibe showNotify y onGoToHistory de App', () => {
    const p = base();
    render(h(SettingsModal, p));
    tab('Datos');
    expect(dataBackupProps.last.showNotify).toBe(p.showNotify);
    expect(dataBackupProps.last.onGoToHistory).toBe(p.onGoToHistory);
  });

  it('cada pestaña escribe con el setter de App que le corresponde', () => {
    const p = base();
    render(h(SettingsModal, p));
    fireEvent.click(screen.getByTitle(ACCENT_PRESETS[1].label)); expect(p.setAccent).toHaveBeenCalledWith(ACCENT_PRESETS[1].id);
    tab('Equipo'); fireEvent.click(screen.getByRole('button', { name: 'LB' })); expect(p.setBarUnit).toHaveBeenCalledWith('lb');
    tab('Teclado'); fireEvent.click(screen.getAllByText('Resetear')[0]); expect(p.setGlobalIncrementOverrides).toHaveBeenCalled();
  });
});
