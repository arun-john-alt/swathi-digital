'use client';
// The pendulum hero. A weight on a long cord swings across the screen; the cord's line splits the screen in two.
// Right of the cord the question shows (ink on orange), left of it the answer (cream). Each time the weight comes
// back from the right, the question changes. The swing is a pure function of time (plus a spring offset when the
// visitor drags and flings the weight), so ?t=<ms> in the address freezes it at any moment for checks.
// Without JavaScript, or with reduced motion, the question and the answer simply sit one above the other.
import { useEffect, useRef } from 'react';
import LogoMark from './LogoMark';

// Seconds per full swing on a wide screen. Narrower screens swing faster: there the weight can only travel a short
// way before it hits the edge, so at the desktop tempo it looked lazy (owner, 30 Nov 2026). A real pendulum does the
// same, a shorter cord swings quicker. Never below ~2.25 s, so each question still has time to be read.
const PERIOD = 3.4;
const periodFor = (w) => PERIOD * Math.min(1, Math.max(0.66, Math.pow(w / 1440, 0.36)));

export default function Pendulum({ questions, answer, mark, as: Heading = 'h1', compact = false, children }) {
  const root = useRef(null);
  const qText = useRef(null);
  const aText = useRef(null);
  const qLayer = useRef(null);
  const aLayer = useRef(null);
  const tile = useRef(null);
  const shadow = useRef(null);
  const grab = useRef(null);
  const cordLine = useRef(null);
  const cordDot = useRef(null);
  const cordSvg = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frozen = new URLSearchParams(location.search).get('t');

    let W = 0, H = 0, phone = false, S = 80, P = 0, L = 1, A = 0.3, shrink = 1, period = PERIOD;
    let idx = 0;

    // Bounds of every phrase (and the answer) as laid out now, relative to the section.
    const measure = () => {
      const box = el.getBoundingClientRect();
      const r = document.createRange();
      let l = 1e9, rt = -1e9, t = 1e9, b = -1e9;
      const take = (node) => {
        r.selectNodeContents(node);
        const q = r.getBoundingClientRect();
        l = Math.min(l, q.left - box.left);
        rt = Math.max(rt, q.right - box.left);
        t = Math.min(t, q.top - box.top);
        b = Math.max(b, q.bottom - box.top);
      };
      const keep = qText.current.textContent;
      for (const q of questions) {
        qText.current.textContent = q.text;
        take(qText.current);
      }
      qText.current.textContent = keep;
      take(aText.current);
      return { l, r: rt, t, b };
    };

    // Size the weight, place the pivot above the screen, and pick a cord length and swing wide enough to sweep the
    // whole headline while the weight stays on screen. If it can't, the type shrinks a little and we try again.
    const layout = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      phone = W < 700;
      S = Math.min(phone ? Math.min(0.18 * W, 76) : Math.min(Math.max(0.075 * W, 84), 136), 0.15 * H) * (compact ? 0.8 : 1);
      // A shorter cord on phones than before (2H): a steeper swing, so the weight tilts and travels visibly.
      P = -H * (phone ? 2 : 1.1);
      period = periodFor(W);
      cordSvg.current.setAttribute('viewBox', `0 0 ${W} ${H}`);
      shrink = 1;
      el.style.setProperty('--shrink', '1');
      let b = measure();
      for (let i = 0; i < 6; i++) {
        L = b.b + 1.05 * S - P;
        const need = Math.atan((Math.max(W / 2 - b.l, b.r - W / 2) + (phone ? 12 : 26)) / (b.t - P));
        // The weight (and its ring) stays fully on screen at the end of each swing.
        const room = Math.asin(Math.min(0.98, (W / 2 - S * (phone ? 0.85 : 0.9)) / L));
        A = Math.min(need, room);
        if (need <= room) break;
        shrink = Math.max(0.5, shrink * Math.max(0.6, Math.tan(room) / Math.tan(need)) * 0.99);
        el.style.setProperty('--shrink', String(shrink));
        b = measure();
      }
    };

    // The part of the screen on one side of the cord, as a clip-path polygon.
    const half = (px, py, dx, dy, right) => {
      const corners = [[0, 0], [W, 0], [W, H], [0, H]];
      const side = (x, y) => (dx * (y - py) - dy * (x - px)) * (right ? -1 : 1);
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const [x1, y1] = corners[i];
        const [x2, y2] = corners[(i + 1) % 4];
        const s1 = side(x1, y1), s2 = side(x2, y2);
        if (s1 >= 0) pts.push([x1, y1]);
        if (s1 >= 0 !== s2 >= 0) {
          const k = s1 / (s1 - s2);
          pts.push([x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]);
        }
      }
      return pts.length ? `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)';
    };

    // The desktop 3D weight, once it has loaded (see tile3d.js); until then, and on phones, the CSS tile shows.
    let t3d = null, lastAngle = 0, lastVel = 0;

    const draw = (angle, vel = 0) => {
      lastAngle = angle;
      lastVel = vel;
      const px = W / 2;
      // The ring on top of the weight, where the cord ties on.
      const rx = px + Math.sin(angle) * (L - S * 0.62);
      const ry = P + Math.cos(angle) * (L - S * 0.62);
      // On narrow screens the cord can only lean a few degrees, so the weight swings on its ring a little more than
      // the cord does: it reads as a lively swing instead of a slow drift.
      const tilt = angle * (W < 1000 ? 2.6 : 1);
      const cx = rx + Math.sin(tilt) * S * 0.62;
      const cy = ry + Math.cos(tilt) * S * 0.62;
      angle = tilt;
      const len = Math.hypot(rx - px, ry - P) || 1;
      const dx = (rx - px) / len, dy = (ry - P) / len;
      qLayer.current.style.clipPath = half(px, P, dx, dy, true);
      aLayer.current.style.clipPath = half(px, P, dx, dy, false);
      cordLine.current.setAttribute('x1', px);
      cordLine.current.setAttribute('y1', P);
      cordLine.current.setAttribute('x2', rx);
      cordLine.current.setAttribute('y2', ry);
      cordDot.current.setAttribute('cx', rx);
      cordDot.current.setAttribute('cy', ry);
      const t = `translate(${cx - S / 2}px, ${cy - S / 2}px) rotate(${-angle}rad)`;
      tile.current.style.width = tile.current.style.height = `${S}px`;
      tile.current.style.transform = t;
      // The logo's own little dot lags behind the weight's swing, like a pendulum on a pendulum.
      tile.current.style.setProperty('--dot', `${Math.max(-24, Math.min(24, -vel * 22)).toFixed(1)}deg`);
      shadow.current.style.width = shadow.current.style.height = `${S}px`;
      shadow.current.style.transform = `translate(${cx - S / 2 + S * 0.18}px, ${cy - S / 2 + S * 0.3}px) rotate(${-angle}rad)`;
      grab.current.style.width = grab.current.style.height = `${S * 1.5}px`;
      grab.current.style.transform = `translate(${cx - S * 0.75}px, ${cy - S * 0.75}px)`;
      if (t3d) {
        const box = S * 1.6; // matches VIEW in tile3d.js: the tile is S wide inside a 1.6 S canvas
        t3d.canvas.style.width = t3d.canvas.style.height = `${box}px`;
        t3d.canvas.style.transform = `translate(${cx - box / 2}px, ${cy - box / 2}px)`;
        t3d.render(box, angle, vel);
      }
    };

    // Desktop with a mouse only, so three.js never reaches a phone. It starts at once: the loading screen
    // (Loader.jsx) covers the page while the 3D weight builds, and lifts when this says it's done ('sd:tile3d').
    let cancelled = false;
    let told = false;
    const tileDone = () => {
      if (told) return;
      told = true;
      window.__sdTile3d = (window.__sdTile3d || 0) + 1; // one per pendulum on the page
      window.dispatchEvent(new Event('sd:tile3d'));
    };
    const load3d = () => {
      import('./tile3d')
        .then((m) => m.mountTile3D(el))
        .then((t) => {
          if (cancelled) return t.dispose();
          t3d = t;
          draw(lastAngle, lastVel); // the first frame compiles the shaders: the slow part, done under the cover
          tileDone();
        })
        .catch(tileDone); // no WebGL: the CSS tile simply stays
    };
    const stop3d = () => {
      cancelled = true;
      t3d?.dispose();
      t3d = null;
    };

    layout();

    if (reduce) {
      el.classList.add('pd-static');
      draw(0);
      return;
    }

    el.classList.add('pd-on');
    layout();

    // Only the hero's weight is 3D: each one costs a WebGL build, and the closing pendulum reads fine as the CSS tile.
    if (!compact && window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) load3d();

    if (frozen !== null) {
      const t = Number(frozen) / 1000;
      draw(A * Math.sin((2 * Math.PI * t) / period));
      return stop3d;
    }

    // Drag and fling: the pointer sets the angle; on release the spring carries the fling back into the swing.
    let phase = 0, off = 0, offV = 0, angle = 0, dir = 1, drag = null;
    let samples = [];
    const pointer = (e) => {
      const box = el.getBoundingClientRect();
      return Math.atan2(e.clientX - box.left - W / 2, e.clientY - box.top - P);
    };
    const down = (e) => {
      drag = { theta: angle };
      samples = [];
      grab.current.setPointerCapture(e.pointerId);
      el.classList.add('pd-grabbing');
    };
    const move = (e) => {
      if (!drag) return;
      drag.theta = pointer(e);
      samples.push({ t: performance.now(), a: drag.theta });
      if (samples.length > 6) samples.shift();
    };
    const up = () => {
      if (!drag) return;
      const n = samples.length;
      const v = n > 1 ? (samples[n - 1].a - samples[0].a) / Math.max(0.016, (samples[n - 1].t - samples[0].t) / 1000) : 0;
      drag = null;
      offV = Math.max(-6, Math.min(6, v));
      el.classList.remove('pd-grabbing');
    };
    const g = grab.current;
    g.addEventListener('pointerdown', down);
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);

    let raf = 0, last = performance.now(), visible = true;
    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      phase += (2 * Math.PI * dt) / period;
      const base = A * Math.sin(phase);
      if (drag) {
        off = drag.theta - base;
        offV = 0;
      } else {
        offV += (-7 * off - 1.1 * offV) * dt;
        off += offV * dt;
      }
      const prev = angle;
      angle = Math.max(-1.2, Math.min(1.2, base + off));
      const d = Math.sign(angle - prev);
      // Back from the right: the question is hidden right now, so change it.
      if (d < 0 && dir > 0 && angle > 0.55 * A && !drag && questions.length > 1) {
        idx = (idx + 1) % questions.length;
        qText.current.textContent = questions[idx].text;
      }
      if (d) dir = d;
      draw(angle, dt ? (angle - prev) / dt : 0);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(el);
    const onVis = () => start();
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => layout());
    ro.observe(el);
    document.fonts?.ready.then(() => layout());
    start();

    return () => {
      stop3d();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      g.removeEventListener('pointerdown', down);
      g.removeEventListener('pointermove', move);
      g.removeEventListener('pointerup', up);
      g.removeEventListener('pointercancel', up);
    };
  }, [questions, answer, mark, compact]);

  return (
    <section ref={root} className={`pd${compact ? ' pd--compact' : ''}`}>
      <div className="pd-glow" aria-hidden="true" />
      <Heading className="sr-only">
        {questions.map((q) => q.text).join(' ')} {answer}
      </Heading>
      <div className="pd-stage" aria-hidden="true">
        <p ref={qLayer} className="pd-line pd-q">
          <span ref={qText}>{questions[0].text}</span>
        </p>
        <p ref={aLayer} className="pd-line pd-a">
          <span ref={aText}>{answer}</span>
        </p>
      </div>
      <div ref={shadow} className="pd-shadow" aria-hidden="true" />
      <svg ref={cordSvg} className="pd-cord" aria-hidden="true">
        <line ref={cordLine} />
        <circle ref={cordDot} r="3.4" />
      </svg>
      <div ref={tile} className="pd-tile" aria-hidden="true">
        <LogoMark className="pd-mark" />
      </div>
      <span ref={grab} className="pd-grab" aria-hidden="true" />
      {children}
    </section>
  );
}
