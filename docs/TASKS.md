# MB Miniature task board

**Unavailable controls (all sessions):** never write the `disabled` attribute. Use `whyOff('plain reason')` (or `whyIf(condition,'reason')`) from app.js inside the tag, e.g. `'<button data-x'+whyIf(!ready,'Optimize the layout first.')+'>Download</button>'`. It gives aria-disabled, a title, a hover/focus/touch tooltip and aria-describedby. Reasons say what is wrong and what to do. `tests/unavailable-reasons.mjs` fails if a control has no reason.

**Baseline pushed** (2026-12-22, fed274d): main plus test fixes; all node tests in `tests/*.mjs` pass.
**Shared components pushed**: already on main (e3a4cd5 and earlier); API in docs/HANDOFF.md.

Each session edits only its own section. Log bugs found in another area under that area.

## Foundation (this session)
- [x] Reconcile repo: inspected all 7 remote branches. Six (animated-build-guides, clickable-miniature, paint-guide-small-stock, ribbon-hinge-guides, visible-assembly-piece-ids, compact-build-reviewed) are merged PRs #1-5, #7, 110+ commits behind main; features are on main. compact-build-player is open PR #6, an older variant superseded by merged #7. No unmerged work to pull.
- [x] Fix stale assertions in tests/print-app.mjs (label, notice, title).
- [x] Existing: shared piece tooltip/inspector, Show only, scroll preservation, Not using + reason, furniture scope (`saved.remainingFurnitureExcluded`).
- [x] Verified in browser (local server): GL2 selection keeps list scroll (catalog-results scrollTop unchanged) and shows an amber-labeled GL2 in the 3D render with tooltip; wood list 128 equals per-furniture sum.
- [x] Per Natalie (2026-12-22): Wood and Cardstock tab totals and the Build home "Pieces to cut" count now include only pieces that need cutting in the selected furniture (`remainingScopedNeedsCut`); each tab's furniture list already lists only furniture with pieces left in that material.
- [x] Tooltip audit (tooltip code only): hover/click verified on print planner queue and picker, search results, All pieces, cut layouts, cut-list cards. Fixed plain-text piece IDs in cut-list notes, search-result notes and build-order notes (`remainingNoteText`, `pieceText`). Known gaps: ranges like "C1–C3" in the cardstock sheet-size prompt are not linked; a piece's own ID in its own note links to itself.
- [x] Unavailable controls (2026-12-22): shared `whyOff`/`whyIf` helper in app.js (aria-disabled, title, aria-describedby, hover/focus/touch tooltip). All 23 `disabled` sites converted (print planner, sheet PDF buttons, Undo/Redo, Back/Next, Not-using and held-step checkboxes, locked design sizes). `tests/unavailable-reasons.mjs` fails on any bare `disabled` or a control without a reason (181 controls, 15 kinds). Locked-size wording ("fixed to match the pieces already cut") is inferred; fix if wrong.
- [ ] Regression tests for counts vs filters.

## Print
- [ ] (from nav, 820 px) In "Add pieces" the Furniture/Find row wraps its labels mid-word ("Furni/ture", "Fin/d"); stack the labels above their fields at narrow widths.
- [x] Print batch page (`#/print`, topbar "Print batch"): grouped by furniture; per-set checkbox = Foundation's deferred scope (`setRemainingInScope`, no parallel state); Remove set; +N remaining; Empty batch; chips for Printed / Cut / Deferred; Layout ↓ jump.
- [x] Printed record: `printState().printed[key]={at,sides}` in `mb-miniature-print-batch-v1` (old saves load with `{}`). "Mark N printed" empties those pieces from the batch, Undo restores. Never touches cut/Not using.
- [x] "Remaining" = needs cutting and no printed template (`printRemaining`). Add all = every printable piece.
- [x] PDF: `PrintBatch.printer` is the one snapshot of the printer profile (-4.5 mm X, scale 1/1, 2026-12-22). `pdf(sheet,{target:'jadens'|'plain'})`; raw `shift` throws. Buttons: "JADENS PDF" / "Other printer PDF".
- [x] Paper: back templates print ID only; no notes on paper; 100 mm ref in free space, else 50 mm, else 100 mm strip.
- [x] Front / Front + mirrored back as a visible radio pair.
- [x] Tests: `tests/print-output.mjs` (mirror geometry, unmirrored text, single correction, profile snapshot, PDF size), `tests/print-batch-state.mjs` (dedupe, set remove, defer, printed, undo, migration).
- [x] Browser check: live app (add set, arrange, Mark printed, Undo, Remove set, no console errors) and local (defer chair kept in batch, skipped in layout; front/back preview; mobile 390 px no overflow). App's JADENS PDF passes `jadens-print` dry run: 215.9 × 94 mm, rows match, driver offset 0.
- [ ] `tests/print-browser.cjs` updated but not run (playwright not installed here).
- Open, not code: real X/Y scale and shift are still provisional (photo estimates, ±1 mm). Re-measure after the next real print; when the profile changes, update `PrintBatch.printer` (tests/print-output.mjs fails until they match).
- For others: `printAddGroup(scopeId)` now skips printed pieces; `data-print-furniture` button text is "Add remaining to print batch".

