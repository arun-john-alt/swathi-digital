// The design samples as cards (home page section and the /samples/ page). One list: data/samples.js.
// Each card is one link. Its picture is a small live scene of the sample's own idea (owner, 13 Dec 2026: "animate
// it there itself", so people see the pendulum swing and the pass hang before they click): pure CSS, so it costs
// nothing to run and needs no script. A sample without a scene shows its picture, public/samples/<slug>.jpg.
import { samples } from '../../data/samples';

function Scene({ kind, base }) {
  if (kind === 'pendulum')
    return (
      <span className="lq-scene lq-scene--pendulum" aria-hidden="true">
        <span className="lq-scene__words">
          <span className="lq-scene__q">Tap leaking?</span>
          <span className="lq-scene__a">We got you.</span>
        </span>
        <span className="lq-scene__arm">
          <i />
        </span>
      </span>
    );
  if (kind === 'pass')
    return (
      <span className="lq-scene lq-scene--pass" aria-hidden="true">
        <span className="lq-scene__hang">
          <span className="lq-scene__strap" />
          <span className="lq-scene__clip" />
          <span className="lq-scene__card">
            <span className="lq-scene__top">
              <b>Nook &amp; Desk</b>
              <small>Pass</small>
            </span>
            <img src={`${base}/samples/pass/member.svg`} alt="" width="800" height="1000" loading="lazy" decoding="async" />
            <span className="lq-scene__name">Your desk is ready</span>
          </span>
        </span>
      </span>
    );
  return null;
}

export default function SampleCards({ base = '', reveal = false }) {
  return (
    <ul className="lq-samples__list">
      {samples.items.map((s, i) => (
        <li className="lq-sample" key={s.slug} {...(reveal ? { 'data-lq-in': '' } : {})}>
          <a href={`${base}/samples/${s.slug}/`}>
            <span className="lq-sample__img">
              {s.scene ? (
                <Scene kind={s.scene} base={base} />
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
