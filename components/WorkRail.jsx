'use client';
// The live sites hang from one rail and drift past, endlessly and smoothly.
//
// How the endless drift works without fighting a finger: the row is an ordinary horizontal scroller (so a swipe
// or a trackpad feels native), and the drift is a transform on the track inside it, which moves by sub-pixels and
// never janks. The track holds the list twice; whenever the visible spot passes one full list, the transform jumps
// back by exactly one list, which looks identical. A hover, a touch, a swipe or keyboard focus eases the drift to a
// stop; it eases back two seconds after. While the row sits still, the scroll position is quietly moved to the
// middle of the track so a swipe works in both directions.
//
// Reduced motion or no JavaScript: one plain list that swipes and snaps, nothing moves on its own.
import { useEffect, useRef, useState } from 'react';

function Job({ w, base, i, copy }) {
  return (
    <li className="job" style={{ '--d': copy ? 5 : Math.min(i, 5), '--k': i % 4 }} aria-hidden={copy || undefined}>
      <span className="job__cord" aria-hidden="true" />
      <div className="job__hang">
        <a className="job__card" href={w.url} target="_blank" rel="noopener" tabIndex={copy ? -1 : undefined}>
          <span className="job__shots">
            <img
              className="job__desk"
              src={`${base}/work/${w.slug}/desktop.jpg`}
              alt={copy ? '' : `${w.name} on a desktop screen`}
              width="960"
              height="600"
              loading="lazy"
              decoding="async"
            />
            <img
              className="job__phone"
              src={`${base}/work/${w.slug}/phone.jpg`}
              alt={copy ? '' : `${w.name} on a phone`}
              width="360"
              height="779"
              loading="lazy"
              decoding="async"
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
    const items = tr.children;
    let period = 1;
    const measure = () => {
      period = items[work.length].offsetLeft - items[0].offsetLeft || 1;
    };
    measure();

    const SPEED = window.innerWidth < 700 ? 30 : 42; // px per second
    let drift = 0, v = SPEED, held = 0, resumeAt = 0, raf = 0, last = 0, visible = false, ours = false, idleT = 0;

    const place = () => {
      let pos = sc.scrollLeft + drift;
      while (pos >= period) {
        drift -= period;
        pos -= period;
      }
      while (pos < 0) {
        drift += period;
        pos += period;
      }
      tr.style.transform = `translate3d(${-drift}px,0,0)`;
    };
    // While nothing touches the row: move the real scroll position near the middle, so swipes work both ways.
    const rebase = () => {
      if (held) return;
      const pos = sc.scrollLeft + drift;
      const max = sc.scrollWidth - sc.clientWidth;
      const target = pos + period <= max ? pos + period : pos;
      if (Math.abs(target - sc.scrollLeft) < 1) return;
      ours = true;
      sc.scrollLeft = target;
      drift = pos - sc.scrollLeft;
      place();
    };

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const want = held || now < resumeAt ? 0 : SPEED;
      v += (want - v) * Math.min(1, dt * 3.5); // ease to a stop and back, never a jerk
      drift += v * dt;
      place();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const hold = () => {
      held++;
    };
    const release = (wait) => () => {
      held = Math.max(0, held - 1);
      resumeAt = performance.now() + wait;
    };
    const onScroll = () => {
      if (ours) {
        ours = false;
        return;
      }
      resumeAt = performance.now() + 2000;
      place();
      clearTimeout(idleT);
      idleT = setTimeout(rebase, 700);
    };
    const enter = (e) => e.pointerType === 'mouse' && hold();
    const leave = (e) => e.pointerType === 'mouse' && release(600)();
    const tStart = hold;
    const tEnd = release(2000);
    const fIn = hold;
    const fOut = release(600);
    sc.addEventListener('pointerenter', enter);
    sc.addEventListener('pointerleave', leave);
    sc.addEventListener('touchstart', tStart, { passive: true });
    sc.addEventListener('touchend', tEnd);
    sc.addEventListener('touchcancel', tEnd);
    sc.addEventListener('focusin', fIn);
    sc.addEventListener('focusout', fOut);
    sc.addEventListener('scroll', onScroll, { passive: true });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(sc);
    const ro = new ResizeObserver(() => {
      measure();
      place();
    });
    ro.observe(tr);
    const onVis = () => start();
    document.addEventListener('visibilitychange', onVis);
    rebase();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idleT);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      sc.removeEventListener('pointerenter', enter);
      sc.removeEventListener('pointerleave', leave);
      sc.removeEventListener('touchstart', tStart);
      sc.removeEventListener('touchend', tEnd);
      sc.removeEventListener('touchcancel', tEnd);
      sc.removeEventListener('focusin', fIn);
      sc.removeEventListener('focusout', fOut);
      sc.removeEventListener('scroll', onScroll);
      sc.classList.remove('is-drifting');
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
