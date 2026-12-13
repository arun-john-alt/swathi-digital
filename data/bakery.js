// Words for the home-baker design sample at /samples/bakery/. Crumb & Candle is a brand we invented to show the
// design (14 Dec 2026): the bakes, sizes and steps are made up, there is no price, address, phone number or
// review, the tag on the page says "Made-up brand", and its button leads to The Extra Hands.
export const bakery = {
  brand: 'Crumb & Candle',
  madeUp: 'Crumb & Candle is a made-up brand. Design sample by The Extra Hands.',
  kicker: 'Home-baked cakes, made to order',
  title: 'Build your cake.',
  sizes: [
    { id: 'half', label: 'Half kg', note: 'serves 6', tiers: 1 },
    { id: 'one', label: '1 kg', note: 'serves 12', tiers: 2 },
    { id: 'two', label: '2 kg', note: 'serves 24', tiers: 3 },
  ],
  flavours: [
    { id: 'vanilla', label: 'Vanilla', sponge: '#f3d9a4', icing: '#fffaf0' },
    { id: 'chocolate', label: 'Chocolate', sponge: '#6b3f2a', icing: '#3d2217' },
    { id: 'red-velvet', label: 'Red velvet', sponge: '#b3263a', icing: '#fff4ee' },
    { id: 'pistachio', label: 'Pistachio', sponge: '#b9cf8c', icing: '#f4f8e6' },
  ],
  toppings: [
    { id: 'berries', label: 'Berries' },
    { id: 'sprinkles', label: 'Sprinkles' },
    { id: 'candles', label: 'Candles' },
    { id: 'flowers', label: 'Flowers' },
  ],
  bakes: [
    { icon: 'cupcake', name: 'Cupcakes', line: 'Boxes of six or twelve.' },
    { icon: 'loaf', name: 'Tea cakes', line: 'Banana, lemon, or plain butter.' },
    { icon: 'cookie', name: 'Cookies', line: 'Baked the morning you collect.' },
    { icon: 'tart', name: 'Fruit tarts', line: 'Whatever is in season.' },
  ],
  steps: [
    { title: 'Build it', line: 'Pick a size, a flavour and a topping.' },
    { title: 'Send it', line: 'Your order goes straight to the baker.' },
    { title: 'Collect it', line: 'Baked fresh for the day you choose.' },
  ],
  order: {
    title: 'This bakery is made up. The design is real.',
    text: "On a real baker's site, this button sends the order to WhatsApp. Bake from home? A site like this takes orders while you're busy baking.",
    cta: 'Get a site like this',
  },
};
