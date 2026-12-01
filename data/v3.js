// Words for /v3/ (the lanyard-pass story, after ruslanlabs.store/motion at the owner's request, 2 Dec 2026).
// Our facts only: "Web designer" (Swathi's portfolio), "8 years, 50+ websites" (the team's own line, Client Leads
// sheet, FAQ & replies), the live sites (data/site.js), the four services the owner confirmed. Plan: spec-v3.md.
import { site } from './site';

export const v3 = {
  person: { name: 'Swathi', hello: "Hi, I'm Swathi", role: 'Web designer', photo: '/v3/swathi.jpg' },
  back: { big: '50+', label: 'websites built', years: '8 years', note: 'Websites · Shopify · Ads · AI' },
  tag: { big: String(site.work.length), small: 'live now' },
  tickets: [
    { title: 'Websites', sub: 'made for phones first', tone: 'accent' },
    { title: 'Shopify stores', sub: 'set up from your design', tone: 'paper' },
    { title: 'Google & Meta ads', sub: 'set up and looked after', tone: 'ink' },
    { title: 'AI & automation', sub: 'replies that never sleep', tone: 'paper' },
  ],
  steps: [
    {
      title: "We've built websites for 8 years.",
      line: 'Websites, Shopify stores, ads and AI for businesses in Tamil Nadu.',
      cta: 'Turn the pass over',
    },
    {
      title: '50+ websites so far.',
      line: 'Shopify stores, landing pages and full sites, made for phones first.',
      cta: 'See the latest ones',
    },
    {
      title: 'The latest ones are live.',
      line: 'Real stores and sites you can open: tap the one on the screen.',
      cta: 'What we do',
    },
    {
      title: 'Four things, one team.',
      line: 'Use one, or run them together.',
      cta: "Let's talk",
    },
    {
      title: 'Nice to meet you.',
      line: 'What do you sell? Tell us on Instagram.',
      cta: `Message ${site.contact.display}`,
      field: "Your shop's name (optional)",
      copied: 'Message copied: paste it in the Instagram chat.',
    },
  ],
  message: (shop) =>
    shop ? `Hi Swathi Digital! I run ${shop}. I'd like to talk about a website.` : "Hi Swathi Digital! I'd like to talk about a website.",
};
