'use client';
// "Swathi does it all" (/samples/swathi/): a portfolio page for Swathi, after landonorris.com.
// The hero is her cut-out portrait. A round lens follows the pointer (a finger, on a phone); inside it she is a
// white line drawing on dark green. Which side of her face the lens is on picks one of her four roles: the big
// word changes, that role's label lights up and its doodles draw themselves around her. Left alone, the lens
// circles her face by itself, so the page moves from the first second and a phone shows the idea untouched.
// Below: her signature draws itself, a statement lights up word by word, and her client sites hang on a wall
// that can be dragged around.
// Without JavaScript the page is a still portrait and reads top to bottom. Styles: app/samples/swathi/swathi.css.
import { useEffect, useRef, useState } from 'react';
import { swathi } from '../../data/swathi';

const FACE = [0.405, 0.255]; // the middle of her face, as a share of the portrait's width and height
const LENS = 0.135; // lens radius, as a share of the portrait's width: about the size of her face, so that off to
// one side it shows half her face as she is and half as a drawing
const ORBIT_MS = 11000;
const ACC = '#ff6a2b';

// Doodles for each role, drawn in the portrait's own units (660 x 725). pathLength lets CSS draw every stroke on.
const D = (d, extra = {}) => <path d={d} pathLength="1" {...extra} />;
const DOODLES = {
  design: (
    <>
      {D('M-30 70 h200 v130 h-200Z M-30 102 h200')}
      {D('M-10 130 h80 M-10 152 h130 M-10 174 h54')}
      {D('M168 226 l13 40 l9 -15 l17 17 l8 -8 l-17 -17 l15 -9Z')}
      <text x="-28" y="52">Aa</text>
    </>
  ),
  ads: (
    <>
      {D('M474 190 v-52 h30 v52Z M516 190 v-86 h30 v86Z M558 190 v-124 h30 v124Z')}
      {D('M468 120 L530 70 L560 92 L640 26 M640 26 h-34 M640 26 v34')}
      {D('M604 250 l52 -24 v82 l-52 -24Z M604 250 h-26 v34 h26 M588 284 l8 30')}
    </>
  ),
  backend: (
    <>
      {D('M-36 86 h196 v150 h-196Z M-36 124 h196 M-36 162 h196 M-36 200 h196 M30 86 v150')}
      {D('M-20 104 l8 8 l14 -16 M-20 142 l8 8 l14 -16 M-20 180 l8 8 l14 -16')}
      {D('M46 105 h92 M46 143 h70 M46 181 h84 M46 219 h50')}
    </>
  ),
  mom: (
    <>
      {D('M262 62 l12 -46 l28 32 l26 -44 l26 44 l28 -32 l12 46Z')}
      {D('M506 150 q14 -34 30 -4 q16 -30 30 4 q-8 28 -30 40 q-22 -12 -30 -40Z')}
      {D('M604 76 l9 24 l26 2 l-20 16 l7 26 l-22 -15 l-22 15 l7 -26 l-20 -16 l26 -2Z')}
      {D('M60 110 q12 -28 26 -3 q14 -25 26 3 q-7 23 -26 33 q-19 -10 -26 -33Z')}
    </>
  ),
};

// where each tile hangs on the wall: [x, y, width] in px on a 2400 x 1400 board
const SPOTS = [[80, 90, 420], [620, 40, 360], [1090, 130, 440], [1650, 60, 380], [2080, 180, 300], [200, 520, 380], [700, 470, 300], [1100, 560, 420], [1640, 470, 360], [2060, 560, 320], [60, 950, 360], [520, 900, 440], [1060, 980, 360], [1500, 900, 420], [2010, 960, 340]];

