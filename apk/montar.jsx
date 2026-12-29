import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@capacitor/app';
import { cerrarArriba } from '../src/utils/atras';
import Diagnostico from './Diagnostico';
import { atras } from './estadoAtras';
import { prepararA } from './descanso';

App.addListener('backButton', () => {
  atras.nativo += 1;
  atras.porNativo = true;
  const cerro = cerrarArriba();
  atras.porNativo = false;
  if (!cerro) { atras.minimizo += 1; App.minimizeApp(); }
});
prepararA().catch((e) => console.error('[diag] preparar A', e));

const nodo = document.createElement('div');
document.body.appendChild(nodo);
ReactDOM.createRoot(nodo).render(<Diagnostico />);
