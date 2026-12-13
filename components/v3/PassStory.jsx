'use client';
// /v3/: a one-screen story told with a lanyard pass (after ruslanlabs.store/motion; plan in spec-v3.md).
//
// One `step` value (0-4) drives everything: the root carries data-step, CSS places and shows each scene, and this
// file runs the only thing CSS can't: the passes hanging on their lanyards. Each pass is a point on a spring (its
// clip, where the lanyard ties on) pulled toward a resting spot; the card turns to follow its lanyard, so a drop,
// a move to a new spot or a throw all swing and settle the same way. Drag a pass anywhere and let go.
// Every step change cancels the previous step's timers, so quick taps and Back always land in a whole scene.
// Reduced motion: passes jump to their spots, scenes cross-fade. Without JavaScript the page shows every step's
// words in order (CSS: .p3:not(.p3-on)).
import { useCallback, useEffect, useRef, useState } from 'react';
import { site } from '../../data/site';
import { v3 } from '../../data/v3';

const base = process.env.NEXT_PUBLIC_BASE || '';
const LAST = v3.steps.length - 1;

// Where each pass rests at each step, as fractions of the stage (x of its clip, y of its clip) and its scale.
// null = off stage (above it, waiting to drop).
const SPOTS = {
  main: [
    { x: 0.5, y: 0.1, s: 1 },
    { x: 0.5, y: 0.1, s: 1 },
    { x: 0.15, y: 0.04, s: 0.4 },
    { x: 0.15, y: 0.04, s: 0.4 },
    { x: 0.29, y: 0.14, s: 0.66 },
  ],
  guest: [null, null, null, null, { x: 0.71, y: 0.14, s: 0.66 }],
};
// Wide screens have room to spread out: the small pass sits further in, the pair further apart.
const SPOTS_WIDE = {
  main: [
    { x: 0.5, y: 0.1, s: 1 },
    { x: 0.5, y: 0.1, s: 1 },
    { x: 0.16, y: 0.05, s: 0.46 },
    { x: 0.16, y: 0.05, s: 0.46 },
    { x: 0.32, y: 0.12, s: 0.72 },
  ],
  guest: [null, null, null, null, { x: 0.68, y: 0.12, s: 0.72 }],
};

function Barcode() {
  return <span className="p3-barcode" aria-hidden="true" />;
}

