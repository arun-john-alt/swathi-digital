// Words for /v2/ (the long-scroll version, laid out after legacylinqdigital.com at the owner's request, 30 Nov 2026).
// The structure follows that site; every word here is our own and every claim is ours: no copied text, reviews,
// numbers or pictures. Facts only: "8 years, 50+ websites" is the team's own line (Client Leads sheet, FAQ & replies);
// the work list and services come from data/site.js and the owner (Websites, Shopify, Google and Meta ads, AI).
import { site } from './site';

export const v2 = {
  // The agency's new name (owner, 12 Dec 2026). The Instagram contact stays @swathi_krithvi until the owner says
  // otherwise.
  brand: { name: 'The Extra Hands', lead: 'The Extra', accent: 'Hands' },
  hero: {
    lines: ['Websites, ads,', 'Shopify and AI', 'that bring in', 'orders.'],
    accentFrom: 3, // lines from this index are in the accent colour
    text: 'We build the site, set up the store, run the ads and set up AI that answers every message. A small team in Tamil Nadu you can actually talk to.',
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
        text: 'A fast site made for phones, built so Google can find you and visitors can order or ask in one tap.',
        screen: 'site',
      },
      {
        kicker: 'Step 2 · Get seen',
        title: 'We put you in front of buyers.',
        text: 'Ads on Instagram, Facebook and Google, shown to the people most likely to buy from you.',
        screen: 'ad',
      },
      {
        kicker: 'Step 3 · Get orders',
        title: 'Then the messages start coming.',
        text: 'AI answers DMs and WhatsApp messages at any hour, so no enquiry waits until morning.',
        screen: 'chat',
      },
    ],
  },

  services: {
    kicker: 'What we do',
    title: ['Four ways we bring', 'you more customers.'],
    text: 'Use one, or run them together. Each is made to turn the right people into enquiries and orders.',
    items: [
      {
        n: '01',
        tag: 'Websites',
        title: 'Websites that sell',
        text: 'Custom sites that make you look like the best in town and lead every visitor to an order, a call or an enquiry.',
        points: ['Custom design, made for phones first', 'Order, booking and enquiry forms', 'Built so Google can find you'],
        cta: 'See the sites we built',
        href: '#work',
        visual: 'sites',
      },
      {
        n: '02',
        tag: 'Shopify stores',
        title: 'Stores that check out',
        text: 'Your Shopify store set up from your design: home, collections, product pages and a cart that works on a phone.',
        points: ['Store design and setup', 'Collections and product pages', 'A checkout that works on phones'],
        cta: 'See a store we built',
        href: '#work',
        visual: 'store',
      },
      {
        n: '03',
        tag: 'Google and Meta ads',
        title: 'Ads that fill your inbox',
        text: 'Instagram, Facebook and Google ads, set up and looked after, aimed at the people who buy from you.',
        points: ['Ad setup and copy', 'Aimed at the right people and places', 'Watched and adjusted as they run'],
        cta: 'Ask about ads',
        href: site.contact.href,
        visual: 'ads',
      },
      {
        n: '04',
        tag: 'AI and automation',
        title: 'AI that never misses a message',
        text: 'Auto-replies on WhatsApp and Instagram, a chat assistant on your site, and follow-ups that go out on their own.',
        points: ['Answers messages any time of day', 'A chat assistant on your website', 'Follow-ups that send themselves'],
        cta: 'Ask about AI',
        href: site.contact.href,
        visual: 'chat',
      },
    ],
  },

  work: { kicker: 'The work', title: 'Websites we built.', cta: 'Message us about yours' },

  proof: {
    kicker: 'Proof',
    title: ['We count orders,', 'not likes.'],
    text: 'We judge our work by the enquiries and sales it brings in, not by how it looks in a portfolio.',
    facts: [
      { value: 8, suffix: '+', label: 'Years building websites' },
      { value: 50, suffix: '+', label: 'Websites made' },
      { value: site.work.length, suffix: '', label: 'Live sites on this page' },
      { value: 4, suffix: '', label: 'Services, one team' },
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
      { title: 'Fixed plan', text: 'What gets built or run, how long it takes and the price, agreed before any work starts.', shot: 'mira-by-shilpa' },
      { title: 'We build it', text: 'You see it as it is made, and tell us what to change.', shot: 'the-purple-passion' },
      { title: 'You grow', text: 'We launch it and show you how to update it, or we keep looking after it for you.', shot: 'ramya-shiva' },
    ],
  },

  faq: {
    kicker: 'FAQ',
    title: ['Questions owners', 'ask us.'],
    text: 'Still wondering about something? Ask us in a message. No sales pitch.',
    items: [
      {
        q: 'What does The Extra Hands do?',
        a: 'We build websites and Shopify stores, run Google and Meta ads, and set up AI auto-replies and follow-ups, for businesses in Tamil Nadu.',
      },
      {
        q: 'Who do you work with?',
        a: 'Shops and brands that sell on Instagram and WhatsApp, and local businesses that want more people to find them. The sites on this page include clothing, jewellery, skin care, travel, make-up and industrial businesses.',
      },
      { q: 'How much does it cost?', a: 'It depends on what you need. You get a fixed price before any work starts, so there are no surprises.' },
      { q: 'How long does a project take?', a: 'It depends on the size of the job. The timeline is part of the plan we agree before we start.' },
      { q: 'Can I update the site myself?', a: 'Yes. We show you how in a short walkthrough, or we keep looking after it for you if you prefer.' },
      { q: 'How do I get started?', a: `Message us on Instagram at ${site.contact.display}. Tell us what you sell and what you want done.` },
    ],
  },

  contact: {
    kicker: 'Free first chat',
    title: ["Let's get your", 'phone buzzing.'],
    text: "Send us a message on Instagram. Tell us what you sell and what you want done, and we'll tell you what we would do.",
    points: ['A fixed price before work starts', 'You see the work as it is made', 'Websites, stores, ads and AI in one team'],
    cta: `Message ${site.contact.display}`,
  },

  footer: {
    line: 'Websites, Shopify stores, ads and AI that bring in orders. Made in Tamil Nadu.',
  },
};
