// Words for the boutique design sample at /samples/boutique/. The Friday Rack is a brand we invented to show the
// design (15 Dec 2026): the clothes and the weekly drop are made up, there is no price, address, phone number or
// review, the tag on the page says "Made-up brand", and its button leads to The Extra Hands.
// The idea is after hellomonday.com (owner, 15 Dec 2026: build samples from real standout sites): a line-drawn
// figure changes outfit as the headline word changes. The drawing, the words and the code are our own.
export const boutique = {
  brand: 'The Friday Rack',
  madeUp: 'The Friday Rack is a made-up brand. Design sample by The Extra Hands.',
  lead: 'We dress you for',
  // each word is an occasion, and an outfit
  looks: [
    { id: 'saree', word: 'Weddings', item: 'Silk saree', note: 'with a zari border' },
    { id: 'kurta', word: 'Fridays', item: 'Kurta set', note: 'with a dupatta' },
    { id: 'lehenga', word: 'Festivals', item: 'Lehenga', note: 'three tiers, full twirl' },
    { id: 'dress', word: 'Brunch', item: 'Midi dress', note: 'with pockets' },
  ],
  drop: { title: 'A new rack every Friday.', line: 'Small batches. When a piece is gone, it is gone.' },
  how: ['See it.', 'DM us.', 'Wear it.'],
  end: {
    title: 'This boutique is made up. The design is real.',
    text: 'Sell clothes on Instagram? A site like this shows the whole rack and takes orders while you pack parcels.',
    cta: 'Get a site like this',
  },
};
