// The logo of the pendulum sample's made-up brand (outlined by brand/build_sample_logo.py): "tinker" with the dot
// of the i as a small tile on a thread, a few degrees into its swing. `full` adds HOME REPAIRS underneath (loading
// screen, footer); without it, the word alone (header). Colours come from CSS variables (see "Logo" in
// globals.css), so one component serves every ground. The tile always swings gently (CSS); .logo--play adds the
// full opening first (the loading screen).
import { logo } from '../data/logo-sample';

export default function Logo({ full = false, className = '', label = logo.name }) {
  const [px, py] = logo.pivot;
  const [tx, ty, ts, trx] = logo.tile;
  return (
    <svg
      className={`logo${full ? ' logo--full' : ''}${className ? ` ${className}` : ''}`}
      viewBox={full ? logo.vbFull : logo.vbWord}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      <path className="logo__word" d={logo.word} />
      {full && <path className="logo__dig" d={logo.digital} />}
      <g className="logo__sw" style={{ transformOrigin: `${px}px ${py}px` }}>
        <line className="logo__th" x1={px} y1={py} x2={px} y2={ty} />
        <rect className="logo__tl" x={tx} y={ty} width={ts} height={ts} rx={trx} />
      </g>
    </svg>
  );
}
