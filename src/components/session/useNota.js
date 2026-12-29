import { useState, useEffect } from 'react';
import { useConfirm } from '../ui/ConfirmDialog';

// Lo que hace la nota, en los dos diseños: textos rápidos, tope, guardar recortado y preguntar antes de perder un cambio.
export const NOTA_MAX = 500;
export const QUICK_TEMPLATES = [
  { label: 'Molestia',        text: 'Molestia leve, monitorear' },
  { label: 'Cambio variante', text: 'Cambié variante por equipo no disponible' },
  { label: 'Máquina ocupada', text: 'Máquina ocupada, usé alternativa' },
  { label: 'PR personal',     text: 'PR personal en este set' },
  { label: 'Set fácil',       text: 'Se sintió muy fácil, RPE menor al anotado' },
  { label: 'Casi falla',      text: 'Casi falla en la última rep' },
];

export const useNota = ({ open, initialText, onClose, onSave }) => {
  const [text, setText] = useState(initialText || '');
  const confirm = useConfirm();

  useEffect(() => {
    if (open) setText(initialText || '');
  }, [open, initialText]);

  return {
    text,
    escribir: (value) => setText(value.slice(0, NOTA_MAX)),
    agregar: (frase) => setText(prev => prev ? `${prev}\n${frase}` : frase),
    guardar: () => { onSave(text.trim()); onClose(); },
    // Cierra; si la nota cambió, pregunta antes de perderla.
    cerrarPreguntando: async () => {
      if (text.trim() !== (initialText || '').trim() && !(await confirm({ title: '¿Descartar los cambios?', message: 'La nota queda como estaba.', confirmLabel: 'Descartar', danger: true }))) return;
      onClose();
    },
  };
};
