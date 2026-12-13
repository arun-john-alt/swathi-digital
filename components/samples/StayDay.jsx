'use client';
// The hill-stay design sample (/samples/stay/): Mistfall Cottages, a made-up brand.
// One idea: scrolling the page is a day at the stay. The sky behind the page goes from dawn to night as you
// scroll, the sun crosses and sets, the stars come out and the cottage windows light up; a small clock in the
// corner keeps the time. Everything is drawn (SVG), so the made-up place needs no photographs.
// Without JavaScript the page is a calm morning and reads top to bottom. Styles: app/samples/stay/stay.css (st-).
import { useEffect, useRef } from 'react';
import { stay } from '../../data/stay';

// The sky at five times of day: [share of the scroll, top colour, bottom colour]
const SKY = [
  [0, [247, 201, 163], [253, 233, 207]],
  [0.25, [142, 201, 234], [223, 241, 246]],
  [0.58, [150, 198, 226], [246, 226, 190]],
  [0.78, [92, 78, 142], [232, 142, 108]],
  [1, [13, 20, 51], [39, 48, 94]],
];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const clamp = (v) => Math.max(0, Math.min(1, v));

export default function StayDay({ base = '', contact }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const $ = (s) => el.querySelector(s);
    const sun = $('.st-sun'), moon = $('.st-moon'), stars = $('.st-stars'), dark = $('.st-dark'), clock = $('.st-clock b'), sky = $('.st-sky');
    const windows = [...el.querySelectorAll('.st-win')];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? clamp(window.scrollY / max) : 0;
      let i = 0;
      while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
      const t = clamp((p - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]));
      sky.style.background = `linear-gradient(180deg, rgb(${mix(SKY[i][1], SKY[i + 1][1], t)}), rgb(${mix(SKY[i][2], SKY[i + 1][2], t)}))`;
      // the sun rises on the left, is highest about a third of the way, and is gone by dusk
      const a = clamp(p / 0.82) * Math.PI;
      sun.setAttribute('transform', `translate(${(150 + 900 * clamp(p / 0.82)).toFixed(1)} ${(560 - Math.sin(a) * 430).toFixed(1)})`);
      const night = clamp((p - 0.62) / 0.33);
      moon.style.opacity = clamp((p - 0.8) / 0.12);
      stars.style.opacity = clamp((p - 0.8) / 0.15);
      dark.style.opacity = night * 0.62;
      const lit = clamp((p - 0.66) / 0.12);
      windows.forEach((w) => (w.style.fill = `rgb(${mix([91, 74, 58], [255, 210, 122], lit)})`));
      el.style.setProperty('--lit', lit.toFixed(2));
      el.classList.toggle('is-night', p > 0.8);
      // 6:00 in the morning to 9:30 at night
      const mins = Math.round((360 + p * 930) / 10) * 10;
      const h = Math.floor(mins / 60), m = mins % 60;
      clock.textContent = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };
  return (
    <div className="st" ref={root}>
      {/* The sky and the hillside: fixed behind the page */}
      <div className="st-sky" aria-hidden="true">
        <svg className="st-scene" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">
          <g className="st-stars">
            {[[90, 80], [210, 190], [330, 60], [470, 150], [590, 50], [700, 210], [820, 90], [940, 170], [1060, 70], [1140, 230], [150, 300], [1010, 320], [400, 270], [760, 330]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 3 ? 2.2 : 3.4} fill="#fff" />
            ))}
          </g>
          <g className="st-moon">
            <circle cx="930" cy="170" r="44" fill="#f4f1e4" />
            <circle cx="948" cy="158" r="40" className="st-moon__bite" />
          </g>
          <g className="st-sun" transform="translate(150 560)">
            <circle r="110" fill="#fff4d6" opacity="0.35" />
            <circle r="62" fill="#ffd27a" />
          </g>
          <path d="M0 560 Q180 420 380 520 T760 470 T1200 540 V800 H0Z" fill="#9fc3b4" />
          <g className="st-mist">
            <rect x="-200" y="540" width="700" height="34" rx="17" fill="#fff" opacity="0.55" />
            <rect x="620" y="500" width="620" height="28" rx="14" fill="#fff" opacity="0.45" />
          </g>
          <path d="M0 640 Q240 500 520 610 T1200 580 V800 H0Z" fill="#5f9a82" />
          <path d="M0 720 Q300 600 640 690 T1200 660 V800 H0Z" fill="#2f6f5a" />
          {/* the cottage on the near hill */}
          <g transform="translate(548 566)">
            <rect x="0" y="40" width="190" height="96" fill="#f3e6d3" />
            <path d="M-18 44 L95 -26 L208 44Z" fill="#a8482f" />
            <rect x="136" y="-18" width="22" height="44" fill="#7c3a27" />
            <rect className="st-win" x="22" y="64" width="40" height="40" rx="4" />
            <rect className="st-win" x="126" y="64" width="40" height="40" rx="4" />
            <rect x="78" y="76" width="34" height="60" rx="4" fill="#7c3a27" />
          </g>
          <g fill="#1f4f40">
            <path d="M452 660 l34 -110 l34 110Z" />
            <path d="M1010 650 l28 -92 l28 92Z" />
            <path d="M1066 664 l36 -124 l36 124Z" />
            <path d="M210 700 l40 -130 l40 130Z" />
          </g>
          <rect className="st-dark" width="1200" height="800" fill="#0b1030" opacity="0" />
        </svg>
      </div>

      <header className="st-top">
        <a className="st-brand" href={`${base}/samples/`} aria-label={`${stay.brand}, a made-up brand: back to all samples`}>
          {stay.brand}
        </a>
        <p className="st-clock" aria-hidden="true">
          <span>Time here</span> <b>6:00 am</b>
        </p>
      </header>

      <main className="st-main">
        <section className="st-hero">
          <p className="st-kicker">{stay.kicker}</p>
          <h1>{stay.title}</h1>
          <p className="st-hint">
            Scroll through a day here <span aria-hidden="true">↓</span>
          </p>
        </section>

        {stay.moments.slice(0, 1).map((m) => (
          <Moment key={m.time} m={m} />
        ))}

        <section className="st-card" aria-labelledby="st-cottages">
          <p className="st-kicker">Where you sleep</p>
          <h2 id="st-cottages">Three cottages. That's all.</h2>
          <ul className="st-cottages">
            {stay.cottages.map((c) => (
              <li key={c.name}>
                <svg viewBox="0 0 64 48" aria-hidden="true">
                  <path d="M4 22 L32 4 L60 22Z" fill="#a8482f" />
                  <rect x="10" y="22" width="44" height="22" fill="#eadcc6" />
                  <rect x="27" y="29" width="10" height="15" fill="#7c3a27" />
                </svg>
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.line}</p>
                </div>
                <span>{c.sleeps}</span>
              </li>
            ))}
          </ul>
        </section>

        <Moment m={stay.moments[1]} />

        <section className="st-card" aria-labelledby="st-included">
          <p className="st-kicker">With every stay</p>
          <h2 id="st-included">What's included.</h2>
          <ul className="st-chips">
            {stay.included.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>

        <Moment m={stay.moments[2]} />

        <section className="st-card st-card--book" aria-labelledby="st-book">
          <p className="st-kicker">{stay.book.kicker}</p>
          <h2 id="st-book">{stay.book.title}</h2>
          <p>{stay.book.text}</p>
          <a className="st-btn" {...ig}>
            {stay.book.cta} <span aria-hidden="true">→</span>
          </a>
          <p className="st-small">{stay.madeUp}</p>
        </section>
      </main>
    </div>
  );
}

function Moment({ m }) {
  return (
    <section className="st-moment">
      <p className="st-time">{m.time}</p>
      <h2>{m.title}</h2>
      <p>{m.line}</p>
    </section>
  );
}
