// @vitest-environment jsdom
// Plurales en pantalla: «1 serie», «2 series», «1 aviso»… (sin «(s)» ni «1 series»).
import 'fake-indexeddb/auto';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement as h } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { UpdateRoutineModal } from '../src/components/routineUpdate/UpdateRoutineModal.jsx';
import DataReviewPanel from '../src/components/dataReview/DataReviewPanel.jsx';
import { ConfirmProvider } from '../src/components/ui/ConfirmDialog.jsx';

afterEach(cleanup);

describe('UpdateRoutineModal: series nuevas', () => {
  const sess = (n) => ({ exercises: [{ id: 'x', name: 'Curl', sets: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, type: 'normal', weight: '20', reps: '10', rpe: '7', completed: true })) }] });
  const modal = (n) => render(h(UpdateRoutineModal, { open: true, onClose: vi.fn(), routine: { id: 'r', exercises: [] }, session: sess(n) }));
  it('1 serie nueva', () => { modal(1); expect(screen.getByText('1 serie nueva')).toBeTruthy(); });
  it('3 series nuevas', () => { modal(3); expect(screen.getByText('3 series nuevas')).toBeTruthy(); });
});

describe('Revisar datos: resumen', () => {
  const finding = (id, severity) => ({ id: `d:${id}`, detector: 'd', severity, what: `algo ${id}`, why: null, evidence: null, lines: null, where: { kind: 'session', label: 'L', refs: [{ id: `r${id}`, label: 'x' }] } });
  const det = (...fs) => [{ id: 'd', title: 'Prueba', hint: null, run: () => fs }];
  const run = async (detectors) => {
    render(h(ConfirmProvider, null, h(DataReviewPanel, { showNotify: vi.fn(), detectors })));
    fireEvent.click(screen.getByRole('button', { name: /Revisar ahora/ }));
    return screen.findByTestId('review-summary');
  };
  it('1 aviso / 2 avisos', async () => {
    expect((await run(det(finding(1, 'aviso')))).textContent).toContain('1 aviso');
    expect((await run(det(finding(1, 'aviso')))).textContent).not.toContain('1 avisos');
    cleanup();
    expect((await run(det(finding(1, 'aviso'), finding(2, 'aviso')))).textContent).toContain('2 avisos');
  });
});
