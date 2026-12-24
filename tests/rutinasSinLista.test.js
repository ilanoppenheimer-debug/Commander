// @vitest-environment jsdom
// Zona 5, F3: sin rutina lista, la vista de Rutinas es la de antes (golden capturado con la versión de main).
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createElement as h } from 'react';
import { createHash } from 'crypto';
import { render, cleanup } from '@testing-library/react';
import RoutinesNew from '../src/components/routines/RoutinesNew.jsx';
import golden from './golden/rutinasSinLista.golden.js';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const AHORA = new Date('2026-01-15T12:00:00');
const bloque = { id: 'b', coachId: '6A', name: 'Bloque 6A — Resiliencia', color: '#2563c9', status: 'active' };
const sesion = { historyId: 'h', name: 'LEGS', completedAt: '2026-01-13T12:00:00', durationSec: 3600, blockIds: ['b'], exercises: [] };
const base = { activeBlocks: [bloque], history: [sesion], activeRoutines: [{ id: 'r', name: 'LEGS', exercises: [] }], archivedRoutines: [], templatesExpanded: false, showArchivedTemplates: false, copiedAt: null, copying: false, rowKey: (r) => r.id, editingTemplateId: null };
const ESTADOS = { normal: base, copiando: { ...base, copying: true }, copiado: { ...base, copiedAt: AHORA.getTime() - 120000 }, pegando: { ...base, pasting: true }, vacio: { ...base, history: [], activeBlocks: [], activeRoutines: [] } };
const huella = (props) => {
  vi.useFakeTimers(); vi.setSystemTime(AHORA);
  const { container } = render(h(RoutinesNew, props));
  const sha = createHash('sha256').update(container.innerHTML).digest('hex');
  cleanup(); vi.useRealTimers();
  return sha;
};
const todas = () => Object.fromEntries(Object.entries(ESTADOS).map(([k, p]) => [k, huella(p)]));

describe('Rutinas sin rutina lista', () => {
  it('HTML idéntico al de antes', () => { expect(todas()).toEqual(golden); });
});
