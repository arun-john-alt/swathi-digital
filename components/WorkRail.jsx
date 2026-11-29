'use client';
// The live sites hang from one rail and drift past, endlessly.
//
// One motion model drives everything (owner, 30 Nov 2026: touching the row "feels not so smooth"; before, the
// browser's own scrolling, a drift on top of it and a re-centring jump fought each other). The row is a position
// and a velocity:
// - left alone it drifts slowly;
// - a finger or mouse drags it 1:1 (the page still scrolls up and down: touch-action pan-y);
// - let go and it keeps the throw, glides, and eases back into the drift, in whichever direction you threw it,
//   never stopping dead;
// - a trackpad's sideways scroll moves it; a hover (mouse) eases it to a stop; tabbing to a card brings it into view.
// The track holds the list twice and the position wraps by one list, which looks identical, so it never ends.
// The cards lean on their cords with the speed (--lean on the track), like things that hang.
//
// Reduced motion or no JavaScript: one plain list that swipes and snaps natively, nothing moves on its own.
import { useEffect, useRef, useState } from 'react';

function Job({ w, base, i, copy }) {
  return (
    <li className="job" style={{ '--d': copy ? 5 : Math.min(i, 5), '--k': i % 4 }} aria-hidden={copy || undefined}>
      <span className="job__cord" aria-hidden="true" />
      <div className="job__hang">
        <a className="job__card" href={w.url} target="_blank" rel="noopener" tabIndex={copy ? -1 : undefined} draggable={false}>
          <span className="job__shots">
            <img
              className="job__desk"
              src={`${base}/work/${w.slug}/desktop.jpg`}
              alt={copy ? '' : `${w.name} on a desktop screen`}
              width="960"
              height="600"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
            <img
              className="job__phone"
              src={`${base}/work/${w.slug}/phone.jpg`}
              alt={copy ? '' : `${w.name} on a phone`}
              width="360"
              height="779"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </span>
          <span className="job__meta">
            <span className="job__type">{w.type}</span>
            <span className="job__name">{w.name}</span>
            <span className="job__what">{w.what}</span>
          </span>
        </a>
      </div>
    </li>
  );
}

