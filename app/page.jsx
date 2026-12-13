// The home page (at /v2/ until 13 Dec 2026): the long-scroll version (brand: The Extra Hands, from 12 Dec 2026), laid out after legacylinqdigital.com (owner, 30 Nov 2026) and
// rebuilt for phones first. Our words, our work, our own scenes; their structure and feel.
// Every section renders complete on the server (readable without JavaScript); V2Motion adds the loader, the
// scroll scenes and the counters on top. Styles: ./v2.css, every class prefixed lq-.
import '@fontsource/anton/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import './home.css';
import V2Motion from '../components/v2/V2Motion';
import LqLogo from '../components/v2/LqLogo';
import { PhoneScreen, ServiceVisual } from '../components/v2/Screens';
import { film } from '../data/film';
import { site } from '../data/site';
import { v2 } from '../data/v2';
import { samples } from '../data/samples';
import SampleCards from '../components/v2/SampleCards';

const base = process.env.NEXT_PUBLIC_BASE || '';
const SITE = process.env.NEXT_PUBLIC_SITE; // where the site is published (next.config.mjs)
const HERE = `${SITE}/`; // this page's own address there
const ig = { href: site.contact.href, target: '_blank', rel: 'noopener' };

export const metadata = {
  title: 'The Extra Hands — websites, ads and the team behind your business',
  description: v2.hero.text,
  // its own link preview (WhatsApp, Instagram), instead of the main site's
  // The picture (scripts/make-og-image.py) needs a full address: WhatsApp and Instagram don't follow relative ones.
  // When the site moves to its own domain, change NEXT_PUBLIC_SITE in next.config.mjs.
  openGraph: {
    title: 'The Extra Hands', description: 'Websites, ads and the team behind your business.', type: 'website',
    siteName: 'The Extra Hands', url: HERE,
    images: [{ url: `${SITE}/v2/og.jpg`, width: 1200, height: 630, type: 'image/jpeg', alt: 'The Extra Hands: websites, ads and the extra hands to run it all.' }],
  },
  twitter: { card: 'summary_large_image', title: 'The Extra Hands', description: 'Websites, ads and the team behind your business.', images: [`${SITE}/v2/og.jpg`] },
  // the brand's own tab and home-screen icons (the figure from the logo), not the main site's
  icons: { icon: `${base}/v2/favicon.svg`, apple: `${base}/v2/apple-touch-icon.png` },
};

function Kicker({ children, light = false }) {
  return <p className={`lq-kicker${light ? ' lq-kicker--light' : ''}`}>{children}</p>;
}

// A two-line section title: the second line in the accent colour.
function Title({ lines, light = false, id }) {
  return (
    <h2 id={id} className={`lq-h2${light ? ' lq-h2--light' : ''}`} data-lq-in>
      {lines.map((l, i) => (
        <span key={i} className={`lq-line${i === lines.length - 1 && lines.length > 1 ? ' lq-accent' : ''}`}>
          <span>{l}</span>
        </span>
      ))}
    </h2>
  );
}

function Phone({ screen, className = '' }) {
  return (
    <div className={`lq-phone ${className}`} aria-hidden="true">
      <div className="lq-phone__notch" />
      <div className="lq-phone__screen">
        <PhoneScreen kind={screen} base={base} work={site.work} />
      </div>
    </div>
  );
}

