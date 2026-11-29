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
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', sweep);
    };
  }, []);
  return null;
}
