'use client';
// Everything that moves on /v2/, in one place, on one scroll loop.
// - Loader: the counter follows real progress (fonts and the hero's pictures), at least 1.6 s, at most 4 s; then the
//   curtain lifts and the headline rises.
// - Reveals ([data-lq-in] gets .is-in) and counters ([data-lq-num] count up once).
// - Story: on wide screens one phone stays pinned and shows the step on screen; phones have a phone per step.
// - Services: the cards stick and stack; each one shrinks a touch as the next slides over it.
// - Work: on wide screens the section pins and the row moves sideways with the scroll; on phones it's a native
//   swipe row (no pinned, empty screens) and the bar under it shows where you are.
// - How it works: the step on screen lights up and its picture shows.
// Reduced motion: no loader wait, no pinning or scroll-driven movement; everything is simply there.
import { useEffect } from 'react';

export default function V2Motion() {
  useEffect(() => {
    const root = document.querySelector('.lq');
    if (!root) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wide = window.matchMedia('(min-width: 1024px)');
    root.classList.add('lq-on');
    if (!reduce) root.classList.add('lq-motion');
    const cleanups = [];
    const on = (t, ev, fn, opt) => {
      t.addEventListener(ev, fn, opt);
      cleanups.push(() => t.removeEventListener(ev, fn, opt));
    };

    // ---------- Loader ----------
    const loader = root.querySelector('.lq-loader');
    const digits = root.querySelector('[data-lq-count]');
    const bar = root.querySelector('.lq-loader__bar span');
    const imgs = [...root.querySelectorAll('.lq-orbit img')];
    let loaded = 0;
    const total = imgs.length + 1;
    const bump = () => (loaded = Math.min(total, loaded + 1));
    imgs.forEach((im) => (im.complete ? bump() : im.addEventListener('load', bump, { once: true }) || im.addEventListener('error', bump, { once: true })));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(bump);
    // Time counts from when the page opened, not from when this script arrived: on a slow phone the script lands
    // seconds in, and the loader (visible from the first paint) has already been up that long.
    const t0 = 0;
    let shown = 0, lraf = 0, lifted = false;
    // Until now a CSS animation has been creeping the bar along (so a slow phone never sees it frozen): carry on
    // from wherever it has reached.
    if (bar) {
      const m = new DOMMatrixReadOnly(getComputedStyle(bar).transform);
      shown = Math.max(0, Math.min(70, m.a * 100));
      bar.style.animation = 'none';
      bar.style.transform = `scaleX(${shown / 100})`;
    }
    const lift = () => {
      if (lifted) return;
      lifted = true;
      root.classList.add('lq-loaded');
      // the page under the loader was skipped until now (v2.css): measure the gallery and cards once it's laid out
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      setTimeout(() => loader && (loader.style.display = 'none'), 1400);
    };
    if (reduce || !loader) lift();
    else {
      const tick = (now) => {
        const t = now - t0;
        const real = (loaded / total) * 100;
        const cap = Math.min(100, (t / 1600) * 100); // never faster than 1.6 s end to end
        const target = t > 4000 ? 100 : Math.min(real, cap);
        shown += (target - shown) * 0.12;
        if (target === 100 && shown > 99.4) shown = 100;
        const n = Math.floor(shown);
        if (digits && digits.textContent !== String(n)) digits.textContent = n;
        if (bar) bar.style.transform = `scaleX(${shown / 100})`;
        if (shown >= 100) {
          setTimeout(lift, 250);
          return;
        }
        lraf = requestAnimationFrame(tick);
      };
      lraf = requestAnimationFrame(tick);
    }
    cleanups.push(() => cancelAnimationFrame(lraf));

    // ---------- Menu: close after choosing a link ----------
    const menu = root.querySelector('.lq-menu');
    if (menu) on(menu, 'click', (e) => e.target.closest('a') && menu.removeAttribute('open'));

    // ---------- Reveals and counters ----------
    const countUp = (el) => {
      const end = Number(el.dataset.lqNum);
      if (reduce || !end) return;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / 1400);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          e.target.querySelectorAll('[data-lq-num]').forEach(countUp);
          io.unobserve(e.target);
        }
      },
      { threshold: 0.2 },
    );
    // [data-lq-in] also fades in; [data-lq-play] only starts the animations inside it.
    root.querySelectorAll('[data-lq-in], [data-lq-play]').forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());

    // ---------- "Which one is on screen" for the story and the process ----------
    const watch = (selector, attr, apply) => {
      const els = [...root.querySelectorAll(selector)];
      const w = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) apply(Number(e.target.getAttribute(attr)));
        },
        { rootMargin: '-45% 0px -45% 0px' },
      );
      els.forEach((el) => w.observe(el));
      cleanups.push(() => w.disconnect());
    };
    const stage = root.querySelector('.lq-story__stage');
    const screens = stage ? [...stage.querySelectorAll('[data-lq-screen]')] : [];
    const showScreen = (i) => screens.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.lqScreen) === i));
    showScreen(0);
    watch('[data-lq-step]', 'data-lq-step', (i) => {
      if (stage) stage.dataset.active = i;
      showScreen(i);
      root.querySelectorAll('[data-lq-step]').forEach((s) => s.classList.toggle('is-active', Number(s.dataset.lqStep) === i));
    });
    const pics = root.querySelector('.lq-process__pic');
    watch('[data-lq-pstep]', 'data-lq-pstep', (i) => {
      if (pics) pics.dataset.active = i;
      root.querySelectorAll('[data-lq-pstep]').forEach((s) => s.classList.toggle('is-active', Number(s.dataset.lqPstep) === i));
    });
    if (stage) stage.dataset.active = 0;
    if (pics) pics.dataset.active = 0;
    root.querySelector('[data-lq-pstep="0"]')?.classList.add('is-active');

    // ---------- Scroll-driven: stacking cards and the sideways gallery ----------
    const cards = [...root.querySelectorAll('.lq-card')];
    const work = root.querySelector('.lq-work');
    const pin = root.querySelector('.lq-work__pin');
    const gallery = root.querySelector('.lq-gallery');
    const track = root.querySelector('.lq-gallery__track');
    const gbar = root.querySelector('.lq-gallery__bar span');
    let span = 0;

    const sizeGallery = () => {
      if (!work || !track) return;
      if (wide.matches && !reduce) {
        span = Math.max(0, track.scrollWidth - gallery.clientWidth);
        work.style.height = `${pin.offsetHeight + span}px`;
        work.classList.add('is-pinned');
      } else {
        span = 0;
        work.style.height = '';
        work.classList.remove('is-pinned');
        track.style.transform = '';
      }
    };

    let sraf = 0;
    const update = () => {
      sraf = 0;
      const vh = window.innerHeight;
      if (!reduce) {
        // Cards: as card i+1 slides up over card i, card i sinks back a little.
        for (let i = 0; i < cards.length - 1; i++) {
          const next = cards[i + 1].getBoundingClientRect().top;
          const me = cards[i].getBoundingClientRect();
          const p = Math.max(0, Math.min(1, 1 - (next - me.top) / Math.max(1, me.height)));
          cards[i].style.setProperty('--cover', p.toFixed(3));
        }
      }
      if (work && span) {
        const r = work.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh)));
        track.style.transform = `translate3d(${(-p * span).toFixed(1)}px,0,0)`;
        if (gbar) gbar.style.transform = `scaleX(${p})`;
      }
    };
    const onScroll = () => {
      if (!sraf) sraf = requestAnimationFrame(update);
    };
    on(window, 'scroll', onScroll, { passive: true });
    // Phones: the swipe row's own position drives the bar.
    if (gallery)
      on(gallery, 'scroll', () => {
        if (span || !gbar) return;
        const max = gallery.scrollWidth - gallery.clientWidth;
        gbar.style.transform = `scaleX(${max > 0 ? gallery.scrollLeft / max : 0})`;
      }, { passive: true });
    const onResize = () => {
      sizeGallery();
      update();
    };
    on(window, 'resize', onResize);
    sizeGallery();
    update();
    // Pictures in the gallery change its width once they load.
    track?.querySelectorAll('img').forEach((im) => !im.complete && im.addEventListener('load', onResize, { once: true }));

    return () => {
      cleanups.forEach((f) => f());
      cancelAnimationFrame(sraf);
    };
  }, []);
  return null;
}
