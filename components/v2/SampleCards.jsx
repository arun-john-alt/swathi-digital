// The design samples as cards (home page section and the /samples/ page). One list: data/samples.js.
// Each card is one link: a picture of the sample, its name, a line about it. Pictures: public/samples/<slug>.jpg.
import { samples } from '../../data/samples';

export default function SampleCards({ base = '', reveal = false }) {
  return (
    <ul className="lq-samples__list">
      {samples.items.map((s, i) => (
        <li className="lq-sample" key={s.slug} {...(reveal ? { 'data-lq-in': '' } : {})}>
          <a href={`${base}/samples/${s.slug}/`}>
            <span className="lq-sample__img">
              <img src={`${base}/samples/${s.slug}.jpg`} alt="" width="1200" height="750" loading="lazy" decoding="async" />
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
