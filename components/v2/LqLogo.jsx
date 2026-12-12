// The Extra Hands logo (built by brand/build_extra_hands_logo.py; brief and reviews in brand/). The x of "extra" is
// a figure with both hands up: orange arms and head, the rest in the text colour (currentColor), so one component
// serves the white header and the navy footer and loader.
// `stacked` puts "hands" on a second line (loader, footer). `play` runs the opening once: the arms grow up from
// the crossing and the head pops out of the V (CSS in v2.css, "Logo").
// Decorative: the link around it carries the name.
import { logoXh } from '../../data/logo-xh';

export default function LqLogo({ stacked = false, play = false, className = '' }) {
  const v = stacked ? logoXh.stack : logoXh.line;
  const [cx, cy] = logoXh.cut;
  const [hx, hy] = logoXh.head;
  return (
    <svg
      className={`lq-logo${stacked ? ' lq-logo--stack' : ''}${play ? ' lq-logo--play' : ''}${className ? ` ${className}` : ''}`}
      viewBox={v.vb}
      aria-hidden="true"
      focusable="false"
      style={{ '--xh-cut': `${cx}px ${cy}px`, '--xh-head': `${hx}px ${hy}px` }}
      dangerouslySetInnerHTML={{ __html: v.svg }}
    />
  );
}
