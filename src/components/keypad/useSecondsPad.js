import { useState, useEffect } from 'react';

// Lo que hace el teclado de segundos, en los dos diseños: borrador, unidad, topes, vibración y lo que se guarda.
export const MAX_MINUTES = 59; // ~59:59 total — sane ceiling against a runaway digit mash, same idea as CustomNumPad's per-field MAX
export const MAX_SECONDS = 3599;

const UNIT_PREF_KEY = 'ironcmdr_seconds_pad_unit';
const getRememberedUnit = () => {
  try { return localStorage.getItem(UNIT_PREF_KEY) === 'min' ? 'min' : 's'; } catch { return 's'; }
};
const rememberUnit = (unit) => {
  try { localStorage.setItem(UNIT_PREF_KEY, unit); } catch {}
};

export const useSecondsPad = ({ open, onClose, initialValue, onSave }) => {
  const [draft, setDraft] = useState('');
  const [unit,  setUnit]  = useState('s');

  useEffect(() => {
    if (!open) return;
    const hasInitial = initialValue != null && initialValue !== '';
    setUnit(hasInitial ? 's' : getRememberedUnit());
    setDraft(hasInitial ? String(initialValue) : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const maxForUnit = unit === 'min' ? MAX_MINUTES : MAX_SECONDS;

  const handleDigit = (d) => {
    const next = draft + d;
    const num = parseInt(next, 10);
    if (!isNaN(num) && num > maxForUnit) return;
    setDraft(next);
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const handleBackspace = () => {
    setDraft(draft.slice(0, -1));
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const handleClearField = () => setDraft('');

  const handleSwitchUnit = (next) => {
    if (next === unit) return;
    setUnit(next);
    setDraft('');
  };

  const handleSave = () => {
    const n = parseInt(draft, 10);
    if (!isNaN(n) && n > 0) {
      const totalSeconds = unit === 'min' ? n * 60 : n;
      onSave(String(totalSeconds));
      rememberUnit(unit);
    }
    onClose();
  };

  return { draft, unit, handleDigit, handleBackspace, handleClearField, handleSwitchUnit, handleSave };
};
