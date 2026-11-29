import Pendulum from '../components/Pendulum';
import Scenes from '../components/Scenes';
import { site } from '../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';
const contactLink = { href: site.contact.href, target: '_blank', rel: 'noopener' };

function Brand() {
  return (
    <a className="brand" href="#top" aria-label={`${site.name}, back to top`}>
      <span className="brand__tile" aria-hidden="true">
        {site.mark}
      </span>
      <span className="brand__name">
        swathi <span>digital</span>
      </span>
    </a>
  );
}

export default function Home() {
  return (
    <>
      <Scenes />
      <header className="bar">
        <Brand />
        <a className="pill pill--dark" {...contactLink}>
          {site.contact.label}
        </a>
      </header>

      <main id="top">
        <Pendulum questions={site.questions} answer={site.answer} mark={site.mark}>
          <div className="pd-foot">
            <p className="pd-tag">{site.tagline}</p>
            <a className="pd-link" href="#services">
              See what we do
            </a>
          </div>
        </Pendulum>

        {/* What we do: each row swings in from a pivot and settles. */}
        <section className="services" id="services" aria-labelledby="services-title">
          <h2 id="services-title" className="section-title">
            One team for the site, the store and the ads.
          </h2>
          <ol className="svc-list">
            {site.services.map((s, i) => (
              <li className="svc" key={s.title} data-enter style={{ '--i': i }}>
                <span className="svc__cord" aria-hidden="true" />
                <div className="svc__card">
                  <p className="svc__q">{s.q}</p>
                  <p className="svc__a">{site.answer}</p>
                  <h3 className="svc__title">{s.title}</h3>
                  <p className="svc__text">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Work: each card drops on its cord and sways to rest. */}
        <section className="work" id="work" aria-labelledby="work-title">
          <h2 id="work-title" className="section-title section-title--light">
            Sites that are live right now.
          </h2>
          <ul className="work-row">
            {site.work.map((w, i) => (
              <li className="job" key={w.slug} data-enter style={{ '--i': i }}>
                <span className="job__cord" aria-hidden="true" />
                <a className="job__card" href={w.url} target="_blank" rel="noopener">
                  <span className="job__shots">
                    <img
                      className="job__desk"
                      src={`${base}/work/${w.slug}/desktop.jpg`}
                      alt={`${w.name} on a desktop screen`}
                      width="1440"
                      height="900"
                      loading="lazy"
                      decoding="async"
                    />
                    <img
                      className="job__phone"
                      src={`${base}/work/${w.slug}/phone.jpg`}
                      alt={`${w.name} on a phone`}
                      width="780"
                      height="1688"
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="job__meta">
                    <span className="job__type">{w.type}</span>
                    <span className="job__name">{w.name}</span>
                    <span className="job__what">{w.what}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works: the steps tick in like a pendulum clock. */}
        <section className="how" aria-labelledby="how-title">
          <h2 id="how-title" className="section-title">
            How it works.
          </h2>
          <ol className="steps" data-enter>
            {site.steps.map((s, i) => (
              <li className="step" key={s.title} style={{ '--i': i }}>
                <span className="step__tick" aria-hidden="true" />
                <span className="step__n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* The close: a second, smaller pendulum. */}
        <Pendulum
          as="h2"
          compact
          questions={[{ text: 'Need something else?', href: '#top' }]}
          answer={site.answer}
          mark={site.mark}
        >
          <div className="pd-foot">
            <a className="pill pill--dark pill--big" {...contactLink}>
              Message us on {site.contact.channel}
            </a>
            <p className="pd-tag">{site.contact.display}</p>
          </div>
        </Pendulum>
      </main>

      <footer className="foot">
        <Brand />
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
      </footer>
    </>
  );
}
