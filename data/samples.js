// Design samples: sites we designed and built ourselves to show range (owner, 13 Dec 2026). They are not client
// work (that is in data/site.js, `work`), and each one is for a made-up brand: the page itself says so.
// The home page's "Design samples" section and the /samples/ page both read this list. A new sample is one entry
// here plus its page in app/samples/<slug>/ (with <SampleTag />) and either a `scene` (a small live animation,
// drawn in components/v2/SampleCards.jsx) or a picture at public/samples/<slug>.jpg
// (scripts/make-sample-shots.py takes the pictures).
export const samples = {
  kicker: 'Design samples',
  title: ['Same team,', 'different looks.'],
  text: 'Real designs, mostly for made-up brands. Open one and play with it.',
  all: 'See all samples',
  open: 'Open the sample',
  items: [
    {
      slug: 'swathi',
      scene: 'swathi',
      name: 'Swathi does it all',
      style: 'A portfolio with a secret',
      text: 'Move over her face and a lens shows the four jobs she does, one at a time.',
      real: true, // a real person's page, not a made-up brand
    },
    {
      slug: 'pendulum',
      scene: 'pendulum',
      name: 'Tinker Home Repairs',
      style: 'Bold and playful',
      text: 'A weight swings across the page and answers every question.',
    },
    {
      slug: 'pass',
      scene: 'pass',
      name: 'Slow Sunday Yoga',
      style: 'A story you pull',
      text: "A yoga teacher's pass on a lanyard. Pull it, flip it, follow her story.",
    },
    {
      slug: 'boutique',
      scene: 'boutique',
      name: 'The Friday Rack',
      style: 'Quiet and clever',
      text: 'A boutique where the model changes outfit with the word. Take a hanger and she wears it.',
    },
    {
      slug: 'hamper',
      scene: 'hamper',
      name: 'Tied Up Nicely',
      style: 'Loud and playful',
      text: 'A gift shop covered in stickers. Drag them into the basket and the bow ties itself.',
    },
  ],
};
