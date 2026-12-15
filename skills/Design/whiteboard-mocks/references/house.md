# House folder: what a product gives the skill

One folder per product, kept with the project's private work (never inside this skill). Start from
`examples/house/` (a `HOUSE.md` template and a `house.css` with a phone frame and a desktop window).

## HOUSE.md

Product and person; brand and look; words; hard rules for every mockup; demo data rules; builders (which model, how
many at once, machine limits, `PW` and `CHROME` for mocks.cjs); boards per screen and what the owner's marks mean;
precedent screens to match; where local notes and vote logs go. The template lists each section.

## Mockup files: the contract with mocks.cjs

- One HTML file per mockup in `<dir>/out/<id>.html`. Ids: `00` (base) and `00-<state>` in `base/out/`;
  `<band>-01` ... `<band>-25` in `<band>/out/`.
- The element to capture carries `data-mock`: a phone, a browser window, a desktop app, a watch face, a component, or
  a strip of several screens for a flow. Its size sets the unit for rows and board layout; every mockup in a round
  has the same size as the base.
- Themes: `mocks.cjs` sets `<html data-theme="light">` or `"dark"` (names from `round.json`). The house CSS swaps its
  variables on `[data-theme=dark]`. Mockups use those variables, never raw colours for text, surfaces or lines.
- Scrolling content sits in an element with `data-scroll`. `data-safe-bottom="N"` on a frame reserves N px at its
  bottom (tab bar, home bar, footer) that content must not run under; `data-fold` on the frame says the content
  continues below on purpose.
- Link the house CSS by absolute `file://` path so files render from anywhere.

`render` reports: content under the safe bottom, text cut short with an ellipsis, and boxes running off sideways.

## Kit (optional, recommended)

A small script of helpers (icons in the product's line style, status bar, navigation, tab bar, `frame(body)`,
`page(html)`), so every builder makes the same chrome and only varies what the round asks.