export default function SwathiAll({ base = '', contact, work }) {
  const [role, setRole] = useState(null);
  const root = useRef(null);
  const pin = useRef(null); // a role chosen from its label: [id, until]

  // ---- the lens
  useEffect(() => {
    const el = root.current;
    const hero = el.querySelector('.sw-hero');
    const fig = el.querySelector('.sw-figure');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, on = false, cur = null, ptr = null, ptrAt = -1e9, shown = null, r = 0;
    const t0 = performance.now();
    const frame = (now) => {
      const h = hero.getBoundingClientRect(), f = fig.getBoundingClientRect();
      const fx = f.left - h.left + FACE[0] * f.width, fy = f.top - h.top + FACE[1] * f.height;
      const R = f.width * LENS;
      let tx, ty, tr = R;
      const pinned = pin.current && now < pin.current[1] ? swathi.roles.find((x) => x.id === pin.current[0]) : null;
      if (pinned) [tx, ty] = [fx + pinned.side[0] * R * 0.62, fy + pinned.side[1] * R * 0.62];
      else if (ptr && now - ptrAt < 2600) [tx, ty] = ptr;
      else if (!reduce) {
        // left alone: circle her face, so each role has its turn
        const a = ((now - t0) / ORBIT_MS) * Math.PI * 2 - Math.PI * 0.75;
        [tx, ty] = [fx + Math.cos(a) * R * 0.85, fy + Math.sin(a) * R * 0.85];
      } else [tx, ty, tr] = [fx, fy, 0];
      cur = cur ? [cur[0] + (tx - cur[0]) * 0.16, cur[1] + (ty - cur[1]) * 0.16] : [tx, ty];
      r += (tr - r) * 0.14;
      hero.style.setProperty('--lx', `${cur[0].toFixed(1)}px`);
      hero.style.setProperty('--ly', `${cur[1].toFixed(1)}px`);
      hero.style.setProperty('--lr', `${r.toFixed(1)}px`);
      // which role: the side of her face the lens is on; none when it is well away from her face
      const dx = cur[0] - fx, dy = cur[1] - fy;
      const near = Math.hypot(dx, dy) < f.width * 0.36 && r > R * 0.4;
      const next = near ? swathi.roles.find((x) => x.side[0] === (dx < 0 ? -1 : 1) && x.side[1] === (dy < 0 ? -1 : 1)).id : null;
      if (next !== shown) {
        shown = next;
        setRole(next);
      }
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
      const h = hero.getBoundingClientRect();
      ptr = [e.clientX - h.left, e.clientY - h.top];
      ptrAt = performance.now();
      pin.current = null;
    };
    const move = (e) => (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) && at(e);
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerdown', at);
    hero.addEventListener('pointerleave', () => (ptrAt = -1e9));
    el.classList.add('sw-live');

    // ---- sections come alive as they scroll in (the signature draws, the statement lights up)
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')), { threshold: 0.35 });
    el.querySelectorAll('[data-sw-in]').forEach((n) => seen.observe(n));

    // ---- the wall: drag to move it around
    const wall = el.querySelector('.sw-wall__view'), board = el.querySelector('.sw-wall__board');
    let pos = [0, 0], vel = [0, 0], drag = null, moved = 0, wraf = 0;
    const clampPos = () => {
      const maxX = Math.max(0, board.offsetWidth - wall.clientWidth), maxY = Math.max(0, board.offsetHeight - wall.clientHeight);
      pos = [Math.max(-maxX, Math.min(0, pos[0])), Math.max(-maxY, Math.min(0, pos[1]))];
      board.style.transform = `translate3d(${pos[0].toFixed(1)}px, ${pos[1].toFixed(1)}px, 0)`;
    };
    const glide = () => {
      vel = [vel[0] * 0.94, vel[1] * 0.94];
      pos = [pos[0] + vel[0], pos[1] + vel[1]];
      clampPos();
      wraf = Math.abs(vel[0]) + Math.abs(vel[1]) > 0.3 ? requestAnimationFrame(glide) : 0;
    };
    pos = [-(board.offsetWidth - wall.clientWidth) * 0.3, -(board.offsetHeight - wall.clientHeight) * 0.2];
    clampPos();
    const wdown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'mouse') e.preventDefault();
      cancelAnimationFrame(wraf);
      drag = [e.clientX, e.clientY, pos[0], pos[1], e.clientX, e.clientY];
      moved = 0;
      vel = [0, 0];
      wall.classList.add('is-held');
    };
    const wmove = (e) => {
      if (!drag) return;
      // a phone scrolls the page up and down; sideways is the wall's
      const dy = e.pointerType === 'touch' ? 0 : e.clientY - drag[1];
      pos = [drag[2] + e.clientX - drag[0], drag[3] + dy];
      vel = [e.clientX - drag[4], e.pointerType === 'touch' ? 0 : e.clientY - drag[5]];
      drag[4] = e.clientX;
      drag[5] = e.clientY;
      moved = Math.max(moved, Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]));
      clampPos();
    };
    const wup = () => {
      if (!drag) return;
      drag = null;
      wall.classList.remove('is-held');
      wraf = requestAnimationFrame(glide);
    };
    const wclick = (e) => {
      if (moved > 8) {
        e.preventDefault();
        e.stopPropagation();
      }
      moved = 0;
    };
    wall.addEventListener('pointerdown', wdown);
    window.addEventListener('pointermove', wmove);
    window.addEventListener('pointerup', wup);
    window.addEventListener('pointercancel', wup);
    wall.addEventListener('click', wclick, true);
    window.addEventListener('resize', clampPos);

    return () => {
      on = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(wraf);
      io.disconnect();
      seen.disconnect();
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerdown', at);
      wall.removeEventListener('pointerdown', wdown);
      window.removeEventListener('pointermove', wmove);
      window.removeEventListener('pointerup', wup);
      window.removeEventListener('pointercancel', wup);
      wall.removeEventListener('click', wclick, true);
      window.removeEventListener('resize', clampPos);
    };
  }, []);

  const choose = (id) => (pin.current = [id, performance.now() + 4500]);
  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };
  const now = swathi.roles.find((x) => x.id === role);
  // (a plain function, not a component: a component declared here would be rebuilt, and its images reloaded, on
  // every change of role)
  const figure = (sketch) => (
    <div className={`sw-figure${sketch ? ' sw-figure--sketch' : ''}`}>
      <img src={`${base}/samples/swathi/${sketch ? 'sketch' : 'hero'}.webp`} alt={sketch ? '' : 'Swathi'} width="660" height="725" decoding="async" fetchPriority={sketch ? 'low' : 'high'} draggable={false} />
      {!sketch && (
        <svg className="sw-doodles" viewBox="0 0 660 725" aria-hidden="true" fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {swathi.roles.map((x) => (
            <g key={x.id} className={`sw-doodle${x.id === role ? ' is-on' : ''}`}>
              {DOODLES[x.id]}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
  const tiles = [...work.slice(0, 7), { off: true }, ...work.slice(7)];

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
        <section className="sw-hero" aria-labelledby="sw-title">
          <svg className="sw-contours" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <path key={i} d={`M${-100 + i * 40} ${120 + i * 70} C ${300 + i * 30} ${-40 + i * 60}, ${700 - i * 20} ${300 + i * 50}, 1400 ${80 + i * 90}`} />
            ))}
          </svg>
          {figure(false)}
          {/* the lens: everything inside the circle is the line drawing on dark green */}
          <div className="sw-lens" aria-hidden="true">
            {figure(true)}
          </div>
          <span className="sw-ring" aria-hidden="true" />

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
            <svg className="sw-sign" viewBox="0 0 700 300" aria-hidden="true">
              <path pathLength="1" d="M60 210 C 30 120, 150 40, 170 110 S 60 250, 150 220 S 230 120, 250 170 S 220 250, 290 200 S 330 110, 340 190 S 380 240, 410 170 S 430 60, 450 190 S 520 230, 540 160 S 560 110, 590 200 S 640 180, 660 120" />
            </svg>
            <figcaption>{swathi.note.label}</figcaption>
          </figure>
        </section>

        <section className="sw-say" data-sw-in>
          <p>
            {swathi.statement.map(([plain, hot], i) => (
              <span key={i}>
                {plain}
                {hot && (
                  <>
                    {' '}
                    <em style={{ '--i': i }}>{hot}</em>
                  </>
                )}
              </span>
            ))}
          </p>
        </section>

        <section className="sw-wall" aria-labelledby="sw-wall-title">
          <div className="sw-wall__head">
            <h2 id="sw-wall-title">{swathi.wall.title}</h2>
            <p>{swathi.wall.hint}</p>
          </div>
          <div className="sw-wall__view">
            <ul className="sw-wall__board">
              {tiles.map((w, i) => {
                const [x, y, width] = SPOTS[i % SPOTS.length];
                const style = { left: x, top: y, width };
                return w.off ? (
                  <li key="off" style={style} className="sw-tile sw-tile--photo">
                    <span>{swathi.wall.offDuty}</span>
                    <img src={`${base}/samples/swathi/off-duty.jpg`} alt="Swathi on a terrace" width="640" height="853" loading="lazy" decoding="async" draggable={false} />
                  </li>
                ) : (
                  <li key={w.slug} style={style} className="sw-tile">
                    <a href={w.url} target="_blank" rel="noopener" draggable={false}>
                      <span>
                        {w.name} · {w.type}
                      </span>
                      <img src={`${base}/work/${w.slug}/desktop.jpg`} alt={`${w.name}, ${w.what.toLowerCase()}`} width="960" height="600" loading="lazy" decoding="async" draggable={false} />
                    </a>
                  </li>
                );
              })}
            </ul>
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
