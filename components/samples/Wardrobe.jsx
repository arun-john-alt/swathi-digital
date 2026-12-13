'use client';
// The boutique design sample (/samples/boutique/): The Friday Rack, a made-up brand.
// One idea, after hellomonday.com: a line-drawn figure changes outfit as the headline word changes ("We dress you
// for Weddings / Fridays / Festivals / Brunch"). She turns on the spot and comes back wearing the next one. The
// rack beside her holds the four outfits; taking a hanger dresses her in it. It runs on its own until someone
// picks, then waits for them.
// The figure is our own drawing (SVG lines). Without JavaScript she wears the first outfit and the page reads as
// a list. Styles: app/samples/boutique/boutique.css (fr-).
import { useEffect, useRef, useState } from 'react';
import { boutique } from '../../data/boutique';

export const INK = '#141414';

// The parts that never change: head, hair, neck.
export function Head() {
  return (
    <g>
      <line x1="153" y1="94" x2="152" y2="118" />
      <line x1="167" y1="94" x2="168" y2="118" />
      <circle cx="160" cy="66" r="30" fill="#fff" />
      <path d="M131 62 Q134 34 160 34 Q186 34 189 62 Q174 46 160 47 Q146 46 131 62Z" fill={INK} />
      <circle cx="160" cy="26" r="12" fill={INK} />
    </g>
  );
}

const FEET = (
  <g fill="#fff">
    <path d="M128 500 q-14 0 -16 9 h30 v-9Z" />
    <path d="M192 500 q14 0 16 9 h-30 v-9Z" />
  </g>
);

// Each outfit is drawn back to front. `a` is its one colour.
export const OUTFITS = {
  saree: (
    <g>
      {FEET}
      {/* the pallu's tail, hanging behind the left shoulder */}
      <path d="M120 128 Q98 240 104 344 L124 344 Q118 240 134 138Z" fill="#b3263a" />
      <path d="M130 172 L190 172 Q214 330 226 500 L94 500 Q106 330 130 172Z" fill="#fff" />
      <path d="M96 478 L224 478 M95 490 L225 490" stroke="#d9a441" />
      <path d="M150 300 L146 476 M166 296 L168 476 M182 300 L190 476" />
      <path d="M126 124 Q160 112 194 124 L190 172 L130 172Z" fill="#fff" />
      {/* the pallu, across the body */}
      <path d="M192 178 L134 116 L118 128 L176 200Z" fill="#b3263a" />
      <path d="M128 130 Q100 192 114 252" />
      <path d="M192 130 Q224 168 204 214" />
      <circle cx="160" cy="74" r="2.6" fill="#b3263a" stroke="none" />
    </g>
  ),
  kurta: (
    <g>
      {FEET}
      <path d="M134 356 L130 500 L156 500 L158 356Z M162 356 L164 500 L190 500 L186 356Z" fill="#fff" />
      <path d="M126 124 Q160 114 194 124 L208 362 L112 362Z" fill="#fff" />
      <path d="M148 120 L160 152 L172 120" />
      <path d="M160 152 L160 362" strokeDasharray="1 14" />
      <path d="M118 300 L116 362 M202 300 L204 362" />
      {/* the dupatta over one shoulder */}
      <path d="M132 122 Q118 250 126 410 L146 410 Q138 250 148 124Z" fill="#e9b44c" />
      <path d="M192 132 Q216 200 204 268" />
      <path d="M128 132 Q96 196 126 246" />
    </g>
  ),
  lehenga: (
    <g>
      {FEET}
      <path d="M134 196 L186 196 Q250 340 278 500 L42 500 Q70 340 134 196Z" fill="#fff" />
      <path d="M88 312 Q160 336 232 312 M66 394 Q160 424 254 394" />
      <path d="M46 476 Q160 510 274 476" stroke="#e2557b" />
      <path d="M132 186 L188 186 L186 198 L134 198Z" fill="#e2557b" />
      <path d="M128 124 Q160 112 192 124 L188 166 L132 166Z" fill="#e2557b" />
      {/* both hands hold the skirt out */}
      <path d="M130 132 Q88 196 78 298" />
      <path d="M190 132 Q232 196 242 298" />
    </g>
  ),
  dress: (
    <g>
      <path d="M146 360 L144 498 M174 360 L176 498" />
      <path d="M130 498 h22 M168 498 h22" strokeWidth="7" />
      <path d="M128 124 Q160 114 192 124 L188 204 Q226 300 234 362 L86 362 Q94 300 132 204Z" fill="#2b3f8f" />
      <g fill="#fff" stroke="none">
        {[[150, 150], [174, 176], [146, 204], [170, 240], [128, 272], [196, 280], [152, 300], [112, 330], [176, 334], [210, 336]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="5" />
        ))}
      </g>
      <path d="M132 204 L188 204" stroke="#fff" />
      {/* one arm up, waving; a bag on the other */}
      <path d="M190 130 Q230 112 232 58" />
      <path d="M130 132 Q104 196 116 258" />
      <rect x="98" y="258" width="34" height="28" rx="4" fill="#e9b44c" />
      <path d="M104 258 q11 -22 22 0" />
    </g>
  ),
};