## Packing
- [ ] (from nav, Pieces → To cut) The page heading "Pieces to cut" repeats the active "To cut" tab right above it, and the intro sentence restates what the buttons do; consider dropping both. Nav left them alone.
- [x] Part 1 (Natalie, CUT-17): saved sheets draw only selected, still-to-cut pieces; others stay as faint outlines in place; empty sheets collapse to one line; header/table/"on sheets · not on a sheet · need measuring" agree with "still to cut"; banner only for real problems, plain words. Test: `tests/remaining-selection.mjs`.
- [x] Repack diagnosis (live app, copy of Natalie's state): no feedback, 80–635 ms main-thread freeze, no console errors; a repeat click returned the identical cached layout, so it looked frozen. Fixed: busy state, status line, "Same layout" message, Web Worker.
- [x] Part 2 (CUT-18): sheets freeze on PDF download or first cut; unfrozen sheets regenerate automatically (selection, material, gap, stock, scrap use) in `packing-worker.js`; unplaced pieces place themselves on free scraps; "Unlock and repack" per frozen sheet. Tests: `tests/remaining-autopack.mjs`.
- [x] `packing.js`: guillotine + shelf candidates, wood/length/compact objectives, validated cache (`mb-miniature-pack-cache-v1`). On real pieces a 304 mm thick sheet now uses 8208 mm² instead of 24624 mm². Tests: `tests/packing.mjs`.
- [x] Your own scraps: "My scraps" has an Add scrap row (label, W × H mm, 3 mm or ~1.5 mm, grain); saved in `saved.customScraps`, part of `scrapInventory()` so packing and Print batch use them before new stock; Remove for your own ones only. Tests: `tests/scrap-finder.mjs`.
- [x] "Fit a few pieces" (Wood tab): tick pieces, pick 1/2/3 mm, see the smallest rectangle per thickness with grain ↔ and which free scraps it fits. Preview only, saves no layout (`saved.fitFinder` keeps the picks).
- [x] Freeze fix (Natalie, CUT-20): H and J showed "all cut" + "Cutting started" because Oven pieces cut long ago from other wood were checked off. A sheet now freezes only on PDF download, "I cut from" on that sheet, or a check in its own table; list check-offs freeze nothing and use up no scrap, and those pieces leave unfrozen sheets. Migration unfreezes every sheet, frees every scrap, keeps the old layout under Previous layouts. Tests: `tests/remaining-autopack.mjs`. Verified on a copy of your state: 11/11 scraps available, no tags, 76 cut marks unchanged.
- [x] "all cut" fix (Natalie, CUT-21): with only Walls selected, Scrap H read "all cut" though nothing was cut from it. In a copy of her state H held WB5/WB7 with a cut-from record for both: one was ticked in H's own table (same-looking checkbox above the list), and under CUT-20 the other list tick then counted toward H as well. A list tick now never counts toward any sheet; only a tick in that sheet's table, "I cut from" or a PDF download does. Table column now reads "Cut here" (checkbox label "Mark WB5 cut from Scrap H"). Migration (revision 3) drops every check-made cut-from record and keeps the layout under Previous layouts; cut marks unchanged. Tests: `tests/remaining-allcut.mjs` (fails on the old code).
- Print session: `saved.remainingPlans[kind]` shape unchanged. New optional fields: `sheet.printedAt` (set when a remaining-sheet PDF downloads), `sheet.cutFrom` (`{at,keys,scrap}`, cutting from that sheet) and `plan.retiredStock`. HANDOFF's "no repack except the button" rule now applies to frozen sheets only.

## Build content
- [x] Missing build number 10: on Dec 14 (2d60101) #10 was the kitchen right wall, which the default cutaway view hid with its label; the later UI-15 fix added the picker but never the label. Now all 25 numbered components label the cutaway and full-wall 3D scene (`tests/build-integrity.mjs`). The no-walls view still hides wall labels on purpose; the picker covers them.
- [x] Integrity test: every guide step names a real piece (cut part, hardware or modeled shape), no retired piece is in an active step, every active piece is installed by a step, furniture steps only wait on earlier steps, architecture prerequisites come earlier in `stepOrder`. Verified live (79369dc): 25/25 labels, sink hinges below SN1, shelves left, no console errors.
- [x] Sink redesign (BUILD-07) already implemented: SN1–SN6, clay liner SC1, pipe SP1, 17-step guide, isolated cut board. Dimensions match S5/S1–S3; no recut.
- [x] Garden frame (ARCH-11) already implemented: 8 whole-mm strips, grain along length, card triangles, strength check before plastic. Model sizes match the cut list.
- [x] Sink door hinges: the upper fabric tab landed on S2/S3's inside front corner exactly where SN2 is glued. Both tabs now sit below SN1 (`tabAt` in `p.hinges.doors.S`), drawn with SN1/SN2 ghosted; no piece sizes changed. Test checks every side-hinge landing is bare wood.
- [x] Staples as magnet contact (Natalie): magnet note, sink catch steps and gather lists say magnet + staple.
- [x] Sink divider step: cabinet ghosted in the upside-down drawing so SN1 and both supports show.
- [x] Wall shelves: installation text said "right of the kitchen window"; ARCH-08, step 44 and the model all say left. Text fixed; test guards it.
- Open, not code: the patio table's planned spot (x 111–154, y 109–143) is about 6 mm inside the bird door's 58 mm swing, whichever edge gets the hinge. Both are loose; step 54 already says to check for furniture collision. Not moved, since the hinge edge is chosen at the bench.
- [x] Garden floor from photo (2026-12-22): read 202.0 × 152.0 mm (7 15/16 × 6 in). How: rotated the HEIC upright (3024 × 4032), zoomed the steel L-square's inner-edge ticks (1/8 in). The board sits in the square's inner corner. Tongue: bottom edge 0.04 in above the 8 in tick, so 7.96 in = 202.1 mm. Body: left edge just past the 6 in tick, so 5.98 in = 151.9 mm. Under the clay the board's corner may hide ~2 mm of steel; below the clay the board edge sits right on the tongue's edge (the tongue measures a full 1½ in there), so zero = inner corner. The model has 203 × 151 (`p.floor.garden`), within 1 mm on both: floor, M1, strips (GL 154, GB 203, uprights 120), plastic panels (144 × 130, 193 × 130) and steps unchanged. Recorded in `architecture.floorFit.gardenMeasured`. Fixed three 3D/plan views that drew the garden floor 150 deep or hard-coded 203; they now read the floor size. No cut piece conflicts; no repack. Test: `tests/garden-floor.mjs`.

## Nav/search
- [x] Audit (15 routes x 390/820/1440 px): hash routing, Back/Forward, scroll/filter restore and breadcrumbs already existed and work; no horizontal overflow anywhere.
- [x] Top bar is one row below 1150 px (brand hidden, Search and Print batch collapse to icons under 560 px): Build/tool pages 84 → 44 px, Pieces pages 123 → 83 px at 390 px. Desktop unchanged (45 px).
- [x] More menu names the open tool page (Floor plan, Progress, ...), closes on Escape or outside click, is a full-width sheet on phones (at 320 px it used to open 192 px off-screen).
- [x] Jump targets (`scroll-margin-top`) clear the taller phone/tablet bar (92 px) so cutting boards, guides and object details no longer land under it.
- [x] Breadcrumb row only appears below the tabs (guide step, cutting sheet, selected piece), with in-app Back/Forward there; top-level pages have none (the tabs name them). Saves 32 px and a repeated "All pieces / All pieces / All pieces".
- [x] Search now finds tools (`adaptiveBuild.aids`: J-guides, clamp, square fence, ...), shows where each is used, keeps the last query when reopened (Ctrl/⌘ K), and Escape closes it. Piece results already use the shared tooltip (`[data-inspect]` in `pieceHoverSelector`).
- [x] Tests: `tests/nav-search.mjs` (search piece/furniture/step/tool, crumbs, 12 route round-trips, Back/Forward restore, no change to cutting data), `tests/nav-browser.cjs` (tool search to step URL, query kept, More menu close, filters and scroll restored, saved data unchanged). `tests/compact-nav.cjs` limits tightened.
- [ ] Not done: 320 px phones still wrap the bar to 2 to 3 rows (83/161 px); spacing and repeated-heading pass on page contents (needs coordination with the other sessions).
- Browser tests that already failed on main before the nav work (same errors on untouched 7ae00fc), left for their owners: `catalog-browser.cjs` (`#catalogContext` text), `not-using-browser.cjs` (`[data-repack="wood"]`), `print-browser.cjs` (ambiguous `.print-picker summary`), `remaining-material-browser.cjs`, `remaining-tooltip.cjs`, `ux-browser.cjs` (stops at line 9, "Dry-fit walls" next card).

## QA
- (owned by QA session)
