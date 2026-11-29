# Swathi Digital: build spec (30 Nov 2026)

Owner's brief: use smartduke.studio/demo/pendulum as the inspiration: the same pendulum animation, colours and feel,
"Need a website? We got you. Need to manage your Google Ads? We got you. ...", then good scroll animations below.
Own code (the idea re-implemented, nothing copied from their bundle), own name and mark.

## Stack
Next.js 16.4.6 (App Router, `output: 'export'`, basePath `/swathi-digital`) + React 19.1.10, plain CSS, no motion
library on phones. Fonts self-hosted from npm: Archivo Black (display) and Archivo (text).

## Palette (measured from the reference)
orange `#ff6a2b` (ground), ink `#3a1306` (question text), cream `#fff8f1` (answer text, light grounds),
tile `#2a0c03` (the weight), deep `#241008` (dark sections).

## Content (facts only)
1. **Hero (the pendulum).** Questions, in order: "Need a website?", "Need to manage your Google Ads?",
   "Need to manage your Meta ads?", "Need to set up your Shopify?". Answer: "We got you." The cord splits the screen:
   the question in ink on one side, "We got you." in cream on the other; the question changes each time the swing
   comes back. Weight: a dark rounded tile with "SD". Under it: "Websites · Ads · Shopify", and "Let's talk".
2. **What we do.** Four rows, one per service, each a question with its answer.
3. **Work.** 13 live sites: the first five (Kattam, Tunic Closet, Vastara the Label, 10X Healthy Skin, Rave
   Adventures) plus the eight more from the team's "about us" list in the Client Leads sheet (Purple Passion, Mira by
   Shilpa, Ramya Shiva, Luxe by Colors, Posh Jewelery, Fashionn Library, Mukta Banerjee, Madhu Hydro Products), added
   30 Nov 2026 with each platform checked on the live site. Desktop + phone screenshots at 960 and 360 px wide.
   No ad results exist: none are shown or claimed.
4. **How it works.** Four plain steps.
5. **Close.** "Need something else? We got you." + the contact action.
Contact: Instagram @swathi_krithvi (confirmed by the owner, 30 Nov 2026).

## Logo (approved by the owner, 30 Nov 2026)
"swathi" in Archivo Black, the dot of the i a small tile hanging on a thread 9 degrees into its swing; DIGITAL in
Archivo semi-bold underneath, spaced to the same width. Outlined from the fonts by `brand/build_logo.py`, which writes
`public/brand/` (on dark, orange and cream, plus the icon), the favicon and `data/logo.js` (`components/Logo.jsx`).
Used in the header (word only; the tile swings on hover or tap), the footer and the loading screen (the full opening:
the word rises, the thread drops, the tile falls on and swings).

## Motion (one idea: things hang and swing)
- Opening: the pendulum is already swinging at first paint; headline readable from frame one; "Let's talk" tappable at once.
- Signature: grab and fling the weight (touch and mouse); it springs back into the swing.
- Tempo: a full swing is 3.4 s on a wide screen and faster on narrow ones (about 2.25 s on a phone), and there the
  weight tilts on its ring more than the cord leans, so the swing never looks lazy (owner, 30 Nov 2026).
- Desktop weight: a real 3D tile (three.js, `components/tile3d.js`), loaded after the page on wide screens with a
  mouse only; phones and any WebGL failure keep the CSS tile.
- Scroll scenes: section titles rise word by word; service cards drop a cord, swing in, "We got you." sweeps across,
  details rise, and scrolling makes them sway on their cords; the live sites hang from one rail and drift past
  endlessly (a hover, touch, swipe or focus eases them to a stop); process steps fill their line, tick, and rise with
  a big number behind; the close starts a second, small pendulum.
- Reduced motion / no JS: static "Need a website? We got you." split, everything visible.
- Phones: no pinning, no scroll-jacking; the hero is clipped so the swinging weight never widens the page.
