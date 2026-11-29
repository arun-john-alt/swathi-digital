'use client';
// Starts each section's scroll scene once: anything with [data-enter] gets .is-in when a fifth of it is on screen.
// html.motion is set only when motion is welcome, and every hidden starting state in the CSS hangs off it, so with
// JavaScript off or reduced motion everything simply sits in its final state.
import { useEffect } from 'react';

export default function Scenes() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('motion');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.2 },
    );
    const els = document.querySelectorAll('[data-enter]');
    els.forEach((el) => io.observe(el));
    // A fast flick can skip past a section: anything already above the screen is shown at once.
    const sweep = () => {
      els.forEach((el) => {
        if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < 0) el.classList.add('is-in');
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });

    // Things on cords sway when the page moves: scrolling pushes them (a lean against the direction of travel),
    // a spring brings them back. Only [data-sway] groups on screen get the value (--sway, in degrees), and the loop
    // stops as soon as they're still.
    const groups = [...document.querySelectorAll('[data-sway]')];
    const onScreen = new Set();
    const sio = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target);
    });
    groups.forEach((g) => sio.observe(g));
    let lastY = window.scrollY, lastT = performance.now(), sway = 0, swayV = 0, raf = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
      lastT = now;
      const y = window.scrollY;
      // A gentle lean (at most 3 degrees) on a well-damped spring: it settles in one soft overshoot, not a wobble.
      const push = Math.max(-3, Math.min(3, ((y - lastY) / dt) * -0.0025));
      lastY = y;
      swayV += ((push - sway) * 40 - swayV * 10) * dt;
      sway += swayV * dt;
      const value = sway.toFixed(2);
      onScreen.forEach((g) => g.style.setProperty('--sway', value));
      if (Math.abs(sway) > 0.01 || Math.abs(swayV) > 0.01 || push !== 0) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        onScreen.forEach((g) => g.style.setProperty('--sway', '0'));
      }
    };
    const onScroll = () => {
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // The header logo's tile swings once when pointed at or tapped; a swing already under way plays to its end.
    const brand = document.querySelector('.bar .brand');
    const nudge = () => brand && !brand.classList.contains('is-nudged') && brand.classList.add('is-nudged');
    const settle = (e) => e.animationName === 'logo-nudge' && brand.classList.remove('is-nudged');
    brand?.addEventListener('pointerenter', nudge);
    brand?.addEventListener('pointerdown', nudge);
    brand?.addEventListener('animationend', settle);

    return () => {
      brand?.removeEventListener('pointerenter', nudge);
      brand?.removeEventListener('pointerdown', nudge);
      brand?.removeEventListener('animationend', settle);
      io.disconnect();
      sio.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', sweep);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return null;
}
