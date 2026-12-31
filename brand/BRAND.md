# Coverplate

**Name.** The plate over an outlet: small, cheap, and enough to fail an inspection when it's broken. It also says what the product does, which is to deal with what is exposed. No product with this name turned up in a web search on 2026-12-31. coverplate.com showed a parked page, and coverplate.app, .io and .co didn't resolve. This was not a trademark search. The owner should have one done.

**Line.** Find it before the inspector does.

**Mark.** One outlet on a plate: two slots and a ground hole, cut out of a rounded plate. Files: `symbol.svg`, `symbol-one-colour.svg`, `wordmark.svg`. It is drawn on a 32-unit grid and stays readable at 16 pixels. Leave a slot's width of space around it. Don't tilt, outline or recolour it beyond the colours below.

**The idea.** Painters mark flaws on a wall with blue tape before the final walk-through. So do we. A torn strip of tape means "look here". It carries severity labels and nothing else, so it stays useful.

| Colour | Value | Use |
|---|---|---|
| Wall | #E3E8E0 | Page background, a pale painted wall |
| Plate | #FFFFFF | What you read or fill in |
| Ink | #1B2A2F | Text |
| Tape | #1A64A8 | Buttons, links, the mark |
| Life-threatening | #B3261E | Severity, always with the words |
| Severe | #9A4B00 | Severity, always with the words |
| Moderate | #6B5800 | Severity, always with the words |
| Note | #55626E | Severity, always with the words |

**Type.** Barlow Semi Condensed for headings (600 and 700) and Barlow for everything else (400 and 600). Its shapes come from road signs and plates. Both are open fonts, served from our own address.

**Layout.** Left aligned. Plates have a 10-pixel corner and a thin edge, no soft shadow. One main button on each screen.

**Voice.** Short, plain and specific. Say what is wrong and what to do about it. Never say a home "will pass", is "compliant" or is "certified". Say "likely to fail" and "the inspector decides".

**Pictures.** Real screens of the product. Drawings of faults are marked as drawings. No stock photos.

All drawings come from `node brand/draw.mjs`.

## The house on the home page
The first screen is a small house cut open (`src/client/cutaway.tsx`), with five faults an inspector would write down. Each label is a strip of tape, and tapping it opens the real question. The selected strip is blue. The wording, seriousness and repair come from the product's own rules, never typed into the page. Drawn with flat shapes, no gradients or shadows, so it stays a few kilobytes.
