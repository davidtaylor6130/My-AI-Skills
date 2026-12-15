---
name: whiteboard-mocks
description: Make a round of design versions for an owner to pick from, graded by how similar each is to a base (default 25 each at 95, 90, 75, 50 and 25% similar). Works for any app or surface (phone, tablet, web, desktop, watch, a component, or a multi-screen flow) and any agent or model. Mockups are HTML, rendered to light and dark PNGs, checked for overflow and band drift, shown in chat, and laid out as captioned rows on a whiteboard (a local HTML board with like/dislike pens, or a claude.ai Whiteboard, or any board that takes positioned images). Use for "N versions of this screen", "mock rounds", "variants at 95/90/75%", "put mockups on the board". Exclude building the real product screen and single one-off mockups.
---

# Whiteboard mocks

A round is one screen (or one flow), a **base**, and **bands** of versions measured by how SIMILAR they are to the
base. The owner scans them on a board, marks what they like, and picks bits. Every version must differ from the base
and from its neighbours at real size, and be good enough to ship.

You orchestrate: write the round, get builders to make the bands, gate their work, show it, put it on the board.
Never change the product's code. Never write to a shared board until the owner says so.

Everything the round needs is in this folder: `scripts/mocks.cjs` (one CLI), `templates/board.html` (the local
board), `examples/house/` (a starting house), `references/` (builder brief, house contract, board adapters).
Requires Node 18+ and `playwright-core` (`npm i playwright-core` anywhere, or set `PW` to its path; `CHROME` to a
browser binary if none is installed). Check the setup once with `node scripts/mocks.cjs selftest`.

## Inputs (ask only for what is missing)

- **House folder**: the product's brand, words, hard rules, demo data, chrome CSS and helpers
  (`references/house.md`). Kept with the project's private work, never in this skill. No house yet: copy
  `examples/house/`, then rebuild its chrome from the product itself (theme files, real screenshots in `refs/`) until a
  base mockup and a real screenshot side by side are indistinguishable at arm's length.
- **Screen or flow**, and what the owner wants from this round, in their words.
- **Base**: today's screen with every change the owner already agreed, done the plainest way. Vary from that, not from
  an outdated screen, so every version is relevant.
- **Bands**: default `95 90 75 50 25`, 25 each, unless the house or the owner says otherwise.
- **Themes**: default light and dark (`round.json` `themes`); light only if the product has no dark mode.
- **Board**: where the owner reviews (house says per screen). The local `board.html` is always made.

## The bands

Judged by a person glancing at the row at real size, not by the builder's intent. Builders drift safe (a "75" has
read as a 90 before), so when unsure between two bands, build to the less similar one.

| Band | What may change | Test at a glance |
|---|---|---|
| 95 | ONE property of ONE element: a word, a size, a weight, a colour, spacing, an icon, or two neighbours swapped. | You find the change in two seconds next to the base. |
| 90 | ONE named area (from the round's area list) rebuilt; every other area identical. | You can name the area that changed. |
| 75 | Two or three areas rebuilt, or the order and grouping of areas changed. | "Same screen, redesigned", never "tweaked". If it could pass as a 90, it fails. |
| 50 | Same content and job, a new layout idea: what is biggest, what is on top, how things group. At most half the areas keep their base look. | Someone who knows the base needs a moment to recognise it. |
| 25 | A new answer to the screen's job. Only brand, type, tone, data and hard rules stay. | Nothing has to resemble the base. |

`mocks.cjs sim` gives each version's coarse distance from the base and FLAGs ones outside the band's range
(calibrated on a real round: medians 95:5, 90:17, 75:30, 60:39). It is a prompt to look, not a verdict. The 50 and
25 ranges are first guesses: after a round, note the medians and adjust `RANGE` in the script.

## Steps

1. **Read** the house and everything it names. If the board holds an earlier round, collect the owner's votes (local
   board: ask them to press Copy votes or Save marks into `board/marks.json`; other boards: `references/boards.md`)
   and log them in the house's local notes, never on the board.
2. **Write the round** in a new dir: `round.json` (`{"title": "<Screen>: <N> versions", "bands": [...], "themes":
   [...]}`, optional `cols`) and `ROUND.md`: the screen and its user; the base in words; the **area list** (3 to 6
   named areas the 90 and 75 bands count against); the data (obviously fake, figures that agree); words; other states
   allowed (an empty account, say) and how many per band; what must not change; the owner's words for this round.
3. **Build the base**: `base/out/00.html` (plus other states, `00-empty.html` ...) and today's pictures in `refs/` if
   useful. `node mocks.cjs render <round>/base`; fix every PROBLEM; look at it in every theme. Show the owner (step 6).
   When the owner is around, get a go before spending on bands.
4. **Builders, one per band.** If you can run parallel workers (subagents, background agents, other sessions of any
   model), give each band to one, using the model the house names; otherwise build the bands yourself one after
   another. Each builder's task: "Build band `<band>` of the round in `<round>`. Read
   `<this skill>/references/band-brief.md`, then `<round>/ROUND.md`, then `<house>/HOUSE.md`. Final message: your 5
   strongest ids and anything you could not do."
5. **Gate every band** before the owner sees it: `mocks.cjs sim <round> <band>`, then look at every row image in every
   theme. Send back or fix: rule breaks, anything not asked for, figures that disagree, versions that look like the
   base or a neighbour, versions in the wrong band, wireframe look, crowding or empty space, theme mistakes, cut text.
6. **Show the owner** each band as it passes: `mocks.cjs sheet <round> base|<band>` writes `sheets/<x>.png` (shows in
   any chat that displays images) and `sheets/<x>.html` (for chats that render HTML). Always give the path too. Never
   rely on a question dialog to show pictures.
7. **Board.** `mocks.cjs layout <round>` writes `board/board.json` (neutral layout) and `board/board.html` (open it in
   a browser: drag, zoom, Like and Dislike pens, Copy votes). That is the board when nothing else is set up. To put
   the round on a claude.ai Whiteboard or another tool, follow `references/boards.md`, once the owner says go.
   Visuals only on any board: no notes, to-dos or explanations.
8. **Report**: where the board is, counts, flags left and why, the 5 strongest per band, anything not done with the
   exact error.

## Layout (board points; unit = the base's size, e.g. 393 x 852 for a phone)

Per row image: `cols` units 40 apart (5 for units up to 500 wide, 3 up to 900, 2 up to 1300, else 1; or
`round.json` `cols`), so a phone row is 2125 wide. A band's rows sit side by side, captions under the first theme's
row, the other themes' rows below, all in a labelled container; the next band starts below. `layout` computes it all;
change it there, not by hand.
