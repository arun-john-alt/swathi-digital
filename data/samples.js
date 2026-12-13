// Design samples: sites we designed and built ourselves to show range (owner, 13 Dec 2026). They are not client
// work (that is in data/site.js, `work`). The home page's "Design samples" section and the /samples/ page both read
// this list, so a new sample is one entry here plus its page in app/samples/<slug>/ and a picture at
// public/samples/<slug>.jpg (scripts/make-sample-shots.py takes the pictures).
export const samples = {
  kicker: 'Design samples',
  title: ['Same team,', 'different looks.'],
  text: "Every business needs its own look. These are sites we designed and built ourselves to show what's possible. Open one and play with it.",
  all: 'See all samples',
  open: 'Open the sample',
  items: [
    {
      slug: 'pendulum',
      name: 'The pendulum',
      style: 'Bold and playful',
      text: 'A weight swings across the screen and answers every question the same way. The 3D weight follows your pointer on a laptop.',
    },
    {
      slug: 'pass',
      name: 'The staff pass',
      style: 'A story you pull',
      text: 'An ID card hangs on a lanyard. Pull it, flip it, and the whole pitch plays out one step at a time.',
    },
  ],
};
