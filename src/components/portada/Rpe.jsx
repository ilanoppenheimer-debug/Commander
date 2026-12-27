import { coma } from '../../utils/portada';

// El RPE al lado de un récord («130 × 3 RPE 8»). Sin anotar no dibuja nada, ni el espacio que lo separa.
export const Rpe = ({ rpe }) => (rpe ? <span data-testid="rpe" className="font-sans font-normal text-[14px] text-ic-muted">{` RPE ${coma(rpe)}`}</span> : null);