export default function WorkRail({ work, base }) {
  const row = useRef(null);
  const track = useRef(null);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setLoop(true);
  }, []);

  useEffect(() => {
    if (!loop) return;
    const sc = row.current;
    const tr = track.current;
    sc.classList.add('is-drifting');
    sc.scrollLeft = 0;
    const items = tr.children;
    let period = 1;
    const measure = () => {
      period = items[work.length].offsetLeft - items[0].offsetLeft || 1;
    };
    measure();

    const SPEED = window.innerWidth < 700 ? 34 : 44; // drift, px per second
    let x = 0; // how far along the track (px)
    let v = SPEED; // px per second
    let dir = 1; // drift direction: the way it was last thrown
    let hover = false;
    let aim = null; // a position to glide to (keyboard focus)
    let lean = 0, leanV = 0, leanShown = 0;
    let raf = 0, last = 0, visible = false;

    // Pointer: press holds it, a sideways move past a few px becomes a drag, release throws.
    let down = null; // { id, x0, y0, startX, dragging, samples }
    let swallowClick = false;

    const wrap = (n) => ((n % period) + period) % period;
    const render = () => {
      tr.style.transform = `translate3d(${(-wrap(x)).toFixed(2)}px,0,0)`;
      if (Math.abs(lean - leanShown) > 0.02) {
        leanShown = lean;
        tr.style.setProperty('--lean', `${lean.toFixed(2)}deg`);
      }
    };

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (down && down.dragging) {
        // x follows the finger in pointermove; v is measured there.
      } else if (aim !== null) {
        const step = (aim - x) * Math.min(1, dt * 7);
        x += step;
        v = step / (dt || 0.016);
        if (Math.abs(aim - x) < 0.5) aim = null;
      } else {
        // Ease toward the drift (or toward rest while pressed or hovered): a throw glides out smoothly.
        const want = down || hover ? 0 : SPEED * dir;
        const k = down ? 9 : Math.abs(v) > SPEED * 1.5 ? 1.6 : 2.6;
        v += (want - v) * (1 - Math.exp(-dt * k));
        x += v * dt;
      }
      // Lean against the motion, on a soft spring, so the cards swing a little when thrown.
      const target = Math.max(-7, Math.min(7, -v * 0.0045));
      leanV += ((target - lean) * 90 - leanV * 12) * dt;
      lean += leanV * dt;
      render();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const onDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      down = { id: e.pointerId, x0: e.clientX, y0: e.clientY, startX: x, dragging: false, samples: [] };
      aim = null;
      swallowClick = false;
    };
    const onMove = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x0;
      const dy = e.clientY - down.y0;
      if (!down.dragging) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        down.dragging = true;
        down.x0 = e.clientX; // start from here, so the row doesn't jump by the threshold
        down.startX = x;
        sc.setPointerCapture?.(e.pointerId);
        sc.classList.add('is-grabbing');
      }
      x = down.startX - (e.clientX - down.x0);
      const now = performance.now();
      down.samples.push({ t: now, x });
      while (down.samples.length > 2 && now - down.samples[0].t > 90) down.samples.shift();
      const s = down.samples;
      if (s.length > 1) v = (s[s.length - 1].x - s[0].x) / Math.max(0.008, (s[s.length - 1].t - s[0].t) / 1000);
    };
    const onUp = (e) => {
      if (!down || e.pointerId !== down.id) return;
      if (down.dragging) {
        swallowClick = true; // a drag that ends on a card is not a click on it
        const s = down.samples;
        const age = s.length ? performance.now() - s[s.length - 1].t : 999;
        v = age > 110 ? 0 : Math.max(-3200, Math.min(3200, v)); // held still before letting go: no throw
        if (Math.abs(v) > SPEED * 2) dir = Math.sign(v);
        sc.classList.remove('is-grabbing');
      }
      down = null;
    };
    const onCancel = (e) => {
      // The browser took the gesture (an up-down scroll of the page): just let go.
      if (down && e.pointerId === down.id) {
        sc.classList.remove('is-grabbing');
        down = null;
      }
    };
    const onClick = (e) => {
      if (swallowClick) {
        e.preventDefault();
        e.stopPropagation();
        swallowClick = false;
      }
    };
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical: the page scrolls as usual
      e.preventDefault();
      aim = null;
      x += e.deltaX;
      v = e.deltaX * 30;
      if (Math.abs(e.deltaX) > 2) dir = Math.sign(e.deltaX);
    };
    const onEnter = (e) => {
      if (e.pointerType === 'mouse') hover = true;
    };
    const onLeave = (e) => {
      if (e.pointerType === 'mouse') hover = false;
    };
    // Keyboard: bring the focused card fully into view (the browser can't scroll a transformed track for us).
    const onFocus = (e) => {
      const li = e.target.closest('.job');
      if (!li) return;
      sc.scrollLeft = 0; // focusing can nudge the clipped row; keep it at its origin
      const pad = parseFloat(getComputedStyle(sc).paddingLeft) || 20;
      const left = li.offsetLeft - wrap(x);
      const right = left + li.offsetWidth;
      if (left < pad) aim = x + left - pad;
      else if (right > sc.clientWidth - pad) aim = x + right - sc.clientWidth + pad;
      hover = true; // hold still while a card has focus
    };
    const onBlur = () => {
      hover = false;
    };
    const noDrag = (e) => e.preventDefault();

    sc.addEventListener('pointerdown', onDown);
    sc.addEventListener('pointermove', onMove);
    sc.addEventListener('pointerup', onUp);
    sc.addEventListener('pointercancel', onCancel);
    sc.addEventListener('click', onClick, true);
    sc.addEventListener('wheel', onWheel, { passive: false });
    sc.addEventListener('pointerenter', onEnter);
    sc.addEventListener('pointerleave', onLeave);
    sc.addEventListener('focusin', onFocus);
    sc.addEventListener('focusout', onBlur);
    sc.addEventListener('dragstart', noDrag);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(sc);
    const ro = new ResizeObserver(() => {
      measure();
      render();
    });
    ro.observe(tr);
    const onVis = () => start();
    document.addEventListener('visibilitychange', onVis);
    render();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      sc.removeEventListener('pointerdown', onDown);
      sc.removeEventListener('pointermove', onMove);
      sc.removeEventListener('pointerup', onUp);
      sc.removeEventListener('pointercancel', onCancel);
      sc.removeEventListener('click', onClick, true);
      sc.removeEventListener('wheel', onWheel);
      sc.removeEventListener('pointerenter', onEnter);
      sc.removeEventListener('pointerleave', onLeave);
      sc.removeEventListener('focusin', onFocus);
      sc.removeEventListener('focusout', onBlur);
      sc.removeEventListener('dragstart', noDrag);
      sc.classList.remove('is-drifting', 'is-grabbing');
      tr.style.transform = '';
    };
  }, [loop, work.length]);

  return (
    <div className="rail" data-enter data-sway>
      <div className="work-row" ref={row}>
        <ul className="work-track" ref={track}>
          {work.map((w, i) => (
            <Job key={w.slug} w={w} base={base} i={i} />
          ))}
          {loop && work.map((w, i) => <Job key={`${w.slug}-copy`} w={w} base={base} i={i} copy />)}
        </ul>
      </div>
    </div>
  );
}
