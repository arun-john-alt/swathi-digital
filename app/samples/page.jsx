// /samples/: every design sample in one place (data/samples.js). Same look as the home page (../home.css), but a
// plain page: no loader and nothing that waits for a script, so it has the "lq-loaded" class from the start.
import '@fontsource/anton/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '../home.css';
import LqLogo from '../../components/v2/LqLogo';
import SampleCards from '../../components/v2/SampleCards';
import { samples } from '../../data/samples';
import { site } from '../../data/site';
import { v2 } from '../../data/v2';

const base = process.env.NEXT_PUBLIC_BASE || '';
const SITE = process.env.NEXT_PUBLIC_SITE;
const ig = { href: site.contact.href, target: '_blank', rel: 'noopener' };
const title = 'Design samples — The Extra Hands';
const description = "Sites we designed and built ourselves to show what's possible. Open one and play with it.";

export const metadata = {
  title,
  description,
  openGraph: {
    title, description, type: 'website', siteName: 'The Extra Hands', url: `${SITE}/samples/`,
    images: [{ url: `${SITE}/v2/og.jpg`, width: 1200, height: 630, type: 'image/jpeg', alt: 'The Extra Hands' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: [`${SITE}/v2/og.jpg`] },
};

export default function Samples() {
  return (
    <div className="lq lq-loaded">
      <header className="lq-bar">
        <a className="lq-bar__logo" href={`${base}/`} aria-label={`${v2.brand.name}, home`}>
          <LqLogo />
        </a>
        <a className="lq-bar__back" href={`${base}/`}>
          <span aria-hidden="true">←&nbsp;</span>Home
        </a>
        <a className="lq-btn lq-btn--accent lq-bar__cta" {...ig}>
          Message us
        </a>
      </header>

      <main className="lq-page">
        <div className="lq-wrap">
          <p className="lq-kicker">{samples.kicker}</p>
          <h1 className="lq-h1">
            {samples.title.map((l, i) => (
              <span key={l} className={`lq-line${i === samples.title.length - 1 ? ' lq-accent' : ''}`}>
                <span>{l}</span>
              </span>
            ))}
          </h1>
          <p className="lq-intro">{samples.text}</p>
          <SampleCards base={base} />
          <p className="lq-intro">
            Want a look like one of these, or something else entirely? Tell us what you sell and we&apos;ll take it from there.
          </p>
          <div className="lq-ctas">
            <a className="lq-btn lq-btn--accent lq-btn--big" {...ig}>
              {v2.hero.primary} <span aria-hidden="true">→</span>
            </a>
            <a className="lq-btn lq-btn--ghost lq-btn--big" href={`${base}/#work`}>
              See client work
            </a>
          </div>
        </div>
      </main>

      <footer className="lq-foot">
        <div className="lq-wrap lq-foot__grid">
          <div>
            <LqLogo stacked className="lq-foot__logo" />
            <p>{v2.footer.line}</p>
          </div>
          <div>
            <p className="lq-foot__h">The site</p>
            <a href={`${base}/`}>Home</a>
            <a href={`${base}/#services`}>Services</a>
            <a href={`${base}/#work`}>Client work</a>
          </div>
          <div>
            <p className="lq-foot__h">Get in touch</p>
            <a {...ig}>Instagram {site.contact.display}</a>
          </div>
        </div>
        <p className="lq-wrap lq-foot__small">
          © {new Date().getFullYear()} {v2.brand.name}
        </p>
      </footer>
    </div>
  );
}
