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
    title: ['Everything your business', 'needs, one team.'],
    text: 'Pick one, or hand us all of it. The site, the ads, the people who answer your customers and the numbers behind it.',
    items: [
      {
        n: '01',
        tag: 'Websites and stores',
        title: 'Websites that sell',
        text: 'Shopify stores, WordPress sites and custom websites, made for phones first and built to turn visitors into orders.',
        points: ['Shopify, WordPress or custom', 'Product pages, carts and enquiry forms', 'Built so Google can find you'],
        cta: 'See the sites we built',
        href: '#work',
        visual: 'sites',
      },
      {
        n: '02',
        tag: 'Ads',
        title: 'Ads that bring buyers',
        text: 'Google, Instagram, Facebook and Myntra ads, set up and looked after, shown to the people who buy from you.',
        points: ['Google and Meta ads', 'Myntra and marketplace ads', 'Watched and adjusted as they run'],
        cta: 'Ask about ads',
        href: site.contact.href,
        visual: 'ads',
      },
      {
        n: '03',
        tag: 'Support teams',
        title: 'People who pick up',
        text: 'Call support, chat support and backend teams we provide, so customers get answers and orders keep moving while you run the business.',
        points: ['Call support team', 'Chat support for DMs and WhatsApp', 'Backend support team'],
        cta: 'Ask about a team',
        href: site.contact.href,
        visual: 'team',
      },
      {
        n: '04',
        tag: 'P&L management',
        title: 'Numbers you can trust',
        text: "We keep your profit and loss in order, so you always know what's coming in, what's going out and what's left.",
        points: ['Profit and loss kept up to date', 'Costs tracked against sales', 'A clear picture of what you make'],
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
    kicker: 'Proof',
    title: ['We count orders,', 'not likes.'],
    text: 'We judge our work by the enquiries and sales it brings in, not by how it looks in a portfolio.',
    facts: [
      { value: 8, suffix: '+', label: 'Years in the business' },
      { value: 100, suffix: '+', label: 'Websites made' },
      { value: 10, suffix: '', label: 'Services, one team' },
    ],
  },

  // Off on the live page until real reviews arrive (owner, 30 Nov 2026). The cards below are labelled samples, not
  // anyone's words: replace each with a real review (quote, name, business), then set show to true.
  reviews: {
    show: false,
    kicker: 'Reviews',
    title: ['What business owners', 'say about us.'],
    items: [
      { quote: 'Sample review. Replace with a real client quote.', name: 'Client name', business: 'Business' },
      { quote: 'Sample review. Replace with a real client quote.', name: 'Client name', business: 'Business' },
      { quote: 'Sample review. Replace with a real client quote.', name: 'Client name', business: 'Business' },
    ],
  },

  process: {
    kicker: 'How it works',
    title: ['From first message', 'to more customers.'],
    steps: [
      { title: 'Free chat', text: 'Send us a message. We look at what you have and tell you honestly what would help.', shot: 'kattam' },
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
        q: 'What does The Extra Hands do?',
        a: 'We build websites (Shopify, WordPress or custom), run Google, Meta and Myntra ads, provide call, chat and backend support teams, and manage your profit and loss.',
      },
      {
        q: 'Who do you work with?',
        a: 'Shops and brands that sell online, and local businesses that want more customers. The sites on this page include clothing, jewellery, skin care, travel, make-up and industrial businesses.',
      },
      {
        q: 'Do you provide people for support?',
        a: 'Yes. We provide call support, chat support and backend teams, so your customers get answers and your orders keep moving without you doing it all.',
      },
      { q: 'How much does it cost?', a: 'It depends on what you need. You get a fixed price before any work starts, so there are no surprises.' },
      { q: 'How long does it take to start?', a: 'It depends on the size of the job. The timeline is part of the plan we agree before we start.' },
      { q: 'How do I get started?', a: `Message us on Instagram at ${site.contact.display}. Tell us what you sell and what you need a hand with.` },
    ],
  },

  contact: {
    kicker: 'Free first chat',
    title: ["Let's get your", 'phone buzzing.'],
    text: "Send us a message on Instagram. Tell us what you sell and what you need a hand with, and we'll tell you how we'd help.",
    points: ['A fixed price before work starts', 'Websites, ads, support teams and P&L in one place', 'Real people, not bots'],
    cta: `Message ${site.contact.display}`,
  },

  footer: {
    line: 'Websites, ads, support teams and P&L management. The extra hands your business needs. Made in Tamil Nadu.',
  },
};