// small garments for the hangers on the rack
const HANG = {
  saree: <path d="M14 8 L34 8 L42 56 L6 56Z M30 8 L10 34" fill="#b3263a" />,
  kurta: <path d="M12 8 L36 8 L40 44 L8 44Z M24 8 V20" fill="#fff" />,
  lehenga: <path d="M16 8 L32 8 L31 18 L17 18Z M18 22 L30 22 L44 56 L4 56Z" fill="#e2557b" />,
  dress: <path d="M14 8 L34 8 L32 26 L42 50 L6 50 L16 26Z" fill="#2b3f8f" />,
};

export default function Wardrobe({ base = '', contact }) {
  const looks = boutique.looks;
  const [i, setI] = useState(0); // the outfit she is wearing
  const [turn, setTurn] = useState(''); // '', 'out' (turning away), 'in' (turning back)
  const hold = useRef(0); // when someone picks, the automatic change waits until this time
  const busy = useRef(false);

  const wear = (n) => {
    if (n === i || busy.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setI(n);
      return;
    }
    busy.current = true;
    setTurn('out');
    setTimeout(() => {
      setI(n);
      setTurn('in');
      setTimeout(() => {
        setTurn('');
        busy.current = false;
      }, 380);
    }, 260);
  };

  // changes on its own every few seconds, unless someone has just picked
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (document.hidden || performance.now() < hold.current) return;
      wear((i + 1) % looks.length);
    }, 2900);
    return () => clearInterval(t);
  });

  const pick = (n) => {
    hold.current = performance.now() + 9000;
    wear(n);
  };
  const look = looks[i];
  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };

  return (
    <div className="fr">
      <header className="fr-top">
        <a className="fr-brand" href={`${base}/samples/`} aria-label={`${boutique.brand}, a made-up brand: back to all samples`}>
          The Friday
          <br />
          Rack
        </a>
        <a className="fr-link" href="#fr-end">
          Order
        </a>
      </header>

      <main>
        <section className="fr-hero" aria-labelledby="fr-title">
          <div className="fr-stage">
            <svg className={`fr-model${turn ? ` is-${turn}` : ''}`} viewBox="0 0 320 520" role="img" aria-label={`A woman wearing a ${look.item.toLowerCase()}`} fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="160" cy="512" rx="92" ry="5" fill="#ededed" stroke="none" />
              <g className="fr-body">
                {OUTFITS[look.id]}
                <Head />
              </g>
            </svg>

          </div>

          <h1 id="fr-title" className="fr-say">
            <span className="fr-lead">{boutique.lead}</span>
            <span className={`fr-word${turn === 'out' ? ' is-out' : ''}`} key={look.id} aria-live="polite">
              {look.word}
            </span>
          </h1>
          <p className="fr-item">
            <b>{look.item}</b> {look.note}
          </p>
          {/* the rack: take a hanger and she wears it */}
          <div className="fr-rack" role="group" aria-label="Pick an outfit">
            <span className="fr-rail" aria-hidden="true" />
            {looks.map((l, n) => (
              <button key={l.id} type="button" className={`fr-hanger${n === i ? ' is-on' : ''}`} onClick={() => pick(n)} aria-pressed={n === i} aria-label={`${l.item}, for ${l.word.toLowerCase()}`}>
                <svg viewBox="0 0 48 64" aria-hidden="true" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M24 0 v5 M10 10 L24 5 L38 10" />
                  <g className="fr-hanger__cloth">{HANG[l.id]}</g>
                </svg>
              </button>
            ))}
          </div>
        </section>

        <section className="fr-drop">
          <h2>{boutique.drop.title}</h2>
          <p>{boutique.drop.line}</p>
          <ul>
            {looks.map((l) => (
              <li key={l.id}>
                <svg viewBox="0 0 48 64" aria-hidden="true" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M24 0 v5 M10 10 L24 5 L38 10" />
                  {HANG[l.id]}
                </svg>
                <b>{l.item}</b>
                <span>{l.note}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="fr-how" aria-label="How to order">
          {boutique.how.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </section>

        <section className="fr-end" id="fr-end">
          <h2>{boutique.end.title}</h2>
          <p>{boutique.end.text}</p>
          <a className="fr-btn" {...ig}>
            {boutique.end.cta} <span aria-hidden="true">→</span>
          </a>
          <p className="fr-small">{boutique.madeUp}</p>
        </section>
      </main>
    </div>
  );
}
