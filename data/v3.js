// Words for the staff-pass design sample at /samples/pass/ (the lanyard-pass story, after ruslanlabs.store/motion
// at the owner's request, 2 Dec 2026).
// Since 13 Dec 2026 (owner: "make each sample a made-up brand") the page is for Nook & Desk, a coworking space we
// invented to show the design. Nothing here is a claim about a real business: the desks, plans and spaces are
// made up, the pictures are drawings (scripts/make-pass-art.py), the tag on the page says "Made-up brand", and
// the last step says so in words and leads to The Extra Hands.
import { site } from './site';

export const v3 = {
  brand: 'Nook & Desk',
  madeUp: 'Nook & Desk is a made-up brand. Design sample by The Extra Hands.',
  person: { hello: 'Your desk is ready', role: 'Member pass', photo: '/samples/pass/member.svg' },
  back: { big: '120', label: 'desks under one roof', years: 'Open 24/7', note: 'Wi-Fi · Coffee · Meeting rooms' },
  tag: { big: '4', small: 'spaces' },
  // the screen in step 3
  slides: [
    { slug: 'hot-desks', name: 'Hot desks', type: 'sit anywhere' },
    { slug: 'meeting-room', name: 'Meeting rooms', type: 'book by the hour' },
    { slug: 'phone-booth', name: 'Phone booths', type: 'for quiet calls' },
    { slug: 'cafe', name: 'The café', type: 'coffee on the house' },
  ],
  tickets: [
    { title: 'Day pass', sub: 'walk in, plug in', tone: 'accent' },
    { title: 'Hot desk', sub: 'any desk, all month', tone: 'paper' },
    { title: 'Fixed desk', sub: 'yours, with a locker', tone: 'ink' },
    { title: 'Team room', sub: 'for 4 to 8 people', tone: 'paper' },
  ],
  steps: [
    { title: 'A desk whenever you need one.', line: 'Coworking for freelancers and small teams.', cta: 'Turn the pass over' },
    { title: '120 desks, open all day.', line: 'Fast Wi-Fi, good coffee and quiet corners.', cta: 'See the spaces' },
    { title: 'Four kinds of space.', line: 'An open floor, meeting rooms, phone booths and a café.', cta: 'See the plans' },
    { title: 'Pick a plan.', line: 'By the day or by the month.', cta: 'Get your pass' },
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
      ? `Hi The Extra Hands! I run ${shop}. I saw the Nook & Desk sample and I'd like a site like that.`
      : "Hi The Extra Hands! I saw the Nook & Desk sample and I'd like a site like that.",
};
