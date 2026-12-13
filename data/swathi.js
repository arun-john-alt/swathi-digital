// Words for "Swathi does it all" at /samples/swathi/: a portfolio page for Swathi, who is real (this one is not a
// made-up brand). Facts only: her four roles are the owner's own words (15 Dec 2026: web designer, ads, handles
// the business backend, awesome mom); 8 years and 100+ websites are the team's line (data/v2.js); the sites on the
// wall are the live client sites (data/site.js). No quotes are put in her mouth.
// The idea is after landonorris.com (owner, 15 Dec 2026): a big cut-out portrait with a reveal that follows the
// pointer over the face, a signature that draws itself, a giant statement, a scattered wall. Here the reveal shows
// her as a line drawing and switches between her four roles. Photos are hers; drawings, words and code are ours.
export const swathi = {
  name: 'Swathi',
  all: 'does it all',
  hint: { mouse: 'Move over her face', touch: 'Drag across her face' },
  cta: 'Work with me',
  // `side`: which side of her face the lens is on when this role shows (x, y: -1 or 1)
  roles: [
    { id: 'design', label: 'Web designer', side: [-1, -1] },
    { id: 'ads', label: 'Runs the ads', side: [1, -1] },
    { id: 'backend', label: 'Keeps the backend moving', side: [-1, 1] },
    { id: 'mom', label: 'Awesome mom', side: [1, 1] },
  ],
  note: { label: 'Signed, Swathi', rows: ['she does it all · she does it all · she does it all · ', 'websites · ads · backend · mom · websites · ads · backend · mom · '] },
  // [plain text, highlighted word] pairs
  statement: [['Designing', 'websites'], ['. Running the', 'ads'], ['. Keeping the', 'backend'], [' moving. And being an awesome', 'mom'], ['. All in one day.', '']],
  wall: { title: '100+ websites so far.', hint: 'Drag the wall around', offDuty: 'Off duty' },
  end: { facts: ['8 years', '100+ websites', '4 jobs at once'], title: 'Need one of her?', madeBy: 'A design sample by The Extra Hands.' },
};
