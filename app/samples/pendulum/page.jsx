import Loader from '../../../components/Loader';
import Logo from '../../../components/Logo';
import Pendulum from '../../../components/Pendulum';
import Scenes from '../../../components/Scenes';
import Title from '../../../components/Title';
import WorkRail from '../../../components/WorkRail';
import { site } from '../../../data/site';

import SampleTag from '../../../components/SampleTag';

// /samples/pendulum/: a design sample (until 13 Dec 2026 this was the home page of the earlier Swathi Digital site).
const base = process.env.NEXT_PUBLIC_BASE || '';

export const metadata = {
  title: site.title,
  description: site.description,
  openGraph: { title: site.title, description: site.description, type: 'website' },
};

const contactLink = { href: site.contact.href, target: '_blank', rel: 'noopener' };

function Brand() {
  return (
    <a className="brand" href="#top" aria-label={`${site.name}, back to top`}>
      <Logo full label="" className="brand__logo" />
    </a>
  );
}

export default function Home() {
  return (
    <>
      <Loader />
      <Scenes />
      <SampleTag />
      <header className="bar">
        <Brand />
        <a className="pill pill--dark pill--beat" {...contactLink}>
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

        {/* What we do: each card's cord drops, the card swings in and settles, then "We got you." sweeps across it.
            Scrolling sets the cards swaying on their cords. */}
        <section className="services" id="services" aria-labelledby="services-title">
          <Title id="services-title">{site.servicesTitle}</Title>
          <ol className="svc-list" data-sway>
            {site.services.map((s, i) => (
              <li className="svc" key={s.title} data-enter style={{ '--i': i }}>
                <span className="svc__cord" aria-hidden="true" />
                <div className="svc__card">
                  <span className="svc__n" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="svc__q">{s.q}</p>
                  <p className="svc__a">{site.answer}</p>
                  <h3 className="svc__title">{s.title}</h3>
                  <p className="svc__text">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* How it works: a line fills under each step as it scrolls by, and its weight ticks like a clock. */}
        <section className="how" aria-labelledby="how-title">
          <Title id="how-title">{site.howTitle}</Title>
          <ol className="steps" data-enter>
            {site.steps.map((s, i) => (
              <li className="step" key={s.title} style={{ '--i': i }}>
                <span className="step__line" aria-hidden="true" />
                <span className="step__tick" aria-hidden="true" />
                <span className="step__big" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="step__n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* The brand above is invented; this is where the sample says so and shows real work. The sites hang from
            one rail and drift past, endlessly; a touch or a hover holds them still. */}
        <section className="work" id="work" aria-labelledby="work-title">
          <Title id="work-title" light>
            {site.workTitle}
          </Title>
          <p className="work__note">{site.workNote}</p>
          <WorkRail work={site.work} base={base} />
        </section>

        {/* The close: a second, smaller pendulum. */}
        <Pendulum
          as="h2"
          compact
          questions={[{ text: site.closing, href: '#top' }]}
          answer={site.answer}
          mark={site.mark}
        >
          <div className="pd-foot">
            <a className="pill pill--dark pill--big" {...contactLink}>
              {site.closingCta}
            </a>
            <p className="pd-tag">{site.contact.display}</p>
          </div>
        </Pendulum>
      </main>

      <footer className="foot">
        <a className="foot__logo" href="#top" aria-label={`${site.name}, back to top`}>
          <Logo full label="" />
        </a>
        <p>
          {site.madeBy}
        </p>
      </footer>
    </>
  );
}