// The film's frame in the hero: a phone for the portrait cut; a wide screen for the 16:9 cut (laptops), once that
// file exists. Each is one button that opens the film with sound.
function Film({ wide = false }) {
  const f = wide ? '-wide' : '';
  return (
    <div className={`lq-film ${wide ? 'lq-film--wide' : 'lq-film--tall'}`}>
      <button type="button" className="lq-film__phone" data-lq-film-open aria-label={`Watch our ${film.seconds}-second film with sound`}>
        {!wide && <span className="lq-phone__notch" aria-hidden="true" />}
        <span className="lq-film__screen">
          <img
            src={`${base}/v2/film/poster${f}.jpg`}
            alt=""
            width={wide ? 960 : 540}
            height={wide ? 540 : 960}
            decoding="async"
            loading="lazy"
          />
          {/* lazy: the frame that isn't showing on this screen (phone vs wide) never downloads its still */}
          <video muted loop playsInline preload="none" data-src={`${base}/v2/film/hero${f}.mp4`} aria-hidden="true" tabIndex={-1} />
          {/* the loop behind is B-roll; the play button says there is a film to watch */}
          <span className="lq-film__play" aria-hidden="true" />
        </span>
        <span className="lq-film__chip" aria-hidden="true">
          Watch the video
          <small>0:{String(film.seconds).padStart(2, '0')}</small>
        </span>
      </button>
    </div>
  );
}

