'use client';
// The live scenes on the sample cards (home page and /samples/). Each one does, in small, what its sample does,
// so the card itself shows the idea (owner, 14 Dec 2026):
//  - pendulum: the weight swings across and wipes the question into the answer exactly where it passes, then a
//    new question on the way back;
//  - pass: the card hangs on its lanyard and can be pulled; let go and it bounces back. It gives itself a tug
//    every few seconds, so a phone shows the bounce without anyone touching it.
// Without JavaScript, or with reduced motion, each scene is a still picture (styles: "Live scenes" in home.css).
// The loops run only while the card is on screen.
import { useEffect, useRef } from 'react';
import { Sticker } from '../samples/HamperPlay';
import { Head, INK, OUTFITS } from '../samples/Wardrobe';
import { HATS, HEAD } from '../samples/SwathiAll';

const QUESTIONS = ['Tap leaking?', 'Fan stopped?', 'Door stuck?', 'Walls need paint?'];
const ANSWER = 'We got you.';
const SWING = 46; // degrees each side
const PERIOD = 5200; // ms for there and back

function useOnScreen(ref, run) {
  // run(isOn) starts or stops the loop as the card enters or leaves the screen
  useEffect(() => {
    const el = ref.current;
    if (!el || !run || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = run(el);
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [ref, run]);
}

function runPendulum(el) {
  const arm = el.querySelector('.lq-scene__arm');
  const q = el.querySelector('.lq-scene__q');
  const a = el.querySelector('.lq-scene__a');
  let raf = 0, n = 0, lastSide = 1;
  const t0 = performance.now();
  el.classList.add('is-live');
  const tick = (now) => {
    const ph = ((now - t0) % PERIOD) / PERIOD; // 0..1
    const s = Math.cos(ph * Math.PI * 2); // 1 = far left, -1 = far right
    const deg = s * SWING;
    arm.style.transform = `rotate(${deg.toFixed(2)}deg)`;
    // where the weight is, as a share of the card's width
    const w = el.clientWidth, len = arm.offsetHeight;
    const x = 0.5 - (Math.sin((deg * Math.PI) / 180) * len) / w;
    const goingRight = ph < 0.5;
    // The weight is the edge between the two: the answer to its left, a question to its right. Going right it
    // leaves the answer behind it; coming back it leaves the next question.
    const cut = Math.max(0, Math.min(1, x)) * 100;
    a.style.clipPath = `inset(0 ${(100 - cut).toFixed(2)}% 0 0)`;
    q.style.clipPath = `inset(0 0 0 ${cut.toFixed(2)}%)`;
    const side = goingRight ? 1 : -1;
    if (side !== lastSide) {
      // at the far right the question is fully covered: change it for the trip back
      if (side === -1) {
        n = (n + 1) % QUESTIONS.length;
        q.textContent = QUESTIONS[n];
      }
      lastSide = side;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

function runPass(el) {
  const hang = el.querySelector('.lq-scene__hang');
  // the card as a weight on a springy strap: an angle and a stretch, each with its own spring
  let ang = 0, vAng = 0, str = 0, vStr = 0, raf = 0, last = 0, held = false, moved = 0, tug = 0, idleSince = performance.now();
  let start = null;
  el.classList.add('is-live');
  const paint = () => {
    hang.style.transform = `rotate(${ang.toFixed(2)}deg) translateY(${str.toFixed(1)}px)`;
  };
  const step = (now) => {
    const dt = Math.min(0.032, (now - (last || now)) / 1000);
    last = now;
    if (!held) {
      // loose springs, lightly damped: it swings past the middle a few times before it settles
      vAng += (-70 * ang - 2.6 * vAng) * dt;
      ang += vAng * dt;
      vStr += (-220 * str - 6 * vStr) * dt;
      str += vStr * dt;
      // nobody has touched it for a while: give it a tug so the bounce is seen
      if (now - idleSince > 3600 && Math.abs(vAng) < 3 && Math.abs(ang) < 0.8) {
        tug += 1;
        vAng += tug % 2 ? 190 : -170;
        vStr += 380;
        idleSince = now;
      }
    }
    paint();
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);

  const point = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - r.top };
  };
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // the card sits inside a link: without this the browser starts dragging the link and takes the pointer away
    if (e.pointerType === 'mouse') e.preventDefault();
    held = true;
    moved = 0;
    start = point(e);
    start.ang = ang;
    start.str = str;
    el.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!held) return;
    const p = point(e);
    const dx = p.x - start.x, dy = p.y - start.y;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    const len = el.clientHeight * 0.9;
    ang = Math.max(-38, Math.min(38, start.ang - (Math.atan2(dx, len) * 180) / Math.PI));
    str = Math.max(-6, Math.min(el.clientHeight * 0.22, start.str + dy * 0.6));
    vAng = vStr = 0;
  };
  const up = () => {
    if (!held) return;
    held = false;
    idleSince = performance.now() + 2500;
  };
  // a pull is not a click: don't follow the card's link after dragging
  const click = (e) => {
    if (moved > 8) {
      e.preventDefault();
      e.stopPropagation();
    }
    moved = 0;
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('click', click, true);
  el.addEventListener('dragstart', (e) => e.preventDefault());
  return () => {
    cancelAnimationFrame(raf);
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('click', click, true);
  };
}

// The boutique and the hamper scenes need no script: they loop in CSS. The boutique's figure turns and comes back
// in the next outfit, with the word; the hamper's gifts drop into the basket one by one and the bow ties itself.
// They use the samples' own drawings.
const LOOKS = [['saree', 'Weddings'], ['kurta', 'Fridays'], ['lehenga', 'Festivals'], ['dress', 'Brunch']];
function BoutiqueScene() {
  return (
    <span className="lq-scene lq-scene--boutique" aria-hidden="true">
      <svg viewBox="0 0 320 520" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="160" cy="512" rx="92" ry="5" fill="#ededed" stroke="none" />
        <g className="lq-bq__body">
          {LOOKS.map(([id], i) => (
            <g className="lq-bq__look" key={id} style={{ '--i': i }}>
              {OUTFITS[id]}
            </g>
          ))}
          <Head />
        </g>
      </svg>
      <span className="lq-bq__words">
        {LOOKS.map(([id, word], i) => (
          <span className="lq-bq__look" key={id} style={{ '--i': i }}>
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

function HamperScene() {
  return (
    <span className="lq-scene lq-scene--hamper" aria-hidden="true">
      {['candle', 'chocolate', 'plant'].map((id, i) => (
        <span className="lq-hp__gift" key={id} style={{ '--i': i }}>
          <Sticker id={id} />
        </span>
      ))}
      <svg className="lq-hp__basket" viewBox="0 0 240 120" stroke="#0d2b22" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 20 h212 l-18 92 h-176Z" fill="#f1bd7c" />
        <path d="M22 50 h196 M28 80 h184 M70 20 l10 92 M120 20 v92 M170 20 l-10 92" fill="none" stroke="#b77a4e" />
        <rect x="6" y="10" width="228" height="18" rx="9" fill="#e9a960" />
        <g className="lq-hp__bow">
          <path d="M120 66 q-44 -34 -52 -4 q-4 26 52 4Z M120 66 q44 -34 52 -4 q4 26 -52 4Z" fill="#ff6b9d" />
          <path d="M120 66 l-18 40 M120 66 l18 40" fill="none" stroke="#ff6b9d" strokeWidth="9" />
          <circle cx="120" cy="66" r="9" fill="#ff6b9d" />
        </g>
      </svg>
      <span className="lq-scene__hint lq-scene__hint--on">Drag them in</span>
    </span>
  );
}

// The portfolio's card: her portrait, trying on her hats one after another, with the word keeping step. CSS only.
const JOBS = [['design', 'Web designer'], ['ads', 'Runs the ads'], ['backend', 'Keeps the backend moving'], ['mom', 'Awesome mom']];
function SwathiScene({ base }) {
  return (
    <span className="lq-scene lq-scene--swathi" aria-hidden="true">
      <span className="lq-sw__box">
        <img src={`${base}/samples/swathi/hero.webp`} alt="" width="1320" height="1450" loading="lazy" decoding="async" />
        <svg viewBox="0 0 660 725" stroke="#16130f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <g transform={HEAD}>
            {JOBS.map(([id], i) => (
              <g className="lq-bq__look" key={id} style={{ '--i': i }}>
                {HATS[id]}
              </g>
            ))}
          </g>
        </svg>
      </span>
      <span className="lq-sw__words">
        <small>Swathi</small>
        {JOBS.map(([id, job], i) => (
          <span className="lq-bq__look" key={id} style={{ '--i': i }}>
            {job}
          </span>
        ))}
      </span>
    </span>
  );
}

export default function SampleScene({ kind, base = '', pass }) {
  const ref = useRef(null);
  useOnScreen(ref, kind === 'pendulum' ? runPendulum : kind === 'pass' ? runPass : null);
  if (kind === 'swathi') return <SwathiScene base={base} />;
  if (kind === 'boutique') return <BoutiqueScene />;
  if (kind === 'hamper') return <HamperScene />;
  if (kind === 'pendulum')
    return (
      <span className="lq-scene lq-scene--pendulum" aria-hidden="true" ref={ref}>
        <span className="lq-scene__words lq-scene__q">{QUESTIONS[0]}</span>
        <span className="lq-scene__words lq-scene__a">{ANSWER}</span>
        <span className="lq-scene__arm">
          <i />
        </span>
      </span>
    );
  return (
    <span className="lq-scene lq-scene--pass" aria-hidden="true" ref={ref}>
      <span className="lq-scene__hint">Pull me</span>
      <span className="lq-scene__hang">
        <span className="lq-scene__strap" />
        <span className="lq-scene__clip" />
        <span className="lq-scene__card">
          <span className="lq-scene__top">
            <b>{pass.brand}</b>
            <small>Pass</small>
          </span>
          <img src={`${base}${pass.photo}`} alt="" width="800" height="1000" loading="lazy" decoding="async" draggable={false} />
          <span className="lq-scene__name">{pass.hello}</span>
        </span>
      </span>
    </span>
  );
}
