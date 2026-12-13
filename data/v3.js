// Words for the staff-pass design sample at /samples/pass/ (the lanyard-pass story, after ruslanlabs.store/motion
// at the owner's request, 2 Dec 2026).
// The page is for Slow Sunday Yoga, a brand we invented to show the design (owner, 13 Dec 2026: "make each
// sample a made-up brand"; 14 Dec: the first attempt, a coworking space, didn't say what it was about, so the
// pass is a person's again: a yoga teacher introduces herself, her classes are on the screen, and the tickets
// are class passes). Nothing here is a claim about a real business or person: Tara, the years and the classes
// are made up, the pictures are drawings (scripts/make-pass-art.py), the tag on the page says "Made-up brand",
// and the last step says so in words and leads to The Extra Hands.
import { site } from './site';

export const v3 = {
  brand: 'Slow Sunday Yoga',
  madeUp: 'Slow Sunday Yoga is a made-up brand. Design sample by The Extra Hands.',
  person: { hello: "Hi, I'm Tara", role: 'Yoga teacher', photo: '/samples/pass/tara.svg' },
  back: { big: '9', label: 'years of teaching', years: 'Since 2017', note: 'Small groups · All levels · Mats provided' },
  tag: { big: '4', small: 'classes' },
  // the screen in step 3
  slides: [
    { slug: 'morning-flow', name: 'Morning flow', type: 'wake up gently' },
    { slug: 'strength', name: 'Strength', type: 'build it slowly' },
    { slug: 'balance', name: 'Balance', type: 'steady on one foot' },
    { slug: 'rest', name: 'Breath & rest', type: 'wind down' },
  ],
  tickets: [
    { title: 'Drop-in', sub: 'one class, any day', tone: 'accent' },
    { title: 'Class pack', sub: 'ten classes, no rush', tone: 'paper' },
    { title: 'Monthly', sub: 'come as often as you like', tone: 'ink' },
    { title: 'One-to-one', sub: 'just you and Tara', tone: 'paper' },
  ],
  steps: [
    { title: "Hi, I'm Tara. I teach yoga.", line: 'Small classes for people who sit all day.', cta: 'Turn the pass over' },
    { title: '9 years on the mat.', line: 'Small groups, all levels, no pressure.', cta: 'See the classes' },
    { title: 'Four classes a week.', line: 'Flow, strength, balance and rest.', cta: 'See the passes' },
    { title: 'Pick your pass.', line: 'One class, or the whole month.', cta: 'Get your pass' },
    {
      title: 'This brand is made up. The design is real.',
      line: 'Want a site like this for your business? Tell us on Instagram.',
      cta: `Message ${site.contact.display}`,
      field: "Your shop's name (optional)",
      copied: 'Message copied: paste it in the Instagram chat.',
    },
  ],
  message: (shop) =>
    shop
      ? `Hi The Extra Hands! I run ${shop}. I saw the Slow Sunday Yoga sample and I'd like a site like that.`
      : "Hi The Extra Hands! I saw the Slow Sunday Yoga sample and I'd like a site like that.",
};
