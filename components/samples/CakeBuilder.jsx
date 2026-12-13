'use client';
// The home-baker design sample (/samples/bakery/): Crumb & Candle, a made-up brand.
// One idea: you build your cake on the page. Pick a size, a flavour and a topping and the drawn cake changes with
// you (tiers drop in, the icing takes the flavour's colour, the topping lands on top), and a sentence says what
// you've made. Everything is drawn (SVG), so the made-up bakery needs no photographs.
// Without JavaScript the page shows the first cake and the choices as a list. Styles: app/samples/bakery/bakery.css.
import { useState } from 'react';
import { bakery } from '../../data/bakery';

const WIDTHS = { 1: [170], 2: [200, 140], 3: [220, 165, 112] };
const TIER_H = 58;
const BASE_Y = 262;

function Topping({ kind, cx, y, w }) {
  if (kind === 'berries')
    return (
      <g>
        {[-0.32, -0.12, 0.1, 0.3].map((f, i) => (
          <circle key={i} cx={cx + f * w} cy={y - 9 - (i % 2) * 5} r={10} fill={i % 2 ? '#7b2d8e' : '#d7263d'} />
        ))}
        <path d={`M${cx - 4} ${y - 22} q6 -12 16 -8`} fill="none" stroke="#3f7d4f" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  if (kind === 'sprinkles')
    return (
      <g>
        {[-0.38, -0.26, -0.14, -0.02, 0.1, 0.22, 0.34].map((f, i) => (
          <rect key={i} x={cx + f * w} y={y - 7 - (i % 3) * 3} width="14" height="5" rx="2.5" fill={['#e2557b', '#f2b134', '#3aa6b9', '#7b2d8e'][i % 4]} transform={`rotate(${(i * 47) % 180} ${cx + f * w + 7} ${y - 5})`} />
        ))}
      </g>
    );
  if (kind === 'candles')
    return (
      <g>
        {[-0.22, 0, 0.22].map((f, i) => (
          <g key={i}>
            <rect x={cx + f * w - 4} y={y - 40} width="8" height="40" rx="3" fill={['#3aa6b9', '#e2557b', '#f2b134'][i]} />
            <path className="ck-flame" d={`M${cx + f * w} ${y - 62} q9 12 0 20 q-9 -8 0 -20Z`} fill="#ffb627" />
          </g>
        ))}
      </g>
    );
  return (
    <g>
      {[-0.24, 0, 0.24].map((f, i) => (
        <g key={i} transform={`translate(${cx + f * w} ${y - 12})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-9" rx="5.5" ry="9" fill={['#f7a8c0', '#fff', '#f2b134'][i]} transform={`rotate(${a})`} />
          ))}
          <circle r="5" fill="#f2b134" />
        </g>
      ))}
    </g>
  );
}

function Cake({ tiers, flavour, topping }) {
  const widths = WIDTHS[tiers];
  const topY = BASE_Y - tiers * TIER_H;
  return (
    <svg className="ck-cake" viewBox="0 0 320 300" role="img" aria-label={`A ${tiers}-tier ${flavour.label.toLowerCase()} cake with ${topping}`}>
      <ellipse cx="160" cy="268" rx="140" ry="14" fill="#ead9c6" />
      <ellipse cx="160" cy="264" rx="128" ry="10" fill="#fff" />
      {widths.map((w, i) => {
        const y = BASE_Y - (i + 1) * TIER_H;
        const x = 160 - w / 2;
        const drips = Math.round(w / 26);
        return (
          // the key makes a changed tier drop in again
          <g className="ck-tier" key={`${tiers}-${i}-${flavour.id}`} style={{ '--i': i }}>
            <rect x={x} y={y} width={w} height={TIER_H} rx="10" fill={flavour.sponge} />
            <rect x={x} y={y + TIER_H * 0.56} width={w} height="6" fill={flavour.icing} opacity="0.8" />
            <rect x={x} y={y} width={w} height="16" rx="8" fill={flavour.icing} />
            {Array.from({ length: drips }, (_, d) => (
              <rect key={d} x={x + 10 + (d * (w - 20)) / drips} y={y + 6} width="11" height={12 + ((d * 7) % 14)} rx="5.5" fill={flavour.icing} />
            ))}
          </g>
        );
      })}
      <g className="ck-top" key={`${topping}-${tiers}`}>
        <Topping kind={topping} cx={160} y={topY} w={widths[widths.length - 1]} />
      </g>
    </svg>
  );
}

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="ck-choice">
      <legend>{legend}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id} className={value === o.id ? 'is-on' : ''}>
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            {o.sponge && <i style={{ background: o.sponge }} aria-hidden="true" />}
            <span>{o.label}</span>
            {o.note && <small>{o.note}</small>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const ICONS = {
  cupcake: <><path d="M14 26 h36 l-5 22 h-26Z" fill="#e2557b" /><path d="M12 26 q4 -18 20 -18 q16 0 20 18Z" fill="#fff4ee" /><circle cx="32" cy="8" r="5" fill="#d7263d" /></>,
  loaf: <><path d="M8 28 q0 -14 24 -14 q24 0 24 14 v18 h-48Z" fill="#c98f5b" /><path d="M20 20 v8 M32 18 v10 M44 20 v8" stroke="#8a5a34" strokeWidth="3" strokeLinecap="round" /></>,
  cookie: <><circle cx="32" cy="30" r="22" fill="#d9a066" /><circle cx="24" cy="24" r="3.5" fill="#4a2a1e" /><circle cx="38" cy="22" r="3" fill="#4a2a1e" /><circle cx="40" cy="36" r="3.5" fill="#4a2a1e" /><circle cx="27" cy="38" r="3" fill="#4a2a1e" /></>,
  tart: <><path d="M6 28 h52 l-6 18 h-40Z" fill="#d9a066" /><ellipse cx="32" cy="28" rx="26" ry="8" fill="#fff4ee" /><circle cx="24" cy="26" r="5" fill="#d7263d" /><circle cx="35" cy="28" r="5" fill="#7b2d8e" /><circle cx="43" cy="25" r="4" fill="#f2b134" /></>,
};

export default function CakeBuilder({ base = '', contact }) {
  const [size, setSize] = useState(bakery.sizes[1].id);
  const [flavourId, setFlavour] = useState(bakery.flavours[1].id);
  const [topping, setTopping] = useState(bakery.toppings[2].id);
  const s = bakery.sizes.find((x) => x.id === size);
  const f = bakery.flavours.find((x) => x.id === flavourId);
  const t = bakery.toppings.find((x) => x.id === topping);
  const ig = { href: contact.href, target: '_blank', rel: 'noopener' };

  return (
    <div className="ck">
      <header className="ck-top-bar">
        <a className="ck-brand" href={`${base}/samples/`} aria-label={`${bakery.brand}, a made-up brand: back to all samples`}>
          <span aria-hidden="true" />
          {bakery.brand}
        </a>
        <a className="ck-pill" href="#ck-order">
          Your cake
        </a>
      </header>

      <main>
        <section className="ck-hero">
          <div className="ck-stage">
            <Cake tiers={s.tiers} flavour={f} topping={topping} />
          </div>
          <div className="ck-build">
            <p className="ck-kicker">{bakery.kicker}</p>
            <h1>{bakery.title}</h1>
            <Choice legend="Size" name="size" options={bakery.sizes} value={size} onChange={setSize} />
            <Choice legend="Flavour" name="flavour" options={bakery.flavours} value={flavourId} onChange={setFlavour} />
            <Choice legend="On top" name="topping" options={bakery.toppings} value={topping} onChange={setTopping} />
            <p className="ck-sum" aria-live="polite">
              A <b>{s.label.toLowerCase()}</b> <b>{f.label.toLowerCase()}</b> cake with <b>{t.label.toLowerCase()}</b>. {s.note[0].toUpperCase() + s.note.slice(1)}.
            </p>
          </div>
        </section>

        <section className="ck-band" aria-labelledby="ck-bakes">
          <h2 id="ck-bakes">Also from the oven.</h2>
          <ul className="ck-bakes">
            {bakery.bakes.map((b) => (
              <li key={b.name}>
                <svg viewBox="0 0 64 56" aria-hidden="true">
                  {ICONS[b.icon]}
                </svg>
                <h3>{b.name}</h3>
                <p>{b.line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="ck-how" aria-labelledby="ck-how">
          <h2 id="ck-how">How ordering works.</h2>
          <ol>
            {bakery.steps.map((x) => (
              <li key={x.title}>
                <h3>{x.title}</h3>
                <p>{x.line}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="ck-order" id="ck-order" aria-labelledby="ck-order-title">
          <p className="ck-ticket">
            Your cake: {s.label.toLowerCase()} · {f.label.toLowerCase()} · {t.label.toLowerCase()}
          </p>
          <h2 id="ck-order-title">{bakery.order.title}</h2>
          <p>{bakery.order.text}</p>
          <a className="ck-btn" {...ig}>
            {bakery.order.cta} <span aria-hidden="true">→</span>
          </a>
          <p className="ck-small">{bakery.madeUp}</p>
        </section>
      </main>
    </div>
  );
}
