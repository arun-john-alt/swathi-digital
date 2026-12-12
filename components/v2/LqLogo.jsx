// The /v2/ logo: THE EXTRA HANDS in Michroma (wide, like the reference's lettering), the last word in the accent.
// Decorative: the link around it carries the name.
import { v2 } from '../../data/v2';

export default function LqLogo({ light = false }) {
  return (
    <span className={`lq-logo${light ? ' lq-logo--light' : ''}`} aria-hidden="true">
      <span className="lq-logo__w">{v2.brand.lead}</span>
      <span className="lq-logo__d">{v2.brand.accent}</span>
    </span>
  );
}
