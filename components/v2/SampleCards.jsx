// The design samples as cards (home page section and the /samples/ page). One list: data/samples.js.
// Each card is one link. Its picture is a small live scene of the sample's own idea (owner, 13 Dec 2026: "animate
// it there itself"): see SampleScene.jsx. A sample without a scene shows its picture, public/samples/<slug>.jpg.
import { samples } from '../../data/samples';
import { v3 } from '../../data/v3';
import SampleScene from './SampleScene';

const pass = { brand: v3.brand, hello: v3.person.hello, photo: v3.person.photo };

// home: the landing page's section, which leaves out samples marked home: false in the list
export default function SampleCards({ base = '', reveal = false, limit = 0, home = false }) {
  const shown = home ? samples.items.filter((s) => s.home !== false) : samples.items;
  const items = limit ? shown.slice(0, limit) : shown;
  return (
    <ul className="lq-samples__list">
      {items.map((s, i) => (
        <li className="lq-sample" key={s.slug} {...(reveal ? { 'data-lq-in': '' } : {})}>
          <a href={`${base}/samples/${s.slug}/`}>
            <span className="lq-sample__img">
              {s.scene ? (
                <SampleScene kind={s.scene} base={base} pass={pass} />
              ) : (
                <img src={`${base}/samples/${s.slug}.jpg`} alt="" width="1200" height="750" loading="lazy" decoding="async" />
              )}
            </span>
            <span className="lq-sample__meta">
              <span className="lq-sample__n">
                {String(i + 1).padStart(2, '0')} · {s.style}
              </span>
              <span className="lq-sample__name">{s.name}</span>
              <span className="lq-sample__text">{s.text}</span>
              <span className="lq-sample__go">
                {samples.open} <span aria-hidden="true">→</span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
