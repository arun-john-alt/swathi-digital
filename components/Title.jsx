// A section title whose words rise into place one after another when it scrolls in (CSS in globals.css,
// "Titles"). The words stay real text in one heading; without motion they simply sit there.
import { Fragment } from 'react';

export default function Title({ id, light = false, children }) {
  const words = children.split(' ');
  return (
    <h2 id={id} className={`section-title${light ? ' section-title--light' : ''}`} data-enter>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="tw">
            <span style={{ '--w': i }}>{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </h2>
  );
}
