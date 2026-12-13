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
    let startFilm = null; // set further down, once the film's elements are found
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
      // and only now fetch and start the hero's film
      setTimeout(() => startFilm?.(), 900);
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

    // ---------- The film in the hero ----------
    // The silent loop starts only after the loader has lifted (so it never competes with the page for the
    // connection), not at all with reduced motion or data saver (the still stays), and pauses when the hero is
    // off screen. Tapping the phone opens the film with sound in a full-screen player.
    // Two frames may exist: a phone (portrait cut) and a wide screen (16:9 cut, laptops). CSS shows one of them;
    // whichever is showing is the one that plays, and the player opens the matching cut.
    const films = [...root.querySelectorAll('.lq-film')];
    const showing = () => films.find((f) => f.offsetParent !== null) || films[0];
    const player = root.querySelector('.lq-player');
    const full = player?.querySelector('video');
    const saver = navigator.connection?.saveData;
    // filmStarted: false until the film's own start (900 ms after the lift). lift() fires a resize and the hero
    // is on screen from the start, and neither should begin the download early: the hero's entrance gets the
    // connection and the processor to itself first.
    let heroOn = true, playerOpen = false, lastFocus = null, filmStarted = false;
    const pauseLoops = () => films.forEach((f) => f.querySelector('video').pause());
    const playLoop = () => {
      const f = showing();
      filmStarted = true;
      if (!f || reduce || saver || playerOpen || !heroOn) return;
      films.forEach((o) => o !== f && o.querySelector('video').pause());
      const v = f.querySelector('video');
      if (!v.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    };
    startFilm = playLoop;
    if (lifted) setTimeout(playLoop, 900); // reduced motion lifts at once, before this point
    if (films.length) {
      films.forEach((f) => on(f.querySelector('video'), 'playing', () => f.classList.add('is-playing')));
      const fio = new IntersectionObserver((entries) => {
        // the hidden frame never intersects; the hero is on screen if the showing one is
        const e = entries.find((x) => x.target === showing());
        if (!e) return;
        heroOn = e.isIntersecting;
        if (heroOn) filmStarted && playLoop();
        else pauseLoops();
      });
      films.forEach((f) => fio.observe(f));
      cleanups.push(() => fio.disconnect());
      // turning a tablet, or resizing a window across the breakpoint, swaps the frame
      on(window, 'resize', () => filmStarted && playLoop());
    }
    const closePlayer = () => {
      if (!playerOpen) return;
      playerOpen = false;
      full.pause();
      player.hidden = true;
      document.documentElement.style.overflow = '';
      lastFocus?.focus?.();
      playLoop();
    };
    if (player && full) {
      on(root, 'click', (e) => {
        const opener = e.target.closest('[data-lq-film-open]');
        if (opener) {
          lastFocus = document.activeElement;
          playerOpen = true;
          pauseLoops();
          player.hidden = false;
          document.documentElement.style.overflow = 'hidden';
          const wide = opener.closest('.lq-film--wide') && full.dataset.srcWide;
          const src = wide ? full.dataset.srcWide : full.dataset.src;
          if (full.dataset.now !== src) {
            full.dataset.now = src;
            full.poster = wide ? full.dataset.posterWide : full.dataset.poster;
            full.src = src;
          }
          full.currentTime = 0;
          full.muted = false;
          full.play().catch(() => {});
          player.querySelector('[data-lq-film-close]').focus();
        } else if (e.target.closest('[data-lq-film-close]') || e.target === player) closePlayer();
      });
      on(window, 'keydown', (e) => e.key === 'Escape' && closePlayer());
    }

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
    // ---------- Phone screens that play as a loop of frames (Screens.jsx) ----------
    // data-lq-frames lists how long each frame stays; data-f is the frame showing. A loop runs only while its
    // screen is in view (and, on the pinned phone, while it is the screen showing), and starts from the first frame.
    const loops = [];
    if (!reduce) {
      const lio = new IntersectionObserver((entries) => {
        for (const e of entries) {
          const l = loops.find((x) => x.el === e.target);
          l.seen = e.isIntersecting;
          if (l.seen) l.kick();
        }
      }, { threshold: 0.35 });
      root.querySelectorAll('[data-lq-frames]').forEach((el) => {
        const ms = el.dataset.lqFrames.split(',').map(Number);
        const screen = el.closest('[data-lq-screen]');
        const l = { el, seen: false, timer: 0, f: 0 };
        const live = () => l.seen && !document.hidden && (!screen || screen.classList.contains('is-on'));
        const show = () => {
          el.dataset.f = l.f;
          l.timer = setTimeout(() => {
            l.timer = 0;
            if (!live()) return;
            l.f = (l.f + 1) % ms.length;
            show();
          }, ms[l.f]);
        };
        l.kick = () => {
          if (l.timer || !live()) return;
          l.f = 0;
          show();
        };
        el.dataset.f = 0;
        loops.push(l);
        lio.observe(el);
      });
      on(document, 'visibilitychange', () => loops.forEach((l) => l.kick()));
      cleanups.push(() => {
        lio.disconnect();
        loops.forEach((l) => clearTimeout(l.timer));
      });
    }
    const showScreen = (i) => {
      screens.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.lqScreen) === i));
      loops.forEach((l) => l.kick());
    };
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
      // Measure everything first, then write: a write between two measurements makes the browser lay the whole
      // page out again for the next one (13 Dec 2026: that cost a slow phone 4.5 s in one go at load).
      const rects = reduce ? [] : cards.map((c) => c.getBoundingClientRect());
      const r = work && span ? work.getBoundingClientRect() : null;
      // Cards: as card i+1 slides up over card i, card i sinks back a little.
      for (let i = 0; i < rects.length - 1; i++) {
        const me = rects[i];
        const p = Math.max(0, Math.min(1, 1 - (rects[i + 1].top - me.top) / Math.max(1, me.height)));
        cards[i].style.setProperty('--cover', p.toFixed(3));
      }
      if (r) {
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
    // Under the loader the page is not laid out at all (content-visibility), and measuring would force it:
    // lift() fires a resize, which does this then.
    if (lifted) onResize();
    // Pictures in the gallery change its width once they load.
    track?.querySelectorAll('img').forEach((im) => !im.complete && im.addEventListener('load', onResize, { once: true }));

    return () => {
      cleanups.forEach((f) => f());
      cancelAnimationFrame(sraf);
    };
  }, []);
  return null;
}
