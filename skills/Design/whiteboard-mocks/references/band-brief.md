# Builder brief: one band of a mock round

You make the mockups for ONE band of a round. You were given the band, the round dir and this skill's path. Read, in
order: this file, `<round>/ROUND.md`, the house's `HOUSE.md` and every file it names, then look at the base pictures
in `<round>/base/png/` in every theme. Work only in `<round>/<band>/`. Never touch a board, the product's code,
version control, or another band's folder.

## What your band means

Similarity to the base, judged by a person glancing at the row at real size:

- **95**: ONE property of ONE element: a word, a size, a weight, a colour, spacing, an icon, or two neighbours swapped.
- **90**: ONE named area from ROUND.md's area list rebuilt; every other area identical.
- **75**: two or three areas rebuilt, or the order and grouping of areas changed. "Same screen, redesigned." If it
  could pass as a 90, it fails.
- **50**: same content and job, a new layout idea (what is biggest, what is on top, how things group). At most half
  the areas keep their base look.
- **25**: a new answer to the screen's job. Only brand, type, tone, data and the hard rules stay.

When unsure, push to the less similar reading. Builders drift safe and the owner notices.

## Every mockup

- The base's size and frame, the round's data with figures that agree, other states only as ROUND.md allows.
- Never add a feature, control, badge, chart, label or behaviour that ROUND.md and HOUSE.md do not list. An idea that
  needs one goes in your final message, not on the mockup.
- Right in every theme: use the house CSS variables, never raw colours for text, surfaces or lines.
- Visibly different from the base and from every other mockup in your band at real size. If you cannot see the
  change in the row image, it does not count.
- Each one a version you would defend. No filler, no jokes.

## Files

- `plan.md`: one-line ideas, one per mockup, spread across kinds of change (what is biggest; layout; how dates, money
  or status show; where actions sit; merging or splitting groups; order; density; colour and weight; words). Remove
  near-duplicates before building.
- `out/<band>-01.html` ... : one `data-mock` element each, built with the house kit; extra CSS in a `<style>` inside
  the file, scoped by a class. A small generator script is fine.
- `manifest.json`: `[{"id": "75-01", "title": "2 to 5 words", "change": "One plain sentence, at most 20 words: what
  differs from the base and what it is for."}, ...]` in id order.

## Check your work (mocks.cjs is in this skill's scripts/, run with the env HOUSE.md gives)

1. `node mocks.cjs render <round>/<band>`: fix every PROBLEM line.
2. `node mocks.cjs sim <round> <band>`: look hard at every FLAG. Too close to the base for your band: push it further.
   Too far: pull it back.
3. Look at every row image yourself in every theme (`rows/<band>-<k>-<theme>.jpg`). Fix alignment, uneven margins,
   crowded or empty areas, wireframe look, cut text, figures that disagree, look-alike neighbours, broken house rules.
   Re-render. Repeat until every mockup is one you would defend.

One browser at a time. Respect HOUSE.md's machine limits.

## Final message

Your 5 strongest ids, any idea left out because it needed a new feature, and anything you could not do with the exact
error. Nothing else.
