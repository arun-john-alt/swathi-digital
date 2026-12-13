'use client';
// "Swathi does it all" (/samples/swathi/): a portfolio page for Swathi, after landonorris.com.
// She wears a lot of hats, so the hero gives her hats. At rest all of them are stacked on her head. Move the
// pointer around her face (on a phone, tap a role) and she wears just one: a designer's beret with a pencil, an
// ads cap, a support headset, a crown. The big word says which. Left alone, she tries them on one after another,
// so the page moves from the first second. Her portrait leans a little towards the pointer.
// Below: her signature writes itself, a statement rolls from one job to the next, and her client sites slide past.
// Without JavaScript the page is a still portrait under her stack of hats and reads top to bottom.
// Styles: app/samples/swathi/swathi.css.
import { useEffect, useRef, useState } from 'react';
import { swathi } from '../../data/swathi';

const FACE = [0.435, 0.266]; // the middle of her face, as a share of the portrait's width and height
export const HEAD = 'translate(300 98) rotate(8)'; // where a hat sits: the top of her head, at her tilt (portrait units, 660 x 725)
const INK = '#16130f';
const TURN_MS = 2300; // left alone: how long she wears each one

// The hats, drawn around (0, 0) = the middle of the hat's rim. Sticker style: flat colour, a dark line.
export const HATS = {
  design: (
    <>
      <g transform="translate(86 -14) rotate(-28)">
        <path d="M0 -7 h58 l16 7 l-16 7 h-58Z" fill="#ffcf3f" />
        <path d="M58 -7 l16 7 l-16 7Z" fill={INK} />
        <path d="M0 -7 h-10 v14 h10" fill="#ff8fb1" />
      </g>
      <path d="M-88 2 C-106 -46 -40 -86 24 -80 C86 -74 110 -30 86 0 C40 14 -44 14 -88 2Z" fill="#ff6a2b" />
      <path d="M-86 2 C-42 16 42 16 86 0" fill="none" />
      <path d="M6 -82 l8 -18" fill="none" />
    </>
  ),
  ads: (
    <>
      <path d="M-76 6 C-118 2 -150 14 -160 32 C-122 22 -92 22 -68 18Z" fill="#1f5257" />
      <path d="M-80 6 C-82 -70 -30 -94 10 -92 C62 -90 86 -50 84 6Z" fill="#2f8a8f" />
      <path d="M-26 -22 L-6 -44 L10 -32 L36 -62 M36 -62 h-18 M36 -62 v18" fill="none" stroke="#fff" />
    </>
  ),
  backend: (
    <>
      <path d="M-98 78 C-108 -64 108 -64 98 78" fill="none" strokeWidth="13" />
      <rect x="-116" y="56" width="30" height="62" rx="11" fill="#ffcf3f" />
      <rect x="86" y="56" width="30" height="62" rx="11" fill="#ffcf3f" />
      <path d="M-102 116 C-110 164 -64 184 -26 174" fill="none" />
      <circle cx="-22" cy="174" r="10" fill="#ff6a2b" />
    </>
  ),
  mom: (
    <>
      <path d="M-68 0 L-80 -66 L-40 -32 L0 -88 L40 -32 L80 -66 L68 0Z" fill="#ffcf3f" />
      <path d="M-68 0 h136 v-14 h-136Z" fill="#ffb627" />
      <circle cx="-80" cy="-66" r="8" fill="#ff5a8a" />
      <circle cx="0" cy="-88" r="9" fill="#ff5a8a" />
      <circle cx="80" cy="-66" r="8" fill="#ff5a8a" />
    </>
  ),
};

