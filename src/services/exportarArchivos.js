import { getCustomExercises, getAllHistory } from '../db/repository';
import { exportLogsAsText } from './logger';
import { buildExerciseExport } from '../utils/exerciseExport';
import { buildFilename } from '../utils/downloadNaming';

const bajar = (text, prefijo) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = buildFilename(prefijo, '', 'txt');
  a.click();
  URL.revokeObjectURL(url);
};

export const exportarRegistros = async () => bajar(await exportLogsAsText(), 'logs');

// Lista de ejercicios (familias → variantes → implementos).
export const exportarEjercicios = async () => {
  const [custom, history] = await Promise.all([getCustomExercises(), getAllHistory()]);
  bajar(buildExerciseExport({ customExercises: custom, history }).text, 'ejercicios');
};
