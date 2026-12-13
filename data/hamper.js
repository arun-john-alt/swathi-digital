// Words for the gift-hamper design sample at /samples/hamper/. Tied Up Nicely is a brand we invented to show the
// design (15 Dec 2026): the gifts and sizes are made up, there is no price, address, phone number or review, the
// tag on the page says "Made-up brand", and its button leads to The Extra Hands.
// The idea is after rogerjunior.com (owner, 15 Dec 2026: build samples from real standout sites): a loud page of
// sticker drawings you can pick up and drag, tape banners across it, and a line that draws itself as you scroll.
// Here the stickers are gifts and dragging them into the basket builds a hamper. Drawings, words and code are ours.
export const hamper = {
  brand: 'Tied Up Nicely',
  madeUp: 'Tied Up Nicely is a made-up brand. Design sample by The Extra Hands.',
  tape: 'Tied up nicely · gift hampers · ',
  title: ['Pick the bits.', 'We tie the bow.'],
  hint: 'Drag things into the hamper. Or just tap them.',
  full: 3, // this many and the bow ties itself
  // x/y: where each sticker starts, as a share of the play area (laptop), then (phone)
  items: [
    { id: 'candle', name: 'A candle', at: [9, 20], phone: [4, 13], tilt: -10 },
    { id: 'mug', name: 'A mug', at: [84, 16], phone: [76, 11], tilt: 9 },
    { id: 'chocolate', name: 'Chocolate', at: [16, 62], phone: [3, 50], tilt: 7 },
    { id: 'plant', name: 'A small plant', at: [80, 58], phone: [64, 49], tilt: -6 },
    { id: 'soap', name: 'Handmade soap', at: [29, 82], phone: [40, 9], tilt: -14 },
    { id: 'tea', name: 'A tin of tea', at: [70, 84], phone: [5, 68], tilt: 12 },
    { id: 'cookies', name: 'Cookies', at: [3, 42], phone: [76, 80], tilt: 4 },
    { id: 'card', name: 'A card from you', at: [90, 38], phone: [36, 57], tilt: -8 },
  ],
  marquee: ['Go on, drag something', 'The candle is nice', 'Nobody ever regrets chocolate', 'Yes, the plant fits', 'Tap works too'],
  sizes: [
    { name: 'Little', line: 'Three things. A thank-you.' },
    { name: 'Proper', line: 'Five things. A birthday.' },
    { name: 'Ridiculous', line: 'Eight things. You forgot the anniversary.' },
  ],
  steps: ['You pick the bits.', 'We wrap, tie and write the card.', 'It lands on their doorstep.'],
  end: {
    title: 'This shop is made up. The design is real.',
    text: 'Sell gifts, hampers or return gifts? A site like this lets people build their own and send you the order.',
    cta: 'Get a site like this',
  },
};