export default function V2() {
  const arc = site.work;
  return (
    <div className="lq" id="top">
      <V2Motion />

      {/* Loader: a rolling counter while the hero's pictures arrive (V2Motion lifts it). */}
      <div className="lq-loader" aria-hidden="true">
        {/* the logo plays its opening here: the figure's arms go up */}
        <LqLogo play className="lq-loader__logo" />
        <div className="lq-loader__count">
          <span className="lq-loader__digits" data-lq-count>
            0
          </span>
          <span className="lq-loader__pct">%</span>
        </div>
        <p className="lq-loader__label">Loading the work</p>
        <div className="lq-loader__bar">
          <span />
        </div>
      </div>

      <header className="lq-bar">
        <a className="lq-bar__logo" href="#top" aria-label={`${v2.brand.name}, back to top`}>
          <LqLogo />
        </a>
        <nav className="lq-nav" aria-label="Main">
          <a href="#services">Services</a>
          <a href="#work">Work</a>
          <a href="#samples">Samples</a>
          <a href="#proof">Track record</a>
          <a href="#process">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="lq-btn lq-btn--accent lq-bar__cta" {...ig}>
          Message us
        </a>
        <details className="lq-menu">
          <summary aria-label="Menu">
            <span />
            <span />
          </summary>
          <div className="lq-menu__sheet">
            <a href="#services">Services</a>
            <a href="#work">Work</a>
            <a href="#samples">Samples</a>
            <a href="#proof">Track record</a>
            <a href="#process">How it works</a>
            <a href="#faq">FAQ</a>
            <a className="lq-btn lq-btn--accent" {...ig}>
              {v2.hero.primary}
            </a>
          </div>
        </details>
      </header>

      <main>
        {/* Hero: our live sites orbit over a planet's edge; the headline sits under them. */}
        <section className={`lq-hero${film.wide ? ' lq-hero--wide' : ''}`} aria-labelledby="lq-hero-title">
          <div className="lq-hero__sky" aria-hidden="true" />
          <div className="lq-hero__planet" aria-hidden="true" />
          <div className="lq-orbit" aria-hidden="true">
            <div className="lq-orbit__ring">
              {arc.map((w, i) => (
                <div className="lq-orbit__card" key={w.slug} style={{ '--n': i, '--of': arc.length }}>
                  {/* small thumbnails (440 px, ~20 KB each) at low priority: the cards are drawn ≤ 220 px wide, and
                      the page's script should win the connection (QA, 12 Dec 2026: the full shots made a slow
                      phone wait ~20 s) */}
                  <img src={`${base}/work/${w.slug}/thumb.jpg`} alt="" width="440" height="275" decoding="async" fetchPriority="low" />
                </div>
              ))}
            </div>
          </div>
          {/* The brand film, playing silently in a phone at the centre of the orbit (V2Motion starts it once the
              page is ready; scripts/make-hero-video.py makes the web copies). Tapping it opens the film with sound. */}
          <Film />
          {film.wide && <Film wide />}
          <div className="lq-hero__copy">
            <h1 id="lq-hero-title" className="lq-h1">
              {v2.hero.lines.map((l, i) => (
                <span key={i} className={`lq-line${i >= v2.hero.accentFrom ? ' lq-accent' : ''}`}>
                  <span>{l}</span>
                </span>
              ))}
            </h1>
            <div className="lq-hero__side">
              <p className="lq-lead">{v2.hero.text}</p>
              <div className="lq-ctas">
                <a className="lq-btn lq-btn--accent" {...ig}>
                  {v2.hero.primary} <span aria-hidden="true">→</span>
                </a>
                <a className="lq-btn lq-btn--ghost" href="#work">
                  {v2.hero.secondary}
                </a>
              </div>
            </div>
          </div>
          <p className="lq-scroll" aria-hidden="true">
            Scroll
          </p>
        </section>

        {/* Story: the problem, then the three steps, each with its phone screen. On wide screens one phone stays
            pinned and changes screen; on phones each step carries its own phone, so no screen is ever empty. */}
        <section className="lq-story" aria-label={v2.story.kicker}>
          <div className="lq-story__stage" aria-hidden="true">
            <div className="lq-phone lq-phone--stage">
              <div className="lq-phone__notch" />
              <div className="lq-phone__screen">
                {v2.story.steps.map((s, i) => (
                  <div className="lq-stage__screen" data-lq-screen={i} key={s.screen}>
                    <PhoneScreen kind={s.screen} base={base} work={site.work} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <ol className="lq-story__steps">
            {v2.story.steps.map((s, i) => (
              <li className="lq-step" data-lq-step={i} data-lq-in key={s.screen}>
                <Kicker light>{s.kicker}</Kicker>
                <h2 className="lq-step__title">{s.title}</h2>
                {s.text && <p className="lq-step__text">{s.text}</p>}
                <Phone screen={s.screen} className="lq-phone--inline" />
              </li>
            ))}
          </ol>
        </section>

        {/* Services: four cards that stack as you scroll. */}
        <section className="lq-services" id="services" aria-labelledby="lq-services-title">
          <div className="lq-wrap">
            <Kicker>{v2.services.kicker}</Kicker>
            <Title lines={v2.services.title} id="lq-services-title" />
            {v2.services.text && (
              <p className="lq-intro" data-lq-in>
                {v2.services.text}
              </p>
            )}
          </div>
          <ol className="lq-cards">
            {v2.services.items.map((s, i) => (
              <li className={`lq-card lq-card--${i % 2 ? 'light' : 'dark'}`} key={s.n} style={{ '--i': i }} data-lq-play>
                <div className="lq-card__body">
                  <p className="lq-card__tag">
                    {s.n} / {s.tag}
                  </p>
                  <h3 className="lq-card__title">{s.title}</h3>
                  {s.text && <p className="lq-card__text">{s.text}</p>}
                  <ul className="lq-ticks">
                    {s.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <a
                    className={`lq-btn ${i % 2 ? 'lq-btn--ink' : 'lq-btn--accent'}`}
                    href={s.href}
                    {...(s.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}
                  >
                    {s.cta}
                  </a>
                </div>
                <div className="lq-card__visual" aria-hidden="true">
                  <ServiceVisual kind={s.visual} base={base} work={site.work} />
                </div>
              </li>
            ))}
          </ol>
          {/* The full list, grouped (off: the cards' own points already list every service). */}
          {v2.services.all.length > 0 && (
          <div className="lq-wrap lq-all" data-lq-in>
            <h3 className="lq-all__title">{v2.services.allTitle}</h3>
            <div className="lq-all__groups">
              {[...new Set(v2.services.all.map((x) => x.group))].map((g) => (
                <div className="lq-all__group" key={g}>
                  <p className="lq-all__g">{g}</p>
                  <ul>
                    {v2.services.all
                      .filter((x) => x.group === g)
                      .map((x) => (
                        <li key={x.name}>{x.name}</li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          )}
        </section>

        {/* Work: a sideways gallery of the live sites (pinned and scroll-driven on wide screens, a swipe row on
            phones). */}
        <section className="lq-work" id="work" aria-labelledby="lq-work-title">
          <div className="lq-work__pin">
            <div className="lq-wrap lq-work__head">
              <div>
                <Kicker light>{v2.work.kicker}</Kicker>
                <h2 id="lq-work-title" className="lq-h2 lq-h2--light" data-lq-in>
                  <span className="lq-line">
                    <span>{v2.work.title}</span>
                  </span>
                </h2>
              </div>
              <a className="lq-btn lq-btn--accent" {...ig}>
                {v2.work.cta}
              </a>
            </div>
            <div className="lq-gallery" data-lq-play>
              <ul className="lq-gallery__track">
                {site.work.map((w, i) => (
                  <li className="lq-shot" key={w.slug} style={{ '--i': Math.min(i, 5) }}>
                    <a href={w.url} target="_blank" rel="noopener">
                      <span className="lq-shot__img">
                        <img
                          src={`${base}/work/${w.slug}/desktop.jpg`}
                          alt={`${w.name}, ${w.what.toLowerCase()}`}
                          width="960"
                          height="600"
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="lq-shot__meta">
                        <span className="lq-shot__name">{w.name}</span>
                        <span className="lq-shot__what">
                          {w.type} · {w.what}
                        </span>
                        <span className="lq-shot__n">{String(i + 1).padStart(2, '0')}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="lq-gallery__bar" aria-hidden="true">
                <span />
              </div>
            </div>
          </div>
        </section>

        {/* Design samples: sites we made ourselves to show range (data/samples.js); each opens under /samples/. */}
        <section className="lq-samples" id="samples" aria-labelledby="lq-samples-title">
          <div className="lq-wrap">
            <Kicker>{samples.kicker}</Kicker>
            <Title lines={samples.title} id="lq-samples-title" />
            <p className="lq-intro" data-lq-in>
              {samples.text}
            </p>
            <SampleCards base={base} reveal home />
            <a className="lq-btn lq-btn--ghost lq-samples__all" href={`${base}/samples/`}>
              {samples.all} <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        {/* Proof: our own facts, counting up. */}
        <section className="lq-proof" id="proof" aria-labelledby="lq-proof-title">
          <div className="lq-wrap">
            <Kicker>{v2.proof.kicker}</Kicker>
            <Title lines={v2.proof.title} id="lq-proof-title" />
            {v2.proof.text && (
              <p className="lq-intro" data-lq-in>
                {v2.proof.text}
              </p>
            )}
            <dl className="lq-facts" data-lq-play>
              {v2.proof.facts.map((f) => (
                <div className="lq-fact" key={f.label} data-lq-in>
                  <dt className="lq-fact__label">{f.label}</dt>
                  <dd className="lq-fact__value">
                    <span data-lq-num={f.value}>{f.value}</span>
                    {f.suffix}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {v2.reviews.show && (
          <section className="lq-reviews" aria-labelledby="lq-reviews-title">
            <div className="lq-wrap">
              <Kicker light>{v2.reviews.kicker}</Kicker>
              <Title lines={v2.reviews.title} light id="lq-reviews-title" />
              <ul className="lq-quotes">
                {v2.reviews.items.map((r, i) => (
                  <li className={`lq-quote${r.sample ? ' lq-quote--sample' : ''}`} key={i} data-lq-in>
                    {/* a placeholder says so, and carries no star rating: nobody gave one */}
                    {r.sample ? (
                      <p className="lq-quote__tag">Sample</p>
                    ) : (
                      <p className="lq-quote__stars" aria-label="5 stars">
                        ★★★★★
                      </p>
                    )}
                    <blockquote>{r.quote}</blockquote>
                    <p className="lq-quote__who">
                      <strong>{r.name}</strong> {r.business}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* How it works: four steps; the picture beside them follows the step on screen. */}
        <section className="lq-process" id="process" aria-labelledby="lq-process-title">
          <div className="lq-wrap lq-process__grid">
            <div>
              <Kicker>{v2.process.kicker}</Kicker>
              <Title lines={v2.process.title} id="lq-process-title" />
              <ol className="lq-psteps" data-lq-play>
                {v2.process.steps.map((s, i) => (
                  <li className="lq-pstep" data-lq-pstep={i} key={s.title} style={{ '--i': i }}>
                    <span className="lq-pstep__n">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lq-process__pic" aria-hidden="true">
              {v2.process.steps.map((s, i) => (
                <img
                  key={s.shot}
                  data-lq-pic={i}
                  src={`${base}/work/${s.shot}/desktop.jpg`}
                  alt=""
                  width="960"
                  height="600"
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
          </div>
        </section>

        <section className="lq-faq" id="faq" aria-labelledby="lq-faq-title">
          <div className="lq-wrap lq-faq__grid">
            <div>
              <Kicker>{v2.faq.kicker}</Kicker>
              <Title lines={v2.faq.title} id="lq-faq-title" />
              {v2.faq.text && <p className="lq-intro">{v2.faq.text}</p>}
            </div>
            {/* one answer open at a time (the shared name does that without any script), the first one to begin with */}
            <div className="lq-qa" data-lq-play>
              {v2.faq.items.map((f, i) => (
                <details key={f.q} name="lq-faq" open={i === 0} style={{ '--i': i }}>
                  <summary>
                    {f.q}
                    <span aria-hidden="true" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lq-contact" aria-labelledby="lq-contact-title">
          <div className="lq-contact__glow" aria-hidden="true" />
          <div className="lq-wrap lq-contact__grid">
            <div>
              <Kicker>{v2.contact.kicker}</Kicker>
              <Title lines={v2.contact.title} id="lq-contact-title" />
              {v2.contact.text && <p className="lq-intro">{v2.contact.text}</p>}
              <ul className="lq-dots" data-lq-play>
                {v2.contact.points.map((p, i) => (
                  <li key={p} style={{ '--i': i }}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="lq-dm" data-lq-in>
              <Phone screen="dm" className="lq-phone--dm" />
              <a className="lq-btn lq-btn--accent lq-btn--big" {...ig}>
                {v2.contact.cta} <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lq-foot">
        <div className="lq-wrap lq-foot__grid" data-lq-play>
          <div>
            <LqLogo stacked className="lq-foot__logo" />
            <p>{v2.footer.line}</p>
          </div>
          <div>
            <p className="lq-foot__h">Services</p>
            {v2.services.items.map((s) => (
              <a key={s.n} href="#services">
                {s.tag}
              </a>
            ))}
          </div>
          <div>
            <p className="lq-foot__h">Get in touch</p>
            <a {...ig}>Instagram {site.contact.display}</a>
            <a href={`${base}/samples/`}>Design samples</a>
          </div>
        </div>
        <p className="lq-wrap lq-foot__small">
          © {new Date().getFullYear()} {v2.brand.name}
        </p>
      </footer>

      {/* The film with sound, opened from the hero's phone. */}
      <div className="lq-player" role="dialog" aria-modal="true" aria-label="The Extra Hands film" hidden>
        <button type="button" className="lq-player__close" data-lq-film-close aria-label="Close the film">
          <span aria-hidden="true">×</span>
        </button>
        <video
          controls
          playsInline
          preload="none"
          data-src={`${base}/v2/film/full.mp4`}
          data-poster={`${base}/v2/film/poster.jpg`}
          data-src-wide={film.wide ? `${base}/v2/film/full-wide.mp4` : undefined}
          data-poster-wide={film.wide ? `${base}/v2/film/poster-wide.jpg` : undefined}
        />
      </div>

      {/* Phones: the two actions stay within thumb's reach. */}
      <div className="lq-dock">
        <a className="lq-btn lq-btn--ghost" href="#work">
          Our work
        </a>
        <a className="lq-btn lq-btn--accent" {...ig}>
          Message us
        </a>
      </div>
    </div>
  );
}