export default function PassStory() {
  const [step, setStep] = useState(0);
  const [shop, setShop] = useState('');
  const [copied, setCopied] = useState(false);
  const [slide, setSlide] = useState(0);
  const [count, setCount] = useState(v3.back.big);
  const root = useRef(null);
  const stage = useRef(null);
  const passEls = { main: useRef(null), guest: useRef(null) };
  const cordEls = { main: useRef(null), guest: useRef(null) };
  const stepRef = useRef(0);
  const sim = useRef(null);

  const go = useCallback((n) => {
    setStep((s) => {
      const next = Math.max(0, Math.min(LAST, typeof n === 'function' ? n(s) : n));
      stepRef.current = next;
      return next;
    });
  }, []);

  // ---------- The hanging passes ----------
  useEffect(() => {
    const st = stage.current;
    const el = root.current;
    if (!st || !el) return;
    el.classList.add('p3-on');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) el.classList.add('p3-motion');

    let W = 1, H = 1, cardW = 200, wide = false, top = -8; // top: the page's top edge, in stage coordinates
    const bodies = {
      main: { x: 0, y: -400, vx: 0, vy: 0, a: 0, va: 0, s: 1, drag: null, samples: [] },
      guest: { x: 0, y: -400, vx: 0, vy: 0, a: 0, va: 0, s: 0.66, drag: null, samples: [] },
    };
    const spot = (name) => {
      const t = (wide ? SPOTS_WIDE : SPOTS)[name][stepRef.current];
      if (!t) return { x: (name === 'guest' ? 0.75 : 0.5) * W, y: -H * 0.9, s: name === 'guest' ? 0.66 : 1, off: true };
      // the last step hangs two passes side by side: keep each narrower than the gap between their spots
      const pair = stepRef.current === LAST ? (0.34 * W) / cardW : Infinity;
      return { x: t.x * W, y: t.y * H, s: Math.min(t.s, pair), off: false };
    };
    const measure = () => {
      W = st.clientWidth;
      H = st.clientHeight;
      wide = W >= 640;
      top = -(st.getBoundingClientRect().top - el.getBoundingClientRect().top) - 8;
      // the card's width: as big as fits; 0.7 is its width/height
      cardW = Math.min(W * 0.62, H * 0.8 * 0.7, 420);
      st.style.setProperty('--card', `${cardW.toFixed(1)}px`);
    };
    measure();
    // Start above the stage, then drop in once the photo has decoded (or after 1.2 s regardless).
    for (const n of ['main', 'guest']) {
      const sp = spot(n);
      bodies[n].x = sp.x;
      bodies[n].y = sp.off ? sp.y : -cardW * 1.6;
      bodies[n].s = sp.s;
    }

    const draw = (name) => {
      const b = bodies[name];
      const el2 = passEls[name].current;
      const cord = cordEls[name].current;
      if (!el2 || !cord) return;
      el2.style.transform = `translate3d(${(b.x - cardW / 2).toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.a.toFixed(4)}rad) scale(${b.s.toFixed(3)})`;
      // The lanyard: from the top of the page (above the top bar, like the reference) down to the clip; it sags
      // when there's slack.
      const sp = spot(name);
      const ax = sp.x, ay = top;
      const dx = b.x - ax, dy = b.y - ay;
      const len = Math.hypot(dx, dy) || 1;
      const rest = Math.max(40, sp.y - ay);
      const slack = Math.max(0, rest - len) * 0.6;
      const mx = (ax + b.x) / 2 + (-dy / len) * slack, my = (ay + b.y) / 2 + (dx / len) * slack;
      const d = `M${ax.toFixed(1)} ${ay} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      for (const p of cord.children) p.setAttribute('d', d);
      // the strap narrows with the pass when it shrinks (scale), so a small pass doesn't hang from a thick band
      cord.style.setProperty('--strap', `${(4 + 6 * b.s).toFixed(1)}px`);
      cord.style.opacity = b.y < -cardW * 1.2 ? 0 : 1;
    };

    let raf = 0, last = 0, settledFrames = 0, started = false;
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let moving = false;
      for (const name of ['main', 'guest']) {
        const b = bodies[name];
        const sp = spot(name);
        if (b.drag) {
          moving = true;
        } else if (reduce) {
          b.x = sp.x; b.y = sp.y; b.vx = b.vy = 0; b.a = 0; b.va = 0;
        } else {
          // a soft spring toward the spot: underdamped, so it overshoots and swings a couple of times
          const k = 38, c = 6.2;
          b.vx += (-k * (b.x - sp.x) - c * b.vx) * dt;
          b.vy += (-k * (b.y - sp.y) - c * b.vy) * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        b.s += (sp.s - b.s) * Math.min(1, dt * (reduce ? 60 : 7));
        // the card turns to hang along its lanyard, and swings a little past it from the sideways speed
        const ax = sp.x, ay = top;
        const target = -Math.atan2(b.x - ax, Math.max(30, b.y - ay)) - b.vx * 0.0009;
        if (reduce) b.a = 0;
        else {
          b.va += ((target - b.a) * 70 - b.va * 9) * dt;
          b.a += b.va * dt;
        }
        if (Math.abs(b.vx) + Math.abs(b.vy) > 2 || Math.abs(b.va) > 0.01 || Math.abs(b.s - sp.s) > 0.002 || Math.hypot(b.x - sp.x, b.y - sp.y) > 0.5) moving = true;
        draw(name);
      }
      settledFrames = moving ? 0 : settledFrames + 1;
      if (settledFrames < 20) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!started) return;
      if (!raf) {
        last = performance.now();
        settledFrames = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    sim.current = { kick };
    ['main', 'guest'].forEach(draw);

    const img = el.querySelector('.p3-photo');
    const begin = () => {
      if (started) return;
      started = true;
      el.classList.add('p3-ready');
      kick();
    };
    const timeout = setTimeout(begin, 1200);
    if (img) (img.decode ? img.decode() : Promise.resolve()).then(begin, begin);
    else begin();

    // Drag and throw: the pass follows the finger; on release it keeps the throw and swings back home.
    const offs = [];
    for (const name of ['main', 'guest']) {
      const el2 = passEls[name].current;
      if (!el2) continue;
      const b = bodies[name];
      const local = (e) => {
        const r = st.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const down = (e) => {
        if (reduce) return;
        const p = local(e);
        b.drag = { id: e.pointerId, dx: b.x - p.x, dy: b.y - p.y };
        b.samples = [];
        el2.setPointerCapture?.(e.pointerId);
        el2.classList.add('is-held');
        kick();
      };
      const move = (e) => {
        if (!b.drag || e.pointerId !== b.drag.id) return;
        const p = local(e);
        b.x = p.x + b.drag.dx;
        b.y = p.y + b.drag.dy;
        const now = performance.now();
        b.samples.push({ t: now, x: b.x, y: b.y });
        while (b.samples.length > 2 && now - b.samples[0].t > 90) b.samples.shift();
        draw(name);
      };
      const up = (e) => {
        if (!b.drag || e.pointerId !== b.drag.id) return;
        const s = b.samples;
        if (s.length > 1) {
          const dtS = Math.max(0.008, (s[s.length - 1].t - s[0].t) / 1000);
          b.vx = Math.max(-2600, Math.min(2600, (s[s.length - 1].x - s[0].x) / dtS));
          b.vy = Math.max(-2600, Math.min(2600, (s[s.length - 1].y - s[0].y) / dtS));
        }
        b.drag = null;
        el2.classList.remove('is-held');
        kick();
      };
      el2.addEventListener('pointerdown', down);
      el2.addEventListener('pointermove', move);
      el2.addEventListener('pointerup', up);
      el2.addEventListener('pointercancel', up);
      offs.push(() => {
        el2.removeEventListener('pointerdown', down);
        el2.removeEventListener('pointermove', move);
        el2.removeEventListener('pointerup', up);
        el2.removeEventListener('pointercancel', up);
      });
    }

    const ro = new ResizeObserver(() => {
      measure();
      ['main', 'guest'].forEach(draw);
      kick();
    });
    ro.observe(st);

    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(raf);
      ro.disconnect();
      offs.forEach((f) => f());
      sim.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each step change: wake the passes (they swing to their new spots), and run that step's own timers.
  useEffect(() => {
    stepRef.current = step;
    sim.current?.kick();
    setCopied(false);
    const timers = [];
    let raf = 0;
    if (step === 1 && window.matchMedia('(prefers-reduced-motion: reduce)').matches) setCount(v3.back.big);
    else if (step === 1) {
      // the back counts up to its number (100+)
      const end = parseInt(v3.back.big, 10);
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0 - 450) / 900);
        setCount(p <= 0 ? '0' : p < 1 ? String(Math.round(end * (1 - Math.pow(1 - p, 3)))) : v3.back.big);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    if (step === 2) {
      // the screen runs through the spaces
      setSlide(0);
      timers.push(setInterval(() => setSlide((i) => (i + 1) % v3.slides.length), 2600));
    }
    return () => {
      timers.forEach(clearInterval);
      cancelAnimationFrame(raf);
    };
  }, [step]);

  // Keyboard: → next, ← back (not while typing in the field).
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') go((s) => s + 1);
      if (e.key === 'ArrowLeft') go((s) => s - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const s = v3.steps[step];
  const work = v3.slides[slide];
  const msg = v3.message(shop.trim());
  const onMessage = () => {
    try {
      navigator.clipboard?.writeText(msg).then(() => setCopied(true), () => {});
    } catch {}
  };

  return (
    <div className="p3" data-step={step} ref={root}>
      <header className="p3-top">
        <a className="p3-brand" href={`${base}/samples/`} aria-label={`${v3.brand}, a made-up brand: back to all samples`}>
          {v3.brand}<i aria-hidden="true" />
        </a>
        <div className="p3-nav">
          {step > 0 && (
            <button type="button" className="p3-back" onClick={() => go((n) => n - 1)}>
              ‹ Back
            </button>
          )}
          {step < LAST && (
            <span className="p3-count" aria-label={`Step ${step + 1} of ${LAST}`}>
              {step + 1} / {LAST}
            </span>
          )}
        </div>
      </header>

      <div className="p3-stage" ref={stage} aria-hidden="true">
        <svg className="p3-cords">
          {/* each lanyard: the strap, and its stitching on top */}
          <g ref={cordEls.main}>
            <path className="p3-cord" />
            <path className="p3-cord__stitch" />
          </g>
          <g ref={cordEls.guest}>
            <path className="p3-cord" />
            <path className="p3-cord__stitch" />
          </g>
        </svg>

        {/* The tag and the screen (step 3) */}
        <div className="p3-tag">
          <span className="p3-tag__string" />
          <span className="p3-tag__body">
            <small>{v3.tag.small}</small>
            <b>{v3.tag.big}</b>
          </span>
        </div>
        <div className="p3-screen">
          {/* drawings of a made-up place: nothing to open, so this is not a link */}
          <div className="p3-screen__glass">
            {v3.slides.map((w, i) => (
              <img
                key={w.slug}
                className={i === slide ? 'is-on' : ''}
                src={step >= 1 ? `${base}/samples/pass/${w.slug}.svg` : undefined}
                alt=""
                width="960"
                height="600"
                decoding="async"
              />
            ))}
            <span className="p3-shutter">
              <span />
            </span>
          </div>
          <span className="p3-screen__stand" />
          <span className="p3-screen__cap">
            <b>{work.name}</b> · {work.type}
          </span>
        </div>

        {/* The printer and its tickets (step 4) */}
        <div className="p3-printer">
          <span className="p3-printer__body">
            <i />
          </span>
          <div className="p3-tickets">
            {v3.tickets.map((t, i) => (
              <div className={`p3-ticket p3-ticket--${t.tone}`} style={{ '--t': i }} key={t.title}>
                <Barcode />
                <b>{t.title}</b>
                <small>{t.sub}</small>
              </div>
            ))}
          </div>
        </div>

        {/* The member's pass: front and back */}
        <div className="p3-pass" ref={passEls.main}>
          <div className="p3-turn">
            <div className="p3-face p3-face--front">
              <span className="p3-face__top">
                <b>{v3.brand}</b>
                <small>Pass</small>
              </span>
              <img className="p3-photo" src={`${base}${v3.person.photo}`} alt="" width="800" height="1000" decoding="async" fetchPriority="high" />
              <span className="p3-face__name">{v3.person.hello}</span>
              <span className="p3-face__row">
                <small>{v3.person.role}</small>
                <Barcode />
              </span>
            </div>
            <div className="p3-face p3-face--back">
              <span className="p3-face__top">
                <b>{v3.brand}</b>
                <small>{v3.back.years}</small>
              </span>
              <span className="p3-big">{count}</span>
              <span className="p3-big__label">{v3.back.label}</span>
              <span className="p3-face__note">{v3.back.note}</span>
            </div>
          </div>
        </div>

        {/* The guest pass (step 5) */}
        <div className="p3-pass p3-pass--guest" ref={passEls.guest}>
          <div className="p3-turn">
            <div className="p3-face p3-face--front">
              <span className="p3-face__top">
                <b>{v3.brand}</b>
                <small>Pass</small>
              </span>
              <span className="p3-at">@</span>
              <span className="p3-face__name p3-face__name--guest">{shop.trim() || 'Your shop'}</span>
              <span className="p3-face__row">
                <small>Guest</small>
                <Barcode />
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="p3-copy">
        <h1 className="p3-sr">{v3.brand}</h1>
        {/* With JavaScript: the current step. Without: every step in order (see .p3:not(.p3-on)). */}
        <div className="p3-now" aria-live="polite" key={step}>
          <h2 className="p3-title">{s.title}</h2>
          <p className="p3-line">{s.line}</p>
        </div>
        {step === LAST ? (
          <div className="p3-form">
            <label className="p3-field">
              <span className="p3-sr">{s.field}</span>
              <input type="text" value={shop} onChange={(e) => setShop(e.target.value.slice(0, 40))} placeholder={s.field} autoComplete="organization" />
            </label>
            <a className="p3-btn" href={site.contact.href} target="_blank" rel="noopener" onClick={onMessage}>
              {s.cta}
            </a>
            <p className="p3-note" role="status">
              {copied ? s.copied : ' '}
            </p>
          </div>
        ) : (
          <button type="button" className="p3-btn" onClick={() => go((n) => n + 1)}>
            {s.cta}
          </button>
        )}
        <ol className="p3-dots" aria-hidden="true">
          {v3.steps.map((_, i) => (
            <li key={i} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} />
          ))}
        </ol>
        <div className="p3-all">
          {v3.steps.map((x) => (
            <section key={x.title}>
              <h2>{x.title}</h2>
              <p>{x.line}</p>
            </section>
          ))}
          <a className="p3-btn" href={site.contact.href} target="_blank" rel="noopener">
            {v3.steps[LAST].cta}
          </a>
        </div>
      </div>
    </div>
  );
}
