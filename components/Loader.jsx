'use client';
// The loading screen. It covers the page (dark, with the logo playing its opening in pure CSS, so it moves from the
// first frame: the letters rise, the thread drops, the dot-tile swings) while the page gets ready behind it: the
// script running, the fonts, and on desktop the 3D weight, whose first build briefly freezes the page. When all of
// that is done, the screen lifts away like a curtain and the hero is already swinging underneath.
//
// It never traps anyone: the first visit in a session shows it at least 1.5 s (long enough for the logo to land),
// later visits 0.5 s; at most 4 s; and if the script breaks a CSS timer hides it after 9 s. Without JavaScript it
// never shows (it needs html.js, set by an inline script).
import { useEffect, useRef } from 'react';
import Logo from './Logo';

const MAX_MS = 4000;

function minimumMs() {
  try {
    if (sessionStorage.getItem('sd-intro')) return 500;
    sessionStorage.setItem('sd-intro', '1');
  } catch {}
  return 1500;
}

export default function Loader() {
  const el = useRef(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Same test as Pendulum.jsx: only these screens build the 3D weight.
    const wants3d = !reduce && window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;

    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    const tile = wants3d
      ? new Promise((done) => {
          // Only the hero's pendulum builds a 3D weight (Pendulum.jsx).
          const check = () => {
            if ((window.__sdTile3d || 0) >= 1) {
              window.removeEventListener('sd:tile3d', check);
              done();
            }
          };
          window.addEventListener('sd:tile3d', check);
          check();
        })
      : Promise.resolve();
    const atLeast = new Promise((done) => setTimeout(done, Math.max(0, minimumMs() - performance.now())));
    const atMost = new Promise((done) => setTimeout(done, MAX_MS));

    let gone = false;
    Promise.race([Promise.all([fonts, tile, atLeast]), atMost]).then(() => {
      if (gone) return;
      gone = true;
      // Two frames so the hero's first swinging frame is painted before the curtain moves.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          node.classList.add('is-done');
          document.documentElement.classList.add('revealing');
          // Gone for good once the lift has finished (or after 3 s, if the browser never says so).
          const hide = () => (node.style.display = 'none');
          node.addEventListener('transitionend', (e) => e.target === node && hide());
          setTimeout(hide, 3000);
        }),
      );
    });
    return () => {
      gone = true;
    };
  }, []);

  return (
    <div ref={el} className="loader" aria-hidden="true">
      <Logo full label="" className="loader__logo logo--play logo--idle" />
    </div>
  );
}
