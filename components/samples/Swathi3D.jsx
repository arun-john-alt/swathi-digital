'use client';
// "Swathi in 3D" (/samples/swathi-3d/): a cartoon 3D character stays in the middle of the screen while the page
// scrolls through what Swathi does. Words: data/swathi3d.js. Styles: app/samples/swathi-3d/swathi3d.css (s3-).
// How it holds up:
//  - Everything readable is plain HTML. Without JavaScript the stops are simply stacked under a still picture of her.
//  - With JavaScript the stage is pinned and a tall empty track gives the scroll distance: one screen per stop.
//  - The 3D model (components/samples/girl3d.js, about 1 MB with three.js on top) loads after first paint; until
//    then, and if WebGL is missing or the visitor asked for less motion, the still picture stays.
import { useEffect, useRef, useState } from 'react';
import { swathi3d as d } from '../../data/swathi3d';

const MODEL = 'girl10.glb'; // the same name as in girl3d.js, kept here so that file is not loaded just to learn it

function Prop({ id, base }) {
  if (id === 'web')
    return (
      <div className="s3-prop s3-web" aria-hidden="true">
        <span className="s3-web__bar"><i /><i /><i /></span>
        <span className="s3-web__page">
          {/* the small copy: this window is drawn at most 280 px wide */}
          <img src={`${base}/work/ecr-resorts/thumb.jpg`} alt="" width="440" height="275" loading="lazy" decoding="async" />
        </span>
        <svg className="s3-web__cursor" viewBox="0 0 24 24"><path d="M4 2l15 9-7 1.6L8.6 20z" /></svg>
      </div>
    );
  if (id === 'ads')
    return (
      <div className="s3-prop s3-ads" aria-hidden="true">
        <span className="s3-ads__tag">Ad</span>
        <svg className="s3-ads__horn" viewBox="0 0 64 48">
          <path d="M6 18h10l22-12v36L16 30H6z" />
          <path className="s3-ads__wave" d="M46 14c4 5 4 15 0 20M53 8c7 9 7 23 0 32" />
        </svg>
        <span className="s3-ads__bars"><i /><i /><i /><i /></span>
      </div>
    );
  if (id === 'support')
    return (
      <div className="s3-prop s3-chat" aria-hidden="true">
        <span className="s3-chat__a">{d.support.ask}</span>
        <span className="s3-chat__b">
          {d.support.reply}
          <svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" /></svg>
        </span>
      </div>
    );
  if (id === 'social')
    return (
      <div className="s3-prop s3-phone" aria-hidden="true">
        <span className="s3-phone__grid"><i /><i /><i /><i /><i /><i /></span>
        {[0, 1, 2].map((i) => (
          <svg key={i} className={`s3-phone__heart s3-phone__heart--${i}`} viewBox="0 0 24 24">
            <path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" />
          </svg>
        ))}
      </div>
    );
  if (id === 'pnl')
    return (
      <div className="s3-prop s3-pnl" aria-hidden="true">
        <span className="s3-pnl__row"><b>In</b><i className="s3-pnl__in" /></span>
        <span className="s3-pnl__row"><b>Out</b><i className="s3-pnl__out" /></span>
        <span className="s3-pnl__row s3-pnl__row--left"><b>Left</b><i className="s3-pnl__left" /></span>
      </div>
    );
  return null;
}

