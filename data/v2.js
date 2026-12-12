// Words for /v2/ (the long-scroll version, laid out after legacylinqdigital.com at the owner's request, 30 Nov 2026).
// The structure follows that site; every word here is our own and every claim is ours: no copied text, reviews,
// numbers or pictures.
// Facts (owner, 12 Dec 2026): 100+ websites; 8 years (the team's own line); websites on Shopify, WordPress or any
// kind; Google, Meta and Myntra ads; P&L management; backend, call and chat support teams (people they provide).
// No AI or automation: messages and calls are answered by the support team, never by a bot.
import { site } from './site';

export const v2 = {
  // The agency's new name (owner, 12 Dec 2026). The Instagram contact stays @swathi_krithvi until the owner says
  // otherwise.
  brand: { name: 'The Extra Hands', lead: 'The Extra', accent: 'Hands' },
  hero: {
    lines: ['Websites, ads', 'and the extra', 'hands to run', 'it all.'],
    accentFrom: 2, // lines from this index are in the accent colour
    text: 'Your website, your ads, your support team and your numbers, handled by one team. You run the business; we take care of the rest.',
    primary: 'Message us on Instagram',
    secondary: 'See the work',
  },

  story: {
    kicker: 'Why it matters',
    steps: [
      {
        kicker: 'The problem',
        title: "Customers can't buy from you if they can't find you.",
        text: 'Most people look you up before they buy. If you are not there, they buy from someone who is.',
        screen: 'search',
      },
      {
        kicker: 'Step 1 · Get found',
        title: 'We build a site that shows up.',
        text: 'A fast site on Shopify, WordPress or whatever suits you, made for phones and built so Google can find you.',
        screen: 'site',
      },
      {
        kicker: 'Step 2 · Get seen',
        title: 'We put you in front of buyers.',
        text: 'Ads on Instagram, Facebook, Google and Myntra, shown to the people most likely to buy from you.',
        screen: 'ad',
      },
      {
        kicker: 'Step 3 · Get orders',
        title: 'Then our team answers every message.',
        text: 'Our chat and call support team replies to DMs, WhatsApp messages and calls, so the owner never has to.',
        screen: 'chat',
      },
    ],
  },

  services: {
    kicker: 'What we do',
    // Wording pass (QA, 12 Dec 2026): each card's paragraph says what you get and its bullets say what it covers
    // (they used to say the same thing twice), and the services are no longer re-listed in every section.
    title: ['What we can take', 'off your hands.'],
    text: 'Pick one, or hand us all of it.',
    items: [
      {
        n: '01',
        tag: 'Websites and stores',
        title: 'Websites that sell',
        text: 'Made for phones first and built to turn visitors into orders, on whichever platform suits your business.',
        points: ['Shopify, WordPress or custom', 'Product pages, carts and enquiry forms', 'Built so Google can find you'],
        cta: 'See the sites we built',
        href: '#work',
        visual: 'sites',
      },
      {
        n: '02',
        tag: 'Ads',
        title: 'Ads that bring buyers',
        text: 'Set up, watched and adjusted, and shown to the people who buy from you.',
        points: ['Google Ads', 'Instagram and Facebook ads', 'Myntra and marketplace ads'],
        cta: 'Ask about ads',
        href: site.contact.href,
        visual: 'ads',
      },
      {
        n: '03',
        tag: 'Support teams',
        title: 'People who pick up',
        text: 'We provide the people. Your customers get answers and your orders keep moving while you run the business.',
        points: ['Call support team', 'Chat support for DMs and WhatsApp', 'Backend support team'],
        cta: 'Ask about a team',
        href: site.contact.href,
        visual: 'team',
      },
      {
        n: '04',
        tag: 'P&L management',
        title: 'Know what you make',
        text: "We keep your profit and loss in order, so you can see what came in, what went out and what's left.",
        points: ['Profit and loss kept up to date', 'Costs tracked against sales'],
        cta: 'Ask about P&L',
        href: site.contact.href,
        visual: 'pnl',
      },
    ],
    // The full list, shown under the cards.
    allTitle: 'Everything we do',
    all: [
      { name: 'Shopify stores', group: 'Websites' },
      { name: 'WordPress websites', group: 'Websites' },
      { name: 'Custom websites', group: 'Websites' },
      { name: 'Google Ads', group: 'Ads' },
      { name: 'Instagram and Facebook ads', group: 'Ads' },
      { name: 'Myntra and marketplace ads', group: 'Ads' },
      { name: 'Call support team', group: 'Teams' },
      { name: 'Chat support team', group: 'Teams' },
      { name: 'Backend support team', group: 'Teams' },
      { name: 'Profit and loss management', group: 'Numbers' },
    ],
  },

  work: { kicker: 'The work', title: 'Websites we built.', cta: 'Message us about yours' },

  proof: {
    // The old headline ("We count orders, not likes") promised orders and then showed other numbers.
    kicker: 'Track record',
    title: ["What we've done", 'so far.'],
    text: 'The sites above are a few of them.',
    facts: [
      { value: 8, suffix: '+', label: 'Years in the business' },
      { value: 100, suffix: '+', label: 'Websites made' },
      { value: 10, suffix: '', label: 'Services under one roof' },
    ],
  },

  // Off on the live page until real reviews arrive (owner, 30 Nov 2026). The cards below are labelled samples, not
  // anyone's words: replace each with a real review (quote, name, business), then set show to true.
  // On with placeholders at the owner's request (12 Dec 2026), to be replaced with real reviews. Each card is
  // marked "Sample" on the page while `sample` is true: they are not anyone's words, so they must not read as real.
  // To use a real review: put in the quote, name and business, and delete `sample: true` from that item.
  // Off again (owner, 12 Dec 2026: "remove the placeholder review section, we can include it later").
  reviews: {
    show: false,
    kicker: 'Reviews',
    title: ['What business owners', 'say about us.'],
    items: [
      { sample: true, quote: 'A client review will go here: what they needed, and what changed after we helped.', name: 'Client name', business: 'Business name' },
      { sample: true, quote: 'A client review will go here: what they needed, and what changed after we helped.', name: 'Client name', business: 'Business name' },
      { sample: true, quote: 'A client review will go here: what they needed, and what changed after we helped.', name: 'Client name', business: 'Business name' },
    ],
  },

  process: {
    kicker: 'How it works',
    title: ['From first message', 'to more customers.'],
    steps: [
      { title: 'Free chat', text: "Send us a message. We look at what you have and tell you what would help, and what wouldn't.", shot: 'kattam' },
      { title: 'Fixed plan', text: 'What we build, run or staff, how long it takes and the price, agreed before any work starts.', shot: 'mira-by-shilpa' },
      { title: 'We set it up', text: 'The site, the ads or the team, set up while you watch and tell us what to change.', shot: 'the-purple-passion' },
      { title: 'You grow', text: 'We keep it running for you, or hand it over with a short walkthrough. Your choice.', shot: 'ramya-shiva' },
    ],
  },

  faq: {
    kicker: 'FAQ',
    title: ['Questions owners', 'ask us.'],
    text: 'Still wondering about something? Ask us in a message. No sales pitch.',
    items: [
      {
        q: 'Can I start with just one service?',
        a: 'Yes. Start with one thing, a website or your ads, and add the rest when you need it.',
      },
      {
        q: 'Who do you work with?',
        a: 'Shops and brands that sell online, and local businesses that want more customers. The sites on this page include clothing, jewellery, skin care, travel, make-up and industrial businesses.',
      },
      {
        q: 'Do you provide people for support?',
        a: 'Yes. We provide call support, chat support and backend teams, so your customers get answers and your orders keep moving without you doing it all.',
      },
      { q: 'What does it cost, and how long does it take?', a: 'Both depend on the job. You get a fixed price and a timeline before any work starts.' },
      { q: 'How do I get started?', a: `Message us on Instagram at ${site.contact.display}. Tell us what you sell and what you need a hand with.` },
    ],
  },

  contact: {
    kicker: 'Free first chat',
    title: ["Let's get your", 'phone buzzing.'],
    text: "Send us a message on Instagram. Tell us what you sell and what you need a hand with, and we'll tell you how we'd help.",
    points: ['A fixed price before work starts', 'Start with one thing, add more later', 'Real people, not bots'],
    cta: `Message ${site.contact.display}`,
  },

  footer: {
    line: 'The extra hands your business needs. Made in Tamil Nadu.',
  },
};
