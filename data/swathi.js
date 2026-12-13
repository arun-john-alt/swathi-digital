// Words for "Swathi does it all" at /samples/swathi/: a portfolio page for Swathi, who is real (this one is not a
// made-up brand). Facts only: her roles are the owner's own words (15 Dec 2026: web designer, ads, handles the
// business backend, awesome mom, "and so many more things", so they are never counted); 8 years and 100+ websites
// are the team's line (data/v2.js); the sites shown are the live client sites (data/site.js). No quotes are put in
// her mouth.
// The idea is after landonorris.com (owner, 15 Dec 2026): a big cut-out portrait that answers the pointer, a
// signature that draws itself, giant type, the work in motion. His portrait gets a helmet; hers gets hats, because
// she wears a lot of them (the first version's "x-ray" lens was dropped: owner, 16 Dec 2026). Photos are hers;
// drawings, words and code are ours.
export const swathi = {
  name: 'Swathi',
  all: 'does it all',
  hint: { mouse: 'Move around her', touch: 'Tap a hat' },
  cta: 'Work with me',
  // `side`: which side of her face the pointer is on when she wears this hat (x, y: -1 or 1)
  roles: [
    { id: 'design', label: 'Web designer', side: [-1, -1] },
    { id: 'ads', label: 'Runs the ads', side: [1, -1] },
    { id: 'backend', label: 'Keeps the backend moving', side: [-1, 1] },
    { id: 'mom', label: 'Awesome mom', side: [1, 1] },
  ],
  note: { rows: ['she does it all · she does it all · she does it all · ', 'websites · ads · backend · mom · and then some · '] },
  // the statement rolls through these, one at a time: [plain words, the word in the accent]
  lines: [['Designing', 'websites'], ['Building online', 'stores'], ['Running the', 'ads'], ['Keeping the backend', 'moving'], ['Being an awesome', 'mom']],
  linesAfter: 'And a lot more.',
  work: { title: 'Websites she built.', hint: 'Tap one to open it' },
  end: { facts: ['8 years', '100+ websites'], title: 'Need her on your side?', madeBy: 'A design sample by The Extra Hands.' },
};
