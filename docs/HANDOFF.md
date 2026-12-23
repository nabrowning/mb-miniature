# Handoff (parallel sessions)

The older root `HANDOFF.md` is the physical-build checkpoint; read it too. This file is the code handoff.

Repo: `nabrowning/mb-miniature` (not `mb-mini`). Live: https://nabrowning.github.io/mb-miniature/. Plain static app: `app.js`, `print-batch.js`, `index.html`, `project.json`. Tests: `node tests/<name>.mjs` (browser `.cjs` tests need playwright and a server on :8765).

## Shared piece API (app.js; use these, do not write new tooltips)
- `pieceRefAttrs(key,name)`: add to any element that references a piece; gives hover/focus tooltip and click-to-inspect. Keys look like `S:SN1` (unit:id).
- `pieceText(text,scope)`: turns piece IDs in text into piece refs.
- `pieceInfoFor(target)`: resolves tooltip data from `data-piece-ref`, `data-remaining-detail`, etc. Hover selector is `pieceHoverSelector`.
- `remainingInfoMarkup(info,detail)`: the tooltip/detail body. Data comes from `remainingLayoutInfo` (saved layout piece) or `printPickerInfo` (catalog piece).

## Cutting state (single source: `remainingItems()`)
Four separate concepts, never merge them:
| Concept | Field | Notes |
|---|---|---|
| Needs cutting | `remainingNeedsCut(a)` | include && !cut && !notUsing |
| Cut | `saved` cut record, `a.cut` | |
| Deferred / out of plan | `remainingInScope(a)` false | `saved.remainingFurnitureExcluded[unitId]`; does not touch piece state |
| Not using | `saved.remainingNotUsing[key]={id,name,unit,material,reason,recordedAt}` | `setRemainingNotUsing(key,reason)`, `restoreRemainingUse(key)` |

Selectors for other sessions: `remainingScopedNeedsCut(a)` (needs cutting AND furniture selected), `remainingInScope(a)`, `setRemainingScope(mode,only)` with mode `all|none|only`. Print planner should use `printableItems()` and `remainingInScope`.

Remaining-cut plans (CUT-18, CUT-20, CUT-21): a sheet is frozen once its PDF downloads (`sheet.printedAt`) or cutting from it starts (`sheet.cutFrom`: "I cut from" on that sheet, or a check in its own cut table). A check from any other list never freezes, tags or uses up any sheet, even one already being cut from. No code path moves a frozen sheet except "Unlock and repack". Unfrozen sheets regenerate through `scheduleRemainingRepack()` / `runRemainingRepack(kind)`; call `scheduleRemainingRepack()` after changing what is selected to cut.

## Tests
All 47 files in `tests/` pass at 5113ed2 (34 `*.mjs` with `node tests/<name>.mjs`; 13 browser `*.cjs`). Browser tests need playwright and a static server on :8765 from the repo root (`python3 -m http.server 8765 --bind 127.0.0.1`); `CHROME_PATH` picks the browser, `TEST_URL` overrides the address. There is no build step: GitHub Pages serves `main` as is. Bump `app.js?v=` in `index.html` with every app.js change so browsers drop the cached copy.

## Final QA (2026-12-22)
Two QA sessions; the second took over the first's qa worktree mid-rebase and finished it. Every QA fix below has a test that fails without it.

Bugs found and fixed (app):
- Deep link pasted into an open tab did nothing (a3f5c6e/nav-browser). A mistyped link (`#/explore/K`, `#/nowhere`) left the old page under the bad URL; it now opens the nearest real page and rewrites the URL (802d4de, nav-browser, nav-search).
- An automatic pack finishing took keyboard focus and half-typed sizes (remaining-keep-edits). Adding a scrap closed My scraps, and a tick in a sheet's table closed that sheet: fold memory keyed panels by summary text with counts; it now ignores numbers and the sheet tag (7d167b5, 7f1ee26).
- "I cut from A" with nothing ticked in A's own table tagged A "Cutting started" and hid "Printed". The tag now means some, not all, pieces ticked in that sheet's table (10b1e8e, remaining-autopack). `remainingSheetTag` is the one place.
- Toggling back to an earlier furniture selection restored the cached layout with a new `created` stamp; cached plans keep their first time (5459864, remaining-material-browser).
- A keyboard-focused piece's tooltip vanished when focus scrolled it into view, or when the page reflowed under the pointer (pointerout); faint outlines (cut, Not using, unselected) had no tooltip (5459864 and earlier, remaining-tooltip).
- Guide steps that glue nothing ("Fit SN1 and SN2", magnet catches) listed 0 pieces (1d10ab4, guide-piece-lists). Search missed walls & floors steps (ee36eb6, nav-search). Print batch Furniture/Find labels broke mid-word (06e54d4, print-browser).

The six browser tests that failed before the nav work: catalog-browser and not-using-browser had stale tests (port, Playwright SVG text, faint outlines); ux-browser and remaining-material-browser were written for the pre-CUT-18 "repack only on click" rule and were rewritten for frozen sheets; print-browser and remaining-tooltip found the two tooltip bugs above. No assertion was loosened; remaining-tooltip's E3 size is pinned to its saved placement.

New checks: `remaining-counts.mjs` (counts vs filters), `remaining-geometry.mjs` (348 real placements at 1/2/3 mm: whole mm, 2 mm minimum, thickness, grain, gap, inside usable scrap), `old-state-browser.cjs` with fixtures from acf36bf and e9092c1 (old saves load, every scrap free, old layout under Previous layouts, cut marks and Not using kept, migration runs once).

Checked in a Playwright browser (fresh profile, never Arc or real progress): 18 routes at 1440/820/390 px with no console errors or overflow; every disabled control explains itself on hover; selection, material and 1/2/3 mm gap changes regenerate unfrozen sheets with no long tasks; PDF download and "I cut from" freeze only their sheet; Unlock warns and keeps the old layout; Repack says "Same layout"; custom scraps are used before new stock; Fit a few pieces saves nothing; front + mirrored back PDF is 215.9 mm wide with the back an exact mirror; Sink guide rotate, drag, Reset, stable Next, Skip and Put back; all 25 build numbers labeled.

## Open questions
- Garden frame sizes: the QA brief said not to resize the garden strips, but Natalie's later C3 request (bbdda63, "Garden frame sizes are final") changed GL1/GL2 154 → 155 and GB1/GB2 203 → 202 mm. Kept, as the later explicit instruction; nothing was cut yet.
- "Cutting started" after "I cut from" alone: read the brief literally (no tag until a piece is ticked in that sheet's table); the sheet still shows "Cut from X" and stays frozen. Packing's test had expected the tag.
- Design dimensions page warns that Drawer counter, Fridge and Open shelf counter extend outside their floor and Tree overlaps Garden bed. Same text before the garden resize (6961a5a); draft-placement check with hard-coded bounds, not changed.
- Not done: 320 px phones wrap the top bar to 2-3 rows; "Pieces to cut" heading repeats the To cut tab; walls & floors guides use a "Skip for now" checkbox where furniture guides use a button; a step card repeats its title and caption inside the drawing.
