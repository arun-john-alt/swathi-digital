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

// The stay and the bakery scenes need no script: they are small drawings that loop in CSS (a day passing over
// the cottage; a cake stacking itself).
function StayScene() {
  return (
    <span className="lq-scene lq-scene--stay" aria-hidden="true">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice">
        <rect width="320" height="200" fill="#bfe0ee" />
        <rect className="lq-stay__dusk" width="320" height="200" fill="#f0a27a" />
        <rect className="lq-stay__night" width="320" height="200" fill="#141b45" />
        <g className="lq-stay__stars" fill="#fff">
          <circle cx="40" cy="30" r="1.6" /><circle cx="90" cy="54" r="1.2" /><circle cx="150" cy="24" r="1.6" /><circle cx="210" cy="48" r="1.2" /><circle cx="270" cy="28" r="1.6" /><circle cx="300" cy="66" r="1.2" />
        </g>
        <circle className="lq-stay__sun" r="20" fill="#ffd27a" />
        <path d="M0 140 Q60 100 120 130 T240 118 T320 136 V200 H0Z" fill="#9fc3b4" />
        <path d="M0 165 Q80 122 170 156 T320 148 V200 H0Z" fill="#5f9a82" />
        <path d="M0 186 Q100 150 200 178 T320 170 V200 H0Z" fill="#2f6f5a" />
        <rect className="lq-stay__dark" width="320" height="200" fill="#0b1030" />
        <g transform="translate(196 128)">
          <rect x="0" y="12" width="56" height="28" fill="#f3e6d3" />
          <path d="M-6 13 L28 -8 L62 13Z" fill="#a8482f" />
          <rect className="lq-stay__win" x="7" y="19" width="12" height="12" rx="1.5" />
          <rect className="lq-stay__win" x="37" y="19" width="12" height="12" rx="1.5" />
          <rect x="23" y="22" width="10" height="18" rx="1.5" fill="#7c3a27" />
        </g>
      </svg>
      <span className="lq-scene__hint lq-scene__hint--on">A day in a scroll</span>
    </span>
  );
}

function CakeScene() {
  return (
    <span className="lq-scene lq-scene--cake" aria-hidden="true">
      <svg viewBox="0 0 320 200">
        <ellipse cx="160" cy="176" rx="96" ry="9" fill="#ead9c6" />
        {[[150, 134, '#6b3f2a', '#3d2217'], [112, 96, '#b3263a', '#fff4ee'], [76, 58, '#f3d9a4', '#fffaf0']].map(([w, y, sponge, icing], i) => (
          <g className="lq-cake__tier" key={i} style={{ '--i': i }}>
            <rect x={160 - w / 2} y={y} width={w} height="38" rx="7" fill={sponge} />
            <rect x={160 - w / 2} y={y} width={w} height="11" rx="5.5" fill={icing} />
            <rect x={160 - w / 2 + 10} y={y + 4} width="8" height="15" rx="4" fill={icing} />
            <rect x={160 + w / 2 - 22} y={y + 4} width="8" height="19" rx="4" fill={icing} />
          </g>
        ))}
        <g className="lq-cake__tier" style={{ '--i': 3 }}>
          {[146, 160, 174].map((x, i) => (
            <g key={x}>
              <rect x={x - 2.5} y="34" width="5" height="24" rx="2" fill={['#3aa6b9', '#e2557b', '#f2b134'][i]} />
              <path className="lq-cake__flame" d={`M${x} 20 q6 8 0 13 q-6 -5 0 -13Z`} fill="#ffb627" />
            </g>
          ))}
        </g>
      </svg>
      <span className="lq-scene__hint lq-scene__hint--on">Build your own</span>
    </span>
  );
}

export default function SampleScene({ kind, base = '', pass }) {
  const ref = useRef(null);
  useOnScreen(ref, kind === 'pendulum' ? runPendulum : kind === 'pass' ? runPass : null);
  if (kind === 'stay') return <StayScene />;
  if (kind === 'cake') return <CakeScene />;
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
