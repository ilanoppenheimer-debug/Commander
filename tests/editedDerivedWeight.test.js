// Pesos derivados editados (editedDerivedWeightRef de la sesión activa): las claves llevan la POSICIÓN de la serie, así que borrar / deshacer obliga a correrlas.
import { describe, it, expect } from 'vitest';
import { editedKey, keysOfExercise, shiftAfterRemoval, shiftAfterInsertion } from '../src/utils/editedDerivedWeight.js';

const S = (...k) => new Set(k);
const sorted = (set) => [...set].sort();

describe('editedKey / keysOfExercise', () => {
  it('la clave es ejercicio:posición', () => { expect(editedKey('ex-1', 3)).toBe('ex-1:3'); });
  it('devuelve solo las claves de ese ejercicio (e1 no arrastra a e10)', () => {
    expect(keysOfExercise(S('e1:0', 'e1:2', 'e10:0', 'e2:1'), 'e1').sort()).toEqual(['e1:0', 'e1:2']);
    expect(keysOfExercise(S(), 'e1')).toEqual([]);
  });
});

describe('shiftAfterRemoval (borrar la serie idx)', () => {
  it('las anteriores se quedan, la borrada desaparece y las siguientes bajan una posición', () => {
    expect(sorted(shiftAfterRemoval(S('e:0', 'e:1', 'e:2', 'e:4'), 'e', 1))).toEqual(['e:0', 'e:1', 'e:3']);
  });
  it('si la borrada no tenía marca, solo corre las siguientes', () => {
    expect(sorted(shiftAfterRemoval(S('e:0', 'e:3'), 'e', 1))).toEqual(['e:0', 'e:2']);
  });
  it('borrar la última no mueve nada más', () => {
    expect(sorted(shiftAfterRemoval(S('e:0', 'e:2'), 'e', 2))).toEqual(['e:0']);
  });
  it('no toca las marcas de otros ejercicios', () => {
    expect(sorted(shiftAfterRemoval(S('e:2', 'otro:2', 'otro:0'), 'e', 0))).toEqual(['e:1', 'otro:0', 'otro:2']);
  });
  it('no muta el conjunto que recibe y devuelve uno nuevo', () => {
    const before = S('e:0', 'e:2'); const copy = [...before];
    const out = shiftAfterRemoval(before, 'e', 1);
    expect([...before]).toEqual(copy); expect(out).not.toBe(before);
  });
  it('sin marcas devuelve un conjunto vacío', () => { expect([...shiftAfterRemoval(S(), 'e', 0)]).toEqual([]); });
});

describe('shiftAfterInsertion (deshacer: la serie vuelve a idx)', () => {
  it('las marcas de idx en adelante suben una posición; la restaurada no hereda ninguna si no estaba editada', () => {
    expect(sorted(shiftAfterInsertion(S('e:0', 'e:1', 'e:3'), 'e', 1, false))).toEqual(['e:0', 'e:2', 'e:4']);
  });
  it('si la restaurada estaba editada, recupera su marca en idx', () => {
    expect(sorted(shiftAfterInsertion(S('e:0', 'e:2'), 'e', 1, true))).toEqual(['e:0', 'e:1', 'e:3']);
  });
  it('insertar al final solo agrega la marca de la restaurada', () => {
    expect(sorted(shiftAfterInsertion(S('e:0'), 'e', 3, true))).toEqual(['e:0', 'e:3']);
    expect(sorted(shiftAfterInsertion(S('e:0'), 'e', 3, false))).toEqual(['e:0']);
  });
  it('no toca las marcas de otros ejercicios ni muta la entrada', () => {
    const before = S('e:1', 'otro:1'); const copy = [...before];
    expect(sorted(shiftAfterInsertion(before, 'e', 0, false))).toEqual(['e:2', 'otro:1']);
    expect([...before]).toEqual(copy);
  });
});

describe('borrar y deshacer son inversas', () => {
  it('para toda posición borrada y con o sin marca propia, deshacer devuelve el conjunto original', () => {
    const originals = [S(), S('e:0'), S('e:1'), S('e:0', 'e:2'), S('e:0', 'e:1', 'e:2', 'e:3'), S('e:1', 'otro:1')];
    for (const orig of originals) for (let idx = 0; idx < 4; idx++) {
      const wasEdited = orig.has(editedKey('e', idx));
      const after = shiftAfterRemoval(orig, 'e', idx);
      expect(sorted(shiftAfterInsertion(after, 'e', idx, wasEdited)), `${[...orig]} / idx ${idx}`).toEqual(sorted(orig));
    }
  });
});
