// Words for the staff-pass sample at /samples/pass/ (the lanyard-pass story, after ruslanlabs.store/motion at the
// owner's request, 2 Dec 2026). Our facts only, kept the same as the home page (data/v2.js): "Web designer"
// (Swathi's portfolio), 8 years, 100+ websites, the live sites (data/site.js), and services the owner confirmed.
// No AI or automation (owner, 12 Dec 2026): messages and calls are answered by people. Plan: spec-v3.md.
import { site } from './site';

export const v3 = {
  brand: 'The Extra Hands',
  person: { name: 'Swathi', hello: "Hi, I'm Swathi", role: 'Web designer', photo: '/v3/swathi.jpg' },
  back: { big: '100+', label: 'websites built', years: '8 years', note: 'Websites · Ads · Support · P&L' },
  tag: { big: String(site.work.length), small: 'live now' },
  tickets: [
    { title: 'Websites', sub: 'made for phones first', tone: 'accent' },
    { title: 'Online stores', sub: 'Shopify and WordPress', tone: 'paper' },
    { title: 'Google & Meta ads', sub: 'set up and looked after', tone: 'ink' },
    { title: 'Support teams', sub: 'people who pick up', tone: 'paper' },
  ],
  steps: [
    {
      title: "We've built websites for 8 years.",
      line: 'Websites, online stores, ads and support teams, handled by one team.',
      cta: 'Turn the pass over',
    },
    {
      title: '100+ websites so far.',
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
    shop ? `Hi The Extra Hands! I run ${shop}. I'd like to talk about a website.` : "Hi The Extra Hands! I'd like to talk about a website.",
};
