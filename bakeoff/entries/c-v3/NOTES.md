# v3 notes

## Why C wasn't impressive
C had the right idea and a template's execution.
- **The big idea was whispered.** "Meskhi" was dark green on dark green, cut off at the right and blocked by Tengo, so it read "Mes hi". He was a small, studio-lit cut-out with a pale halo, pasted on a flat colour. A third of the hero was empty.
- **One layout, seven times.** Small tracked label, number, headline on the left, empty right half, list. Impeccable's detector found 7 of those labels and 7 section numbers.
- **The proof was the quietest part.** $3M and EUR 5M were set at about 34px in a list, and the headline stats counted up through false values.
- **The good material was small.** A full room under an amber roof got a thumbnail.
- **The headline could belong to any agency.** "Faster growth. Leaner operations."

## What changed, and why
1. **He stands inside his own name.** The word fills the width and opens between the s and the k to make room for him, so it is huge and still readable. That opening is the only entrance animation, and it starts from a finished page.
2. **The portrait belongs to the scene.** Cut again from the 2400px file: backdrop modelled and subtracted, so hair keeps its strands and even the lens is see-through. Then relit: the grey shirt takes the green, light falls off to one side. The ridge behind him is his own Dolomites photo, graded.
3. **Numbers first, then the adjectives.** Results are set at up to 212px with one line of explanation each. The testimonials follow under "Then the adjectives", with the adjectives picked out. No counters, no carousel, no moving logo strip, so nothing needs a pause button.
4. **"Which of these sounds like your Monday?"** Services are written as the visitor's problem, not as a list of offerings.
5. **An actual table.** "Every side of the table" is a seating plan. Pick a chair, read what he did in it. Names, employers and dates are always visible. On phones, or without JavaScript, every story is printed in full.
6. **Whole fields of colour.** Forest, off-white, lichen, walnut brown, then the amber room full-bleed. One warm accent, used for actions.
7. **It ends as it starts.** The last screen repeats the hero with his surname in Georgian, and him adjusting his glasses: "Bring the problem. He'll take a look."

Type is Libre Caslon Condensed (display, italics) and Hanken Grotesk (text). C's Instrument Serif and Inter are the default pairing of the moment.

## Impeccable scores
Scored by me, the builder, not by an independent reviewer. Treat v3's as optimistic.

| Critique (0-4 each) | C | v3 |
|---|---|---|
| System status | 2 | 3 |
| Real-world language | 3 | 3 |
| User control | 1 | 4 |
| Consistency | 2 | 3 |
| Error prevention | 2 | 3 |
| Recognition over recall | 3 | 3 |
| Aesthetic, minimal | 2 | 3 |
| **Total (three heuristics n/a)** | **15/28** | **22/28** |

| Audit (0-4 each) | C | v3 |
|---|---|---|
| Accessibility | 2 | 4 |
| Performance | 3 | 3 |
| Theming | 3 | 3 |
| Responsive | 2 | 3 |
| Integrity | 2 | 4 |
| **Total** | **12/20** | **17/20** |

Detector findings left in v3 on purpose: italic serif headings (Tengo asked to keep them), tight leading on display-size quotes, and size and padding warnings the rendered page doesn't show (it can't resolve `clamp()` or masked logos).
I skipped Impeccable's direction lottery because the brief already fixed the direction.

## Checked
Chromium only, at 1440x900, 390x844 and 1920x1080, plus 320, 360, 834, 1024, 1366 and 2560 wide. Tracker by mouse, touch and keyboard with Escape. Eight dates from 4 December 2026 to 1 February 2027. No JavaScript, reduced motion, subfolder. axe found no WCAG A/AA violations, and text over images was measured separately (lowest 5.7:1).

## For Tengo to confirm
- **The toddler photo** (`assets/photos/personal/baby-tengo.jpg`) had no usage note. It is one `<figure>` in the About section if he'd rather not.
- **Photo captions** such as "Already sceptical." are my jokes, not facts from the brief.
- **Left out as unconfirmed:** the Rex testimonial (Jonathan Loesing's company is flagged in the brief) and the co-founder wording.
- **Interview links** come from `media.yaml`, which lists no confirmed-broken links but says some may be. I didn't open them.

## Known gaps
- Not tested in Safari, Firefox or on a real phone. The scroll drift only runs where the browser supports scroll-driven animation; elsewhere the page is simply still.
- On desktop, five of the six career stories need a click.
- The hand covers part of one Georgian letter in the closing screen, more so on phones.
- The toddler photo is only 568px wide, so it is a little soft on large sharp screens.
- The studio portraits are from 2018.
- After 28 December the tracker has no trips to show until the file is updated.
- No newsletter, blog, CV, speaker kit or video: no content or backend yet.
