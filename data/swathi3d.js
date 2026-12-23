// Words for "Swathi in 3D" at /samples/swathi-3d/: a second portfolio page for Swathi, built around a 3D cartoon
// character who stays in the middle of the screen while the page scrolls through what Swathi does (owner,
// 17 Dec 2026). The stops are the owner's own list: building websites, running ads, support, social media, profit
// and loss. They are never numbered or counted. The character is a cartoon we made (a drawing turned into a 3D
// model, see scripts/3d/), not a likeness of her. Facts only: 8 years and 100+ websites are the team's line
// (data/v2.js). The little scenes beside her are drawings of the kind of work, with no figures or client names.
export const swathi3d = {
  name: 'Swathi',
  cta: 'Work with me',
  hint: 'Scroll',
  // `side`: where the little scene sits, and so which way she turns to look at it
  // `lines`: the title as a phone shows it, each line filling the screen's width: [words, how wide they are at a size of 1]
  stops: [
    { id: 'hello', kicker: 'Meet', title: 'Swathi', lines: [['Meet', 2.36], ['Swathi', 3.19]], text: 'Scroll, and she will walk you through her week.', side: 'none' },
    { id: 'web', kicker: 'She is', title: 'Building websites', lines: [['Building', 3.72], ['websites', 4.14]], text: 'Shops, studios, resorts. Designed, built and kept running.', side: 'right' },
    { id: 'ads', kicker: 'She is', title: 'Running the ads', lines: [['Running', 3.83], ['the ads', 3.34]], text: 'The right people see the business, and the spend stays watched.', side: 'left' },
    { id: 'support', kicker: 'She is', title: 'Doing support', lines: [['Doing', 2.63], ['support', 3.65]], text: 'Something needs changing? Tell her. It gets done.', side: 'right' },
    { id: 'social', kicker: 'She is', title: 'Handling social media', lines: [['Handling', 4.07], ['social media', 5.68]], text: 'Posts planned, made and out on time.', side: 'left' },
    { id: 'pnl', kicker: 'She is', title: 'Minding profit and loss', lines: [['Minding', 3.75], ['profit and loss', 6.47]], text: 'What came in, what went out, and what is left.', side: 'right' },
    { id: 'end', kicker: '8 years · 100+ websites', title: 'Need her on your side?', lines: [['Need her', 4.17], ['on your side?', 5.9]], text: '', side: 'none' },
  ],
  support: { ask: 'Can we change the banner?', reply: 'Done.' },
  other: 'See her other page',
  madeBy: 'A design sample by The Extra Hands.',
};
