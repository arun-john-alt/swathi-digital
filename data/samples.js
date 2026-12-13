// Design samples: sites we designed and built ourselves to show range (owner, 13 Dec 2026). They are not client
// work (that is in data/site.js, `work`), and each one is for a made-up brand: the page itself says so.
// The home page's "Design samples" section and the /samples/ page both read this list. A new sample is one entry
// here plus its page in app/samples/<slug>/ (with <SampleTag />) and either a `scene` (a small live animation,
// drawn in components/v2/SampleCards.jsx) or a picture at public/samples/<slug>.jpg
// (scripts/make-sample-shots.py takes the pictures).
export const samples = {
  kicker: 'Design samples',
  title: ['Same team,', 'different looks.'],
  text: 'Made-up brands, real designs. Open one and play with it.',
  all: 'See all samples',
  open: 'Open the sample',
  items: [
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
      slug: 'stay',
      scene: 'stay',
      name: 'Mistfall Cottages',
      style: 'Calm and slow',
      text: 'A hill stay where scrolling the page is a whole day, from dawn to a lit window at night.',
    },
    {
      slug: 'bakery',
      scene: 'cake',
      name: 'Crumb & Candle',
      style: 'Sweet and hands-on',
      text: 'A home baker where you build your cake on the page and watch it stack up.',
    },
  ],
};
