'use client';
// The gift-hamper design sample (/samples/hamper/): Tied Up Nicely, a made-up brand.
// One idea, after rogerjunior.com: the page is covered in sticker drawings you can pick up and move. Here they are
// gifts, and dropping one on the basket puts it in the hamper; at three the bow ties itself. A tap (or Enter) does
// the same as a drag, so it works on a phone and from a keyboard. Tape banners cross the hero, a marquee runs
// under it, and a ribbon draws itself down the page as you scroll.
// Without JavaScript the gifts are a list and the page reads top to bottom. Styles: app/samples/hamper/hamper.css.
import { useEffect, useRef, useState } from 'react';
import { hamper } from '../../data/hamper';

const K = '#0d2b22'; // the stickers' ink
// The stickers: small drawings, 64 x 64. Their white edge and shadow come from CSS.
export const ART = {
  candle: <><path d="M32 6 q10 12 0 22 q-10 -10 0 -22Z" fill="#ffb627" /><rect x="16" y="28" width="32" height="30" rx="5" fill="#ff6b9d" /><rect x="16" y="36" width="32" height="8" fill="#fff" /></>,
  mug: <><path d="M26 6 q6 5 0 12 M36 4 q6 6 0 14" fill="none" /><rect x="12" y="24" width="32" height="34" rx="6" fill="#ffe14d" /><path d="M44 30 h6 q8 0 8 10 q0 10 -8 10 h-6" fill="none" /></>,
  chocolate: <><rect x="10" y="14" width="44" height="40" rx="5" fill="#7a4a2b" /><path d="M10 34 h44 M25 14 v40 M39 14 v40" fill="none" stroke="#b77a4e" /><path d="M10 14 h44 l-8 -8 h-28Z" fill="#ff6b9d" /></>,
  plant: <><path d="M32 34 q-18 -6 -16 -24 q14 2 16 24Z M32 34 q18 -6 16 -24 q-14 2 -16 24Z M32 36 q-2 -22 0 -30 q4 8 0 30Z" fill="#35c98e" /><path d="M16 36 h32 l-4 22 h-24Z" fill="#ffe14d" /></>,
  soap: <><rect x="8" y="24" width="44" height="28" rx="9" fill="#c9b6ff" /><path d="M18 38 h24" fill="none" stroke="#fff" /><circle cx="46" cy="14" r="7" fill="#fff" /><circle cx="56" cy="26" r="4" fill="#fff" /></>,
  tea: <><rect x="14" y="16" width="36" height="42" rx="4" fill="#35c98e" /><rect x="12" y="8" width="40" height="10" rx="4" fill="#ffe14d" /><path d="M32 46 q-12 -8 0 -20 q12 12 0 20Z" fill="#fff" /></>,
  cookies: <><circle cx="26" cy="38" r="18" fill="#e9a960" /><circle cx="44" cy="24" r="14" fill="#f1bd7c" /><g fill={K} stroke="none"><circle cx="20" cy="34" r="3" /><circle cx="30" cy="44" r="3" /><circle cx="28" cy="30" r="2.6" /><circle cx="42" cy="20" r="2.6" /><circle cx="48" cy="28" r="2.6" /></g></>,
  card: <><rect x="8" y="16" width="48" height="34" rx="4" fill="#fff" /><path d="M8 18 l24 18 l24 -18" fill="none" /><path d="M32 44 q-12 -8 -6 -14 q4 -3 6 2 q2 -5 6 -2 q6 6 -6 14Z" fill="#ff6b9d" /></>,
};

export function Sticker({ id }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" stroke={K} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {ART[id]}
    </svg>
  );
}