export default function Swathi3D({ base = '', contact }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const girl = useRef(null);
  const [idx, setIdx] = useState(0);
  const n = d.stops.length;
  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };

  // pin the stage and follow the scroll
  useEffect(() => {
    const el = root.current;
    el.classList.add('s3--on');
    let lastY = window.scrollY;
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      const y = window.scrollY;
      const span = Math.max(1, document.documentElement.scrollHeight - vh) / (n - 1);
      setIdx(Math.max(0, Math.min(n - 1, Math.round(y / span))));
      if (girl.current) girl.current.walk((y - lastY) / vh);
      lastY = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      el.classList.remove('s3--on');
    };
  }, [n]);

  // Two things only the phone itself knows. --grow: once the address bar slides away the screen is taller than the layout
  // was made for, so she grows into the new room (scaled, which costs the phone nothing). --tz: how much the phone's own
  // text setting enlarges words, so a title that must fit the width still does.
  useEffect(() => {
    const el = root.current;
    const stage = el.querySelector('.s3-stage');
    const her = el.querySelector('.s3-her');
    const track = el.querySelector('.s3-track');
    let on = true;
    const measure = () => {
      if (!on) return;
      const small = track.offsetHeight / n; // the height with the address bar showing
      const size = her.offsetWidth;
      const extra = Math.max(0, stage.clientHeight - small);
      el.style.setProperty('--grow', size ? (1 + Math.min(0.5, (extra * 1.35) / size)).toFixed(4) : '1');
      const face = '800 20px "Bricolage Grotesque"';
      if (!document.fonts || !document.fonts.check(face)) return; // the stand-in letters are wider: wait for the real ones
      const line = el.querySelector('.s3-line > span');
      const probe = [...el.querySelectorAll('.s3-line > span')].find((s) => s.offsetWidth) || line;
      const em = parseFloat(getComputedStyle(probe.parentElement).getPropertyValue('--em'));
      const now = parseFloat(el.style.getPropertyValue('--tz')) || 1;
      const meant = Math.min((window.innerWidth - 38) / em, Math.min(window.innerWidth * 0.24, small * 0.115)) / now;
      const big = probe.offsetWidth / (em * meant);
      if (window.matchMedia('(max-width: 899px) and (orientation: portrait)').matches && big < 3) el.style.setProperty('--tz', big > 1.04 ? big.toFixed(3) : '1');
    };
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    if (document.fonts) document.fonts.load('800 20px "Bricolage Grotesque"').then(measure, () => {});
    return () => {
      on = false;
      ro.disconnect();
    };
  }, [n]);

  // the strip a phone can show above or below the page while it is pulled takes the page's colour
  useEffect(() => {
    const colour = getComputedStyle(root.current).getPropertyValue('--bg');
    const both = [document.documentElement, document.body];
    both.forEach((e) => { e.style.backgroundColor = colour; });
    return () => both.forEach((e) => { e.style.backgroundColor = ''; });
  }, [idx]);

  // the 3D character, after first paint
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let dead = false;
    const el = root.current;
    // her eyes (only her eyes) follow the pointer, or a finger while it is on the screen
    const onMove = (e) => {
      if (!girl.current) return;
      const r = canvas.current.getBoundingClientRect();
      const reach = 0.35 * Math.min(window.innerWidth, window.innerHeight);
      girl.current.look((e.clientX - (r.left + r.width / 2)) / reach, (e.clientY - (r.top + r.height * 0.34)) / reach);
    };
    const go = async () => {
      try {
        // the model starts downloading now, alongside the 3D script, not after it
        const dir = `${base}/samples/swathi-3d`;
        const glb = fetch(`${dir}/${MODEL}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no model'))));
        glb.catch(() => {});
        const { mountGirl } = await import('./girl3d');
        const g = await mountGirl(canvas.current, dir, { glb, onLost: (gone) => el.classList.toggle('s3--3d', !gone) });
        if (dead) return g.dispose();
        girl.current = g;
        const side = d.stops[Number(el.dataset.stop) || 0].side;
        g.face(side === 'right' ? 1 : side === 'left' ? -1 : 0, false); // no hop on arrival; she waves hello by herself
        el.classList.add('s3--3d');
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onMove, { passive: true });
      } catch (err) {
        // no WebGL, or the model did not arrive: the still picture stays
      }
      return undefined;
    };
    const t = setTimeout(go, 300);
    return () => {
      dead = true;
      clearTimeout(t);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      if (girl.current) girl.current.dispose();
      girl.current = null;
    };
  }, [base]);

  // she turns to the scene beside her with a hop and shows it with her arm; she waves at the first stop and lifts
  // both arms at the last
  useEffect(() => {
    const { side, id } = d.stops[idx];
    const dir = side === 'right' ? 1 : side === 'left' ? -1 : 0;
    if (girl.current) girl.current.face(dir, true, dir ? 'present' : id === 'end' ? 'cheer' : 'wave');
  }, [idx]);

  const goTo = (i) => {
    const vh = window.innerHeight;
    const span = Math.max(1, document.documentElement.scrollHeight - vh) / (n - 1);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: i * span, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <div className="s3" ref={root} data-stop={idx} data-id={d.stops[idx].id} data-side={d.stops[idx].side} suppressHydrationWarning>
      {/* the pinned layout from the very first paint, so she does not jump to another size when the script arrives */}
      <script dangerouslySetInnerHTML={{ __html: "document.currentScript.parentElement.classList.add('s3--on')" }} />
      <header className="s3-top">
        <a className="s3-top__name" href="#top" onClick={(e) => { e.preventDefault(); goTo(0); }}>{d.name}</a>
        <a className="s3-btn s3-btn--small" {...ig}>{d.cta}</a>
      </header>

      <main className="s3-stage" id="top">
        <span className="s3-halo" aria-hidden="true" />
        <div className="s3-her" onClick={() => girl.current && girl.current.greet()}>
          <span className="s3-her__shadow" aria-hidden="true" />
          <img className="s3-her__still" src={`${base}/samples/swathi-3d/girl10.webp`} alt="A cartoon character of Swathi" width="900" height="900" decoding="async" fetchPriority="high" />
          <canvas className="s3-her__3d" ref={canvas} aria-hidden="true" />
        </div>

        <ol className="s3-stops">
          {d.stops.map((s, i) => {
            const T = i === 0 ? 'h1' : 'h2';
            return (
              <li key={s.id} className={`s3-stop s3-stop--${s.side}${i === idx ? ' is-on' : ''}`}>
                <div className="s3-words">
                  <div className="s3-head">
                    <p className="s3-kicker">{s.kicker}</p>
                    <T className="s3-title" aria-label={s.title}>
                      {s.lines.map(([words, em], k) => (
                        <span key={words} className="s3-line" style={{ '--em': em, '--k': k }}><span>{words}</span> </span>
                      ))}
                    </T>
                  </div>
                  {s.text ? <p className="s3-text">{s.text}</p> : null}
                  {s.id === 'end' ? (
                    <p className="s3-end">
                      <a className="s3-btn" {...ig} tabIndex={i === idx ? 0 : -1}>{d.cta}</a>
                      <a className="s3-link" href={`${base}/samples/swathi/`} tabIndex={i === idx ? 0 : -1}>{d.other}</a>
                    </p>
                  ) : null}
                </div>
                <Prop id={s.id} base={base} />
              </li>
            );
          })}
        </ol>

        <nav className="s3-dots" aria-label="What she does">
          {d.stops.map((s, i) => (
            <button key={s.id} type="button" className={i === idx ? 'is-on' : ''} aria-label={s.title} aria-current={i === idx ? 'true' : undefined} onClick={() => goTo(i)}>
              <i />
            </button>
          ))}
        </nav>
        <span className="s3-hint" aria-hidden="true">{d.hint} <b>↓</b></span>
      </main>

      <div className="s3-track" style={{ '--n': n }} aria-hidden="true" />
      <p className="s3-made">{d.madeBy}</p>
    </div>
  );
}