export default function SwathiAll({ base = '', contact, work }) {
  const [role, setRole] = useState(null); // null = all the hats at once
  const [line, setLine] = useState(0);
  const root = useRef(null);
  const pin = useRef(null); // a role chosen from its label: [id, until]

  useEffect(() => {
    const el = root.current;
    const hero = el.querySelector('.sw-hero');
    const fig = el.querySelector('.sw-figure');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, on = false, ptr = null, ptrAt = -1e9, shown = null, lean = [0, 0];
    const t0 = performance.now();
    const order = [null, ...swathi.roles.map((x) => x.id)];
    const frame = (now) => {
      const h = hero.getBoundingClientRect(), f = fig.getBoundingClientRect();
      const fx = f.left - h.left + FACE[0] * f.width, fy = f.top - h.top + FACE[1] * f.height;
      let next, aim = [0, 0];
      const pinned = pin.current && now < pin.current[1] ? pin.current[0] : null;
      if (pinned) next = pinned;
      else if (ptr && now - ptrAt < 2600) {
        // the pointer is here: the side of her face it is on picks the hat; well away from her, she wears them all
        const dx = ptr[0] - fx, dy = ptr[1] - fy;
        next = Math.hypot(dx, dy) < f.width * 0.42 ? swathi.roles.find((x) => x.side[0] === (dx < 0 ? -1 : 1) && x.side[1] === (dy < 0 ? -1 : 1)).id : null;
        aim = [Math.max(-1, Math.min(1, dx / (h.width * 0.5))), Math.max(-1, Math.min(1, dy / (h.height * 0.5)))];
      } else if (!reduce) next = order[Math.floor((now - t0) / TURN_MS) % order.length]; // left alone: one after another
      else next = null;
      if (next !== shown) {
        shown = next;
        setRole(next);
      }
      // she leans a little towards the pointer
      lean = [lean[0] + (aim[0] - lean[0]) * 0.08, lean[1] + (aim[1] - lean[1]) * 0.08];
      hero.style.setProperty('--px', lean[0].toFixed(3));
      hero.style.setProperty('--py', lean[1].toFixed(3));
      if (on) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) {
        on = true;
        raf = requestAnimationFrame(frame);
      } else if (!e.isIntersecting) {
        on = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(hero);
    const at = (e) => {
      if (e.pointerType !== 'mouse') return; // a finger scrolls; the role buttons are for touch
      const h = hero.getBoundingClientRect();
      ptr = [e.clientX - h.left, e.clientY - h.top];
      ptrAt = performance.now();
      pin.current = null;
    };
    hero.addEventListener('pointermove', at);
    const leave = () => (ptrAt = -1e9);
    hero.addEventListener('pointerleave', leave);
    el.classList.add('sw-live');

    // sections come alive as they scroll in (the signature writes itself; the statement starts rolling)
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-in', e.isIntersecting)), { threshold: 0.3 });
    el.querySelectorAll('[data-sw-in]').forEach((n) => seen.observe(n));
    const say = el.querySelector('.sw-say');
    const roll = reduce ? 0 : setInterval(() => say.classList.contains('is-in') && !document.hidden && setLine((n) => (n + 1) % swathi.lines.length), 1900);

    return () => {
      on = false;
      cancelAnimationFrame(raf);
      clearInterval(roll);
      io.disconnect();
      seen.disconnect();
      hero.removeEventListener('pointermove', at);
      hero.removeEventListener('pointerleave', leave);
    };
  }, []);

  const choose = (id) => (pin.current = [id, performance.now() + 4500]);
  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };
  const now = swathi.roles.find((x) => x.id === role);
  const half = Math.ceil(work.length / 2);
  const strip = (items, key) => (
    <ul className="sw-strip__row" key={key}>
      {[...items, ...items].map((w, i) => (
        <li key={`${w.slug}-${i}`} aria-hidden={i >= items.length ? 'true' : undefined}>
          <a href={w.url} target="_blank" rel="noopener" tabIndex={i >= items.length ? -1 : undefined}>
            <img src={`${base}/work/${w.slug}/desktop.jpg`} alt={`${w.name}, ${w.what.toLowerCase()}`} width="960" height="600" loading="lazy" decoding="async" />
            <span>
              <b>{w.name}</b> {w.type}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="sw" ref={root}>
      <header className="sw-top">
        <a className="sw-mark" href={`${base}/samples/`} aria-label="Swathi does it all: back to all samples">
          {swathi.name}
          <span>{swathi.all}</span>
        </a>
        <a className="sw-cta" {...ig}>
          {swathi.cta}
        </a>
      </header>

      <main>
        <section className="sw-hero" data-role={role || 'all'} aria-labelledby="sw-title">
          <svg className="sw-contours" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <path key={i} d={`M${-100 + i * 40} ${120 + i * 70} C ${300 + i * 30} ${-40 + i * 60}, ${700 - i * 20} ${300 + i * 50}, 1400 ${80 + i * 90}`} />
            ))}
          </svg>
          <div className="sw-figure">
            <img src={`${base}/samples/swathi/hero.webp`} alt="Swathi" width="1320" height="1450" decoding="async" fetchPriority="high" draggable={false} />
            {/* her hats: all stacked up at rest, one at a time when a role is picked */}
            <svg className="sw-hats" viewBox="0 0 660 725" aria-hidden="true" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
              <g transform={HEAD}>
                {/* drawn back to front: headset, beret, cap, crown */}
                {['backend', 'design', 'ads', 'mom'].map((id) => (
                  <g key={id} className={`sw-hat sw-hat--${id}`}>
                    {HATS[id]}
                  </g>
                ))}
              </g>
            </svg>
          </div>

          <p className="sw-hint" aria-hidden="true">
            <span className="sw-hint__mouse">{swathi.hint.mouse}</span>
            <span className="sw-hint__touch">{swathi.hint.touch}</span>
          </p>
          <h1 id="sw-title" className="sw-title">
            <span className="sw-title__name">{swathi.name}</span>
            <span className="sw-title__word" key={role || 'all'} aria-live="polite">
              {now ? now.label : swathi.all}
            </span>
          </h1>
          <ul className="sw-roles">
            {swathi.roles.map((x) => (
              <li key={x.id} className={`sw-role sw-role--${x.id}`}>
                <button type="button" className={x.id === role ? 'is-on' : ''} onClick={() => choose(x.id)} onFocus={() => choose(x.id)} onMouseEnter={() => choose(x.id)} aria-pressed={x.id === role}>
                  {x.label}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="sw-note" data-sw-in>
          <div className="sw-rows" aria-hidden="true">
            <p className="sw-row sw-row--serif">
              <span>{swathi.note.rows[0].repeat(4)}</span>
            </p>
            <p className="sw-row">
              <span>{swathi.note.rows[1].repeat(4)}</span>
            </p>
          </div>
          <figure className="sw-note__card">
            <img src={`${base}/samples/swathi/note.jpg`} alt="Swathi, smiling, looking down" width="760" height="1013" loading="lazy" decoding="async" />
            {/* her name, written in one go: each stroke follows the one before */}
            <svg className="sw-sign" viewBox="0 0 640 300" role="img" aria-label="Swathi">
              <path pathLength="1" d="M150 76 C 118 50, 74 72, 90 110 C 104 142, 162 150, 152 192 C 144 224, 88 224, 78 194" />
              <path pathLength="1" d="M186 150 C 184 178, 190 206, 206 200 C 222 194, 224 166, 224 150 C 224 178, 230 206, 246 200 C 262 194, 266 166, 260 148 C 266 160, 280 158, 292 150" />
              <path pathLength="1" d="M330 156 C 316 138, 288 148, 288 176 C 288 204, 318 206, 330 180 L 332 150 C 330 186, 334 206, 352 198" />
              <path pathLength="1" d="M352 198 C 364 190, 372 150, 376 96 C 374 140, 370 190, 386 200 C 396 204, 406 196, 412 188 M 354 132 L 402 128" />
              <path pathLength="1" d="M412 188 C 424 160, 432 110, 428 74 C 426 60, 418 62, 418 80 L 418 200 C 418 166, 444 140, 452 166 C 456 182, 452 200, 466 200 C 476 200, 482 190, 488 180" />
              <path pathLength="1" d="M488 180 C 492 168, 496 156, 498 150 C 496 176, 496 200, 512 200 C 526 200, 534 188, 544 174 M 500 122 l 1 1" />
              <path pathLength="1" d="M70 256 C 220 232, 420 238, 580 250" />
            </svg>
          </figure>
        </section>

        <section className="sw-say" data-sw-in aria-label={`${swathi.lines.map(([a, b]) => `${a} ${b}`).join('. ')}. ${swathi.linesAfter}`}>
          <p className="sw-say__roll" aria-hidden="true">
            {swathi.lines.map(([plain, hot], i) => (
              <span key={hot} className={i === line ? 'is-on' : i === (line + swathi.lines.length - 1) % swathi.lines.length ? 'is-gone' : ''}>
                {plain} <em>{hot}</em>.
              </span>
            ))}
          </p>
          <p className="sw-say__after" aria-hidden="true">
            {swathi.linesAfter}
          </p>
        </section>

        <section className="sw-work" aria-labelledby="sw-work-title">
          <div className="sw-work__head">
            <h2 id="sw-work-title">{swathi.work.title}</h2>
            <p>{swathi.work.hint}</p>
          </div>
          <div className="sw-strip">
            {strip(work.slice(0, half), 'a')}
            {strip(work.slice(half), 'b')}
          </div>
        </section>

        <section className="sw-end">
          <ul>
            {swathi.end.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <h2>{swathi.end.title}</h2>
          <a className="sw-btn" {...ig}>
            {swathi.cta} <span aria-hidden="true">→</span>
          </a>
          <p>{swathi.end.madeBy}</p>
        </section>
      </main>
    </div>
  );
}
