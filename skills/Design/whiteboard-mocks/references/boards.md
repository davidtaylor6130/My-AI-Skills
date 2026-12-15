# Boards

`mocks.cjs layout <round>` writes `board/board.json`, the one source for every board:

```json
{"title": "...", "unit": [393, 852], "cols": 5,
 "elements": [{"type": "text", "size": "title|small", "text": "**95-01** Title\nChange", "wrap": 393, "x": 0, "y": 0},
              {"type": "image", "src": "95/rows/95-1-light.jpg", "alt": "...", "x": 0, "y": 0, "w": 2125, "h": 852},
              {"type": "container", "text": "95% similar: small optimisations", "x": -60, "y": 0, "w": 10905, "h": 2030}],
 "units": [{"id": "95-01", "x": 0, "y": 0, "w": 393, "h": 852}]}
```

Image `src` is relative to the round dir. Elements are in drawing order (containers before what sits on them).
`units` are the hit boxes of each mockup in every theme, for turning marks into votes.

## Local board (always)

`board/board.html`, from `templates/board.html`. Opens from disk in any browser, no server. Drag to move, wheel or
pinch to zoom, F to fit. The owner marks with the Like (green) and Dislike (red) pens; Copy votes copies lines like
`75-04 like` to paste to any agent; Save marks downloads `marks.json` (`{votes: [{id, mark}], marks: [...]}`). The
latest mark on a mockup wins. Marks live in that browser's storage until saved.

## claude.ai Whiteboard (claude-artifacts MCP)

Element shapes match board.json one to one.
1. Owner says go. Use the screen's existing board, or create one from the Whiteboard type (`guide`, then
   `create_from_type`) and follow the type's own data instructions if they differ from these.
2. `upload_asset` (25 files a call) every file board.json names; write `board/uploads.json` as
   `{"<src as in board.json>": "<url>"}`.
3. `db_query elements` (limit 1000): next free id (`eN`) and free y (max y + h, plus 400). `db_get board/meta`: save
   its data to `board/meta.json` untouched for the whole round; note its version.
4. For K = 0, 1, ...: `node mocks.cjs ops <round> --batch K --id <next> --y <free y> --meta board/meta.json
   --meta-version <v>` prints one `db_write` (49 elements plus the `board/meta` order). Send it; take the new meta
   version from the result for the next batch. One `db_write` at a time, 2 seconds apart. On a conflict, re-read and
   resend; never drop `ifVersion`.
5. `db_query elements` again and check the counts against board.json.
Owner pen marks there are elements whose type is not image, text, container or html: map each one's bounding-box
centre to a unit (shift by the same y offset) to get votes.

## Any other board (Miro, FigJam, Penpot, tldraw ...)

Upload the images board.json names with that tool, then create each element at its x, y, w, h in order: images as
images, `title`/`small` text as text (`**bold**` is the id), containers as frames or sections labelled with their text.
For votes, read the owner's marks or stickers and map their centres to `units`.
