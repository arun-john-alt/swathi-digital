// The logo's figure (the x of "extra": legs, two raised arms, a head) without its ground. Used on the pendulum's
// weight, where the arms and head sway a little against the weight's own swing (--dot, set by Pendulum.jsx).
// Same shapes as public/v2/favicon.svg, placed in the box the weight was sized for (93 x 122).
export const MARK_VIEWBOX = '-30 -116 93 122';
const FIT = 'translate(-26.06 -6.4) scale(1.45)';
const LEGS = '<polygon points="19.71,-26.4 38.99,-26.4 20.38,0 1.1,0"/><polygon points="19.71,-26.4 38.99,-26.4 57.6,0 38.32,0"/>';
const ARMS =
  '<polygon points="19.71,-26.4 38.99,-26.4 17.83,-56.5 -1.44,-56.5"/><polygon points="19.71,-26.4 38.99,-26.4 60.14,-56.5 40.87,-56.5"/>' +
  '<circle cx="29.35" cy="-59.13" r="7.9"/>';

export const MARK_SVG = (legs = '#fff8f1', arms = '#ff6a2b') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK_VIEWBOX}"><g transform="${FIT}"><g fill="${legs}">${LEGS}</g>` +
  `<g fill="${arms}">${ARMS}</g></g></svg>`;

export default function LogoMark({ className = '' }) {
  return (
    <svg className={`mark ${className}`} viewBox={MARK_VIEWBOX} aria-hidden="true" focusable="false">
      <g transform={FIT}>
        <g className="mark__i" dangerouslySetInnerHTML={{ __html: LEGS }} />
        {/* the arms and head; they pivot where the arms meet the legs */}
        <g className="mark__dot" dangerouslySetInnerHTML={{ __html: ARMS }} />
      </g>
    </svg>
  );
}