export default function HamperPlay({ base = '', contact }) {
  const [inside, setInside] = useState([]); // ids in the hamper, in the order they went in
  const root = useRef(null);
  const basket = useRef(null);
  const drag = useRef(null);
  const places = useRef({}); // where each sticker has been left: id -> [dx, dy]
  const wasDrag = useRef(false);
  const full = inside.length >= hamper.full;

  const put = (id) => setInside((list) => (list.includes(id) ? list : [...list, id]));
  const take = (id) => setInside((list) => list.filter((x) => x !== id));

  // the ribbon draws itself as the page scrolls
  useEffect(() => {
    const el = root.current;
    const line = el.querySelector('.th-ribbon path');
    const body = el.querySelector('.th-rest');
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = body.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.8 - r.top) / Math.max(1, r.height)));
      line.style.strokeDashoffset = String(1 - p);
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

  // picking a sticker up, moving it, letting it go
  const down = (e, id) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.currentTarget;
    const [x0, y0] = places.current[id] || [0, 0];
    drag.current = { id, el, sx: e.clientX, sy: e.clientY, x0, y0, x: x0, y: y0, lx: e.clientX, moved: 0, spin: 0 };
    wasDrag.current = false;
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('is-held');
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    d.x = d.x0 + e.clientX - d.sx;
    d.y = d.y0 + e.clientY - d.sy;
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy));
    d.spin = Math.max(-18, Math.min(18, (e.clientX - d.lx) * 1.4)); // leans the way it is being pulled
    d.lx = e.clientX;
    d.el.style.setProperty('--dx', `${d.x}px`);
    d.el.style.setProperty('--dy', `${d.y}px`);
    d.el.style.setProperty('--spin', `${d.spin}deg`);
    const b = basket.current.getBoundingClientRect();
    basket.current.classList.toggle('is-over', e.clientX > b.left - 20 && e.clientX < b.right + 20 && e.clientY > b.top - 30 && e.clientY < b.bottom + 20);
  };
  const up = (e) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    d.el.classList.remove('is-held');
    d.el.style.setProperty('--spin', '0deg');
    basket.current.classList.remove('is-over');
    if (d.moved < 8) return; // a tap: the click handler deals with it
    wasDrag.current = true;
    const b = basket.current.getBoundingClientRect();
    if (e.clientX > b.left - 20 && e.clientX < b.right + 20 && e.clientY > b.top - 30 && e.clientY < b.bottom + 20) {
      // dropped on the basket: in it goes, and its place on the page is forgotten
      delete places.current[d.id];
      d.el.style.setProperty('--dx', '0px');
      d.el.style.setProperty('--dy', '0px');
      put(d.id);
    } else places.current[d.id] = [d.x, d.y]; // left where it was dropped
  };
  const tap = (id) => {
    if (wasDrag.current) {
      wasDrag.current = false;
      return;
    }
    put(id);
  };

  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };
  const names = inside.map((id) => hamper.items.find((x) => x.id === id).name.toLowerCase());
  return (
    <div className="th" ref={root}>
      <header className="th-top">
        <a className="th-brand" href={`${base}/samples/`} aria-label={`${hamper.brand}, a made-up brand: back to all samples`}>
          {hamper.brand}
        </a>
        <a className="th-count" href="#th-end">
          Hamper <b>{inside.length}</b>
        </a>
      </header>

      <main>
        <section className="th-play" aria-labelledby="th-title">
          {/* tape across the page */}
          <div className="th-tape th-tape--a" aria-hidden="true">
            <span>{hamper.tape.repeat(8)}</span>
          </div>
          <div className="th-tape th-tape--b" aria-hidden="true">
            <span>{hamper.tape.repeat(8)}</span>
          </div>

          <h1 id="th-title" className="th-title">
            {hamper.title.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </h1>
          <p className="th-hint">{hamper.hint}</p>

          {/* the gifts: each one is a button, so a tap or Enter puts it in */}
          <ul className="th-items">
            {hamper.items.map((it) => (
              <li key={it.id} style={{ '--x': `${it.at[0]}%`, '--y': `${it.at[1]}%`, '--xm': `${it.phone[0]}%`, '--ym': `${it.phone[1]}%`, '--tilt': `${it.tilt}deg` }}>
                <button
                  type="button"
                  className={`th-sticker${inside.includes(it.id) ? ' is-in' : ''}`}
                  onPointerDown={(e) => down(e, it.id)}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                  onClick={() => tap(it.id)}
                  disabled={inside.includes(it.id)}
                  aria-label={`${it.name}: add to the hamper`}
                >
                  <Sticker id={it.id} />
                  <span>{it.name}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* the hamper */}
          <div className={`th-basket${full ? ' is-full' : ''}`} ref={basket}>
            <ul className="th-in" aria-label="In your hamper">
              {inside.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => take(id)} aria-label={`Take ${hamper.items.find((x) => x.id === id).name.toLowerCase()} out`}>
                    <Sticker id={id} />
                  </button>
                </li>
              ))}
            </ul>
            <svg className="th-basket__art" viewBox="0 0 240 120" aria-hidden="true" stroke={K} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 20 h212 l-18 92 h-176Z" fill="#f1bd7c" />
              <path d="M22 50 h196 M28 80 h184 M70 20 l10 92 M120 20 v92 M170 20 l-10 92" fill="none" stroke="#b77a4e" />
              <rect x="6" y="10" width="228" height="18" rx="9" fill="#e9a960" />
              {/* the bow: ties itself when the hamper is full */}
              <g className="th-bow">
                <path d="M120 66 q-44 -34 -52 -4 q-4 26 52 4Z M120 66 q44 -34 52 -4 q4 26 -52 4Z" fill="#ff6b9d" />
                <path d="M120 66 l-18 40 M120 66 l18 40" fill="none" stroke="#ff6b9d" strokeWidth="9" />
                <circle cx="120" cy="66" r="9" fill="#ff6b9d" />
              </g>
            </svg>
            <p className="th-say" aria-live="polite">
              {inside.length === 0 ? 'Empty. For now.' : full ? `Tied up: ${names.join(', ')}.` : `${hamper.full - inside.length} more and we tie the bow.`}
            </p>
          </div>

          <div className="th-marquee" aria-hidden="true">
            <span>
              {[...hamper.marquee, ...hamper.marquee].map((m, i) => (
                <i key={i}>{m}</i>
              ))}
            </span>
          </div>
        </section>

        <div className="th-rest">
          <svg className="th-ribbon" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M90 0 C 100 36, 70 50, 82 92 S 100 128, 88 168 S 64 204, 84 240 S 98 272, 78 300" pathLength="1" />
          </svg>

          <section className="th-block">
            <p className="th-label">Three sizes</p>
            <ul className="th-sizes">
              {hamper.sizes.map((s) => (
                <li key={s.name}>
                  <h2>{s.name}</h2>
                  <p>{s.line}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="th-block">
            <p className="th-label">How it goes</p>
            <ol className="th-steps">
              {hamper.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>

          <section className="th-end" id="th-end">
            <p className="th-label">Your hamper: {inside.length ? names.join(', ') : 'nothing in it yet'}</p>
            <h2>{hamper.end.title}</h2>
            <p>{hamper.end.text}</p>
            <a className="th-btn" {...ig}>
              {hamper.end.cta} <span aria-hidden="true">→</span>
            </a>
            <p className="th-small">{hamper.madeUp}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
