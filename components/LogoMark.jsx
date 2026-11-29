// The logo's icon without its ground: the i, with its dot as a small tile hanging on a thread (same geometry as
// public/brand/swathi-digital-icon.svg, made by brand/build_logo.py). Used on the pendulum's weight, where the dot
// swings a little against the weight's own swing (--dot, set by Pendulum.jsx).
export const MARK_VIEWBOX = '-30 -116 93 122';
export const MARK_SVG = (stem = '#fff8f1', dot = '#ff6a2b') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}"><path d="M6.7 0V-52.8H26.6V0Z" fill="${stem}"/>` +
  `<g transform="rotate(-9 16.65 -108.59)"><line x1="16.65" y1="-108.59" x2="16.65" y2="-82.59" stroke="${stem}" ` +
  `stroke-width="4" stroke-linecap="round"/><rect x="5.51" y="-82.59" width="22.29" height="22.29" rx="6.02" fill="${dot}"/></g></svg>`;

export default function LogoMark({ className = '' }) {
  return (
    <svg className={`mark ${className}`} viewBox={MARK_VIEWBOX} aria-hidden="true" focusable="false">
      <path className="mark__i" d="M6.7 0V-52.8H26.6V0Z" />
      <g className="mark__dot" style={{ transformOrigin: '16.65px -108.59px' }}>
        <line x1="16.65" y1="-108.59" x2="16.65" y2="-82.59" />
        <rect x="5.51" y="-82.59" width="22.29" height="22.29" rx="6.02" />
      </g>
    </svg>
  );
}
