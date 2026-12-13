'use client';
// The loading screen. It covers the page (dark, with the logo playing its opening in pure CSS, so it moves from the
// first frame: the letters rise, the thread drops, the dot-tile swings) while the page gets ready behind it: the
// script running, the fonts, and on desktop the 3D weight, whose first build briefly freezes the page. When all of
// that is done, the screen lifts away like a curtain and the hero is already swinging underneath.
//
// The owner wants the whole opening seen every time (30 Nov 2026: "display the whole thing"), so it stays until the
// logo has played through (about 2.8 s from the first paint), then the logo rides up with the curtain.
// It never traps anyone: at most 5 s after the script starts, and if the script breaks a CSS timer hides it after
// 9 s. Without JavaScript it never shows (it needs html.js, set by an inline script).
import { useEffect, useRef } from 'react';
import Logo from './Logo';

const OPENING_MS = 1900; // the logo's opening in globals.css: the words rise, the figure's arms go up, a beat to read it
const MAX_MS = 5000;

// Time left for the opening to finish, counted from when the screen first painted (when the CSS animation began).
function openingLeft() {
  const paint = performance.getEntriesByName?.('first-contentful-paint')[0];
  const began = paint ? paint.startTime : 0;
  return Math.max(0, began + OPENING_MS - performance.now());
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
    const atLeast = new Promise((done) => setTimeout(done, openingLeft()));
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
