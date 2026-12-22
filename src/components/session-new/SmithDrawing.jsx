// Smith: dibujo FIJO (docs/design/zona1-sesion/dibujos-carga/svg/smith.svg, trazos exactos). Sin calcular discos: la barra guiada no tiene un peso estándar y un armado
// calculado podría ser falso; los discos van en ic-text, sin colores reales.
export function SmithDrawing({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 138 138" aria-hidden="true" data-testid="load-smith">
      <g className="fill-ic-faint">
        <rect x="28" y="4" width="7" height="122" rx="2" /><rect x="103" y="4" width="7" height="122" rx="2" /><rect x="28" y="4" width="82" height="7" rx="2" />
        <rect x="16" y="124" width="31" height="8" rx="2" /><rect x="91" y="124" width="31" height="8" rx="2" />
      </g>
      <g className="fill-ic-text">
        <rect x="2" y="63" width="134" height="6" rx="2" /><rect x="24" y="55" width="15" height="22" rx="3" /><rect x="99" y="55" width="15" height="22" rx="3" />
        <rect x="12" y="38" width="9" height="56" rx="2.5" /><rect x="117" y="38" width="9" height="56" rx="2.5" /><rect x="4" y="47" width="6" height="38" rx="2" /><rect x="128" y="47" width="6" height="38" rx="2" />
      </g>
    </svg>
  );
}
