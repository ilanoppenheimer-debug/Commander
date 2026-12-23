import { useRef, useState } from 'react';
import { generateCoachContext } from '../utils/routineImport/contextGenerator';
import { copyText, readCopiedAt, writeCopiedAt } from '../components/routines/copyCycle';

// El estado del ciclo vive en App: cambiar de pestaña no lo pierde. El texto copiado solo dura mientras la app siga abierta.
// `onCopyFailed(text)`: se generó pero no se pudo copiar. `onError()`: no se pudo generar.
export function useContextCopy({ onCopyFailed, onError }) {
  const [copiedAt, setCopiedAt] = useState(readCopiedAt);
  const [copiedText, setCopiedText] = useState(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  const markCopied = (text) => {
    const now = Date.now();
    writeCopiedAt(now);
    setCopiedAt(now);
    setCopiedText(text);
  };

  const copy = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const text = await generateCoachContext();
      if (await copyText(text)) markCopied(text); else onCopyFailed(text);
    } catch {
      onError();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return { copiedAt, copiedText, busy, copy, markCopied };
}
