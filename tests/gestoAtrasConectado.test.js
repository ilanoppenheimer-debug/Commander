// Toda hoja o modal nuevo tiene que contestar el gesto «atrás» (docs/design/gesto-atras/PLAN.md). Esta prueba lee el código:
// si aparece una ventana que no está en el inventario, falla hasta que se conecte con `useAtras` (o `atras=` en <Modal>).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(__dirname, '../src');
const archivos = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? archivos(p) : /\.jsx?$/.test(n) ? [p] : [];
});
const fuentes = archivos(SRC).map((p) => [relative(SRC, p).replaceAll('\\', '/'), readFileSync(p, 'utf8')]);

// Lo que dibuja algo encima de la pantalla.
const VENTANA = /<SheetFrame\b|<Sheet\b|<Modal\b|createPortal\(|role="(?:dialog|alertdialog|menu)"|(?:\bfixed\b[^"'`\n]*\b(?:inset-0|inset-x-0|bottom-0)\b)/g;
const ventanas = (texto) => (texto.match(VENTANA) || []).length;

// Archivo → cuántas marcas de ventana tiene y quién contesta «atrás». Si cambia la cuenta, conecta lo nuevo y actualiza.
const CONECTADO = 'useAtras'; // el propio archivo se registra
const MODAL = 'Modal'; // solo usa <Modal atras=…>
const HOJA = 'Sheet'; // solo usa <Sheet>, que se registra sola
const VIEJO = 'solo diseño viejo'; // «atrás» no existe ahí
const INVENTARIO = {
  'App.jsx': [1, MODAL],
  'components/DataBackupTab.jsx': [1, MODAL],
  'components/ajustes/AjustesNew.jsx': [1, HOJA],
  'components/ajustes/RestaurarPantalla.jsx': [1, MODAL],
  'components/data/VisorRegistros.jsx': [1, MODAL],
  'components/blocks/BloqueForm.jsx': [1, 'createPortal de una Pantalla, que se registra'],
  'components/blocks/BloqueHoja.jsx': [1, CONECTADO],
  'components/blocks/BlockCreateModal.jsx': [2, CONECTADO],
  'components/blocks/BlockEditModal.jsx': [2, CONECTADO],
  'components/blocks/BlockReportModal.jsx': [3, CONECTADO],
  'components/blocks/TagPicker.jsx': [3, CONECTADO],
  'components/calculadora/HojaDiscos.jsx': [1, HOJA],
  'components/coach/CoachImport.jsx': [1, CONECTADO],
  'components/history/CalculadoraSobre.jsx': [1, 'va dentro de Pantalla, que se registra'],
  'components/history/EditTimeKeypad.jsx': [4, CONECTADO],
  'components/history/HistoryNew.jsx': [1, CONECTADO],
  'components/history/Hoja.jsx': [1, CONECTADO],
  'components/history/Pantalla.jsx': [3, CONECTADO],
  'components/history/ProgresoNew.jsx': [1, CONECTADO],
  'components/history/ReportSheet.jsx': [1, CONECTADO],
  'components/history/SessionDetailModal.jsx': [3, MODAL],
  'components/history/SessionDetailNew.jsx': [2, CONECTADO],
  'components/history/SessionEditor.jsx': [1, MODAL],
  'components/history/SessionEditorNew.jsx': [2, CONECTADO],
  'components/history/SessionExportModal.jsx': [3, 'con diseño nuevo es ReportSheet; lo demás, solo diseño viejo'],
  'components/import/CoachContextModal.jsx': [1, MODAL],
  'components/import/RoutineImportWizard.jsx': [1, MODAL],
  'components/import/StrongImportWizard.jsx': [1, MODAL],
  'components/keypad/CustomNumPad.jsx': [3, VIEJO],
  'components/keypad/IncrementSelector.jsx': [1, VIEJO],
  'components/keypad/SecondsNumPad.jsx': [3, CONECTADO],
  'components/layout/BottomNav.jsx': [2, 'barra de pestañas: no es una ventana'],
  'components/modals/CreateExerciseModal.jsx': [2, MODAL],
  'components/modals/DurationAlarmModal.jsx': [1, MODAL],
  'components/modals/ExerciseHistoryModal.jsx': [1, MODAL],
  'components/modals/ExerciseSelectorModal.jsx': [1, MODAL],
  'components/modals/PreSessionModal.jsx': [1, MODAL],
  'components/modals/TrendModal.jsx': [1, MODAL],
  'components/routineUpdate/UpdateRoutineModal.jsx': [2, CONECTADO],
  'components/portada/HojaLevantamiento.jsx': [1, HOJA],
  'components/portada/HojaMarcas.jsx': [1, HOJA],
  'components/routines/MenuIniciar.jsx': [3, CONECTADO],
  'components/routines/RoutinesNew.jsx': [2, CONECTADO],
  'components/routines/TemplatesAccordion.jsx': [1, VIEJO],
  'components/selector/FormularioEjercicio.jsx': [3, CONECTADO],
  'components/selector/HojaFamilia.jsx': [1, CONECTADO],
  'components/selector/SelectorEjercicios.jsx': [4, CONECTADO],
  'components/session-new/CloseSheet.jsx': [3, CONECTADO],
  'components/session-new/CustomNumPadNew.jsx': [6, CONECTADO],
  'components/session-new/EjercicioSheet.jsx': [1, HOJA],
  'components/session-new/AvisoAgregado.jsx': [1, 'createPortal de un aviso que no bloquea y se va solo: no es una ventana'],
  'components/session-new/EjerciciosScreen.jsx': [1, 'createPortal de una Pantalla, que se registra'],
  'components/session-new/MemberSetsSheet.jsx': [1, HOJA],
  'components/session-new/ExerciseMenuSheet.jsx': [1, HOJA],
  'components/session-new/ExerciseSettingsSheet.jsx': [1, HOJA],
  'components/session-new/RestOverlayNew.jsx': [3, CONECTADO],
  'components/session-new/Sheet.jsx': [3, CONECTADO],
  'components/session-new/SecondsSheet.jsx': [1, HOJA],
  'components/session-new/NoteSheet.jsx': [1, HOJA],
  'components/routineUpdate/UpdateRoutineSheet.jsx': [1, HOJA],
  'components/session-new/SheetFrame.jsx': [3, 'el armazón: se registra quien lo usa'],
  'components/session/FinishMissionModal.jsx': [1, MODAL],
  'components/session/NoteModal.jsx': [2, CONECTADO],
  'components/session/TimedHoldOverlay.jsx': [3, VIEJO],
  'components/settings/SettingsModal.jsx': [1, MODAL],
  'components/ui/ConfirmDialog.jsx': [4, MODAL],
  'components/ui/Modal.jsx': [2, CONECTADO],
  'features/AdvancedTimer.jsx': [3, 'la burbuja es del diseño viejo; con el nuevo es RestOverlayNew'],
};

/** Cada `<Modal …>` del texto, hasta el `>` que cierra la etiqueta (las flechas van entre llaves). */
const etiquetasModal = (texto) => [...texto.matchAll(/<Modal\b/g)].map(({ index }) => {
  let llaves = 0;
  for (let i = index; i < texto.length; i++) {
    if (texto[i] === '{') llaves++;
    else if (texto[i] === '}') llaves--;
    else if (texto[i] === '>' && llaves === 0) return texto.slice(index, i + 1);
  }
  return texto.slice(index);
});

describe('gesto «atrás»: nada sin conectar', () => {
  it('cada <Modal> dice qué hace «atrás»', () => {
    const sin = fuentes.flatMap(([f, t]) => etiquetasModal(t).filter((e) => !/\satras=\{/.test(e)).map((e) => `${f}: ${e}`));
    expect(sin).toEqual([]);
  });

  it('cada ventana está en el inventario, con la cuenta al día', () => {
    const hay = Object.fromEntries(fuentes.map(([f, t]) => [f, ventanas(t)]).filter(([, n]) => n > 0));
    expect(hay).toEqual(Object.fromEntries(Object.entries(INVENTARIO).map(([f, [n]]) => [f, n])));
  });

  it('cada quien dice contestar, contesta', () => {
    for (const [f, [, como]] of Object.entries(INVENTARIO)) {
      const texto = fuentes.find(([x]) => x === f)?.[1] || '';
      if (como === CONECTADO) expect(texto, f).toMatch(/\buseAtras\(/);
      if (como === HOJA) expect(texto, f).toMatch(/<Sheet\b/);
      if (como === MODAL) expect(etiquetasModal(texto).length, f).toBeGreaterThan(0);
    }
  });

  it('no queda nada «pendiente»', () => {
    expect(fuentes.filter(([, t]) => /useAtrasPendiente/.test(t)).map(([f]) => f)).toEqual([]);
  });
});
