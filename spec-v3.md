# Swathi Digital, version 3 (/v3/): plan (2 Dec 2026)

Owner's brief: use https://ruslanlabs.store/motion/?reel=th-gold2 as the reference, with Swathi's own photo and
our own words, and make it work well on laptops and desktops as well as phones (the reference is a phone layout
stretched onto a laptop: a small card in the middle, text in a corner, a button across the whole width).

## What the reference does (studied 2 Dec 2026, desktop 1440 and phone 390)
A one-screen story in five steps, moved by one button:
1. A lanyard ID pass drops in from the top, swings and settles. Photo, "Hi, I'm Ruslan", "Designer", a barcode.
   Big line: "I've designed websites for 11 years." Button: "Turn the pass over". The pass can be dragged and flung.
2. The pass flips to a black back: "230 projects shipped, in the last five years". Button: "See the latest ones".
3. The pass shrinks to a corner; a price tag swings in; a yellow roller shutter rolls up on a screen and shows a
   moving site. Button: "How I make them".
4. A ticket printer prints three tickets (his products). Button: "Get the pack".
5. The tickets fall away; a second pass, "Guest", hangs next to his: "Nice to meet you. Where do I send the
   materials?" and an email field.
Warm grey paper ground, black, lanyard yellow; Bricolage Grotesque headlines, Inter text; "‹ Back" and "1 / 4".

## Content (ours, facts only)
Sources: Swathi's portfolio (`site.json`: "Web designer"), the team's line "8 years of experience, 50+ websites"
(Client Leads sheet, FAQ & replies), the 13 live sites (`data/site.js`), the four services the owner confirmed
(30 Nov), contact Instagram only (@swathi_krithvi). No prices, results or reviews (we have none).

| Step | Pass / scene | Headline | Line under it | Button |
|---|---|---|---|---|
| 1 | Front: "Swathi Digital · Pass", Swathi's photo, "Hi, I'm Swathi", "Web designer", barcode | We've built websites for 8 years. | Websites, Shopify stores, ads and AI for businesses in Tamil Nadu. | Turn the pass over |
| 2 | Back (ink): "50+" / "websites built" / "8 years" | 50+ websites so far. | Shopify stores, landing pages and full sites, made for phones first. | See the latest ones |
| 3 | Pass to the side; a tag swings in, "13 live now"; the shutter rolls up on a screen that cross-fades through the live sites (the screenshots are one screen tall, so no pan) | The latest ones are live. | Real stores and sites you can open: tap the one on screen. | What we do |
| 4 | A printer prints four tickets: Websites / Shopify stores / Google & Meta ads / AI & automation | Four things, one team. | Use one, or run them together. | Let's talk |
| 5 | Tickets drop away; a "Guest" pass hangs beside Swathi's; typing your shop's name writes it on the guest pass | Nice to meet you. | What do you sell? Tell us on Instagram. | Message @swathi_krithvi |

Brand: "Swathi Digital" top-left on every step (the main logo's word mark, small). "‹ Back" from step 2, "1 / 4".
Step 5's field ("Your shop's name", optional) writes on the guest pass as you type. The button copies a ready
message ("Hi Swathi Digital! I run <shop>. I'd like to talk about a website.") to the clipboard, says "Message
copied, paste it in Instagram", and opens @swathi_krithvi. Nothing is sent anywhere by the page (no backend).
Arrow keys and Enter don't move the steps while the field has focus.

Build notes (advisor review, 2 Dec): `min-height: 100svh` and let the page scroll when a short screen can't fit a
scene, so the button is never cut off; one `step` value drives every scene by classes and every step change cancels
pending timers (fast taps and Back always land in a valid scene); the photo is not lazy and the drop waits for it to
decode (with a timeout); the step-3 screenshots start loading at step 2; the flip keeps preserve-3d on the turning
element and the swing on an outer one, with nothing flattening in between; tickets are sized from the stage height
(four tickets is the tallest scene).

## Design
- Palette: paper `#ebe8e2` (the reference's warm grey), ink `#111`, white cards, and **Swathi orange `#ff6a2b`**
  in place of the reference's yellow (lanyard, shutter, first ticket, tag): our brand, same role.
- Type: Bricolage Grotesque (headlines, upright, 700/800) and Inter (text), self-hosted from npm.
- **Phones (< 760 px):** the reference layout: brand and counter on top, the stage in the top ~58% of the screen,
  headline, line and a full-width button at the bottom within thumb reach.
- **Tablets (760–1023):** the same column, bigger pass and type, the button not full width.
- **Laptops and desktops (≥ 1024):** two columns. Left (about 42%): step counter, huge headline, line, button, Back,
  and step dots, vertically centred. Right: the stage, full height, the lanyard hung from the top edge, the pass
  about twice the reference's size. Keyboard: → / Enter go on, ← goes back.
- Photo: `swathi.jpg` cropped 4:5 on her face and shoulders, 800 × 1000 (the pass draws it ≤ 330 px wide: 2.4×).
- Live sites on the screen in step 3: our `public/work/<slug>/desktop.jpg` screenshots (960 × 600).

## Motion (one idea: a pass on a lanyard; things hang, swing and print)
- Opening: the pass drops in on its lanyard, overshoots and swings to rest (spring physics, own code, no library).
- Signature: drag the pass anywhere, throw it; it swings back on its lanyard. The lanyard is a live curve from the
  top edge to the pass's clip.
- Step 2: the pass flips (3D turn) while swinging; the back counts up to 50+.
- Step 3: the pass shrinks to the side; the tag drops in on its string and swings; the shutter rolls up (slats) and
  the screen pans down each site, cross-fading to the next every few seconds.
- Step 4: the printer's light blinks and four tickets feed out one after another, each with a small settle.
- Step 5: the tickets fall away with a tumble; the guest pass drops in next to Swathi's; typing writes on it.
- Reduced motion: no drops or swings; steps cross-fade. No JavaScript: all five steps stacked as a plain page.
- Phones: no scroll-jacking; one screen, the button drives it; nothing wider than the screen.

## Checks before publishing
Six widths (360–1440): no sideways scroll, 44 px targets, no console errors. Every step at 360×640, 390×700,
390×844, 844×390 (phone sideways), 768×1024, 1280×720, 1366×768 and 1440×900: the button fully on screen, the
headline clear of the stage. Fast input (five quick presses; Back mid-flip and mid-print). Drag on touch, then the
button still works. Reduced motion; no JavaScript; WebKit if Playwright has it (else say Safari is untested);
production build at /swathi-digital/v3/.
