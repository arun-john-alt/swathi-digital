// The logo on the pendulum sample: The Extra Hands (the same outlined shapes as the home page's logo, from
// data/logo-xh.js; built by brand/build_extra_hands_logo.py). `full` stacks "hands" on a second line (loading
// screen, header, footer). The type takes the text colour; the figure's arms and head are orange.
// .logo--play runs the opening once: the words rise, then the figure's arms go up (CSS: "Logo" in globals.css).
// Until 13 Dec 2026 this page carried the earlier Swathi Digital wordmark (data/logo.js, brand/build_logo.py).
import { logoXh } from '../data/logo-xh';

export default function Logo({ full = false, className = '', label = 'The Extra Hands' }) {
  const v = full ? logoXh.stack : logoXh.line;
  const [cx, cy] = logoXh.cut;
  const [hx, hy] = logoXh.head;
  return (
    <svg
      className={`logo${full ? ' logo--full' : ''}${className ? ` ${className}` : ''}`}
      viewBox={v.vb}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
      style={{ '--xh-cut': `${cx}px ${cy}px`, '--xh-head': `${hx}px ${hy}px` }}
      dangerouslySetInnerHTML={{ __html: v.svg }}
    />
  );
}
