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
3. **Work.** Swathi's five live sites (Kattam, Tunic Closet, Vastara the Label, 10X Healthy Skin, Rave Adventures),
   desktop + phone screenshots. No ad results exist: none are shown or claimed.
4. **How it works.** Four plain steps.
5. **Close.** "Need something else? We got you." + the contact action.
Contact: provisional (Instagram @swathi_krithvi) until the owner confirms the agency's own channel.

## Motion (one idea: things hang and swing)
- Opening: the pendulum is already swinging at first paint; headline readable from frame one; "Let's talk" tappable at once.
- Signature: grab and fling the weight (touch and mouse); it springs back into the swing.
- Scroll scenes, one per section: service rows swing in from a pivot and settle; project cards drop on their cords and
  sway to rest; process steps tick like a pendulum clock; the close starts a second, small pendulum.
- Reduced motion / no JS: static "Need a website? We got you." split, everything visible.
- Phones: no pinning, no scroll-jacking; the hero is clipped so the swinging weight never widens the page.
