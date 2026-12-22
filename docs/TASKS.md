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
- (owned by print session)

## Packing
- [x] Part 1 (Natalie, CUT-17): saved sheets draw only selected, still-to-cut pieces; others stay as faint outlines in place; empty sheets collapse to one line; header/table/"on sheets · not on a sheet" agree with "still to cut"; banner only for real problems, plain words. Test: `tests/remaining-selection.mjs`.
- [x] Repack diagnosis (live app, copy of Natalie's state): no feedback, 80–635 ms main-thread freeze, no console errors; a repeat click returns the identical cached layout, so it looks frozen.
- [ ] Part 2 (approved): sheets freeze when their PDF is downloaded or a piece on them is cut; unfrozen sheets regenerate automatically on furniture/material/gap change, in a Web Worker with busy state; "Unlock and repack" per frozen sheet.
- [ ] `packing.js` (new, loaded before app.js): guillotine + shelf candidates, wood/length/compact objectives, validated cache. Not wired in yet.
- [ ] Scrap entry (custom sizes) and "fit a few pieces" compact finder.
- Print session: `saved.remainingPlans[kind]` shape is unchanged. Part 2 adds optional `sheet.printedAt` (set when its PDF downloads) and `plan.retiredStock`.

## Build content
- [x] Missing build number 10: on Dec 14 (2d60101) #10 was the kitchen right wall, which the default cutaway view hid with its label; the later UI-15 fix added the picker but never the label. Now all 25 numbered components label the cutaway and full-wall 3D scene (`tests/build-integrity.mjs`). The no-walls view still hides wall labels on purpose; the picker covers them.
- [x] Integrity test: every guide step names a real piece (cut part, hardware or modeled shape), no retired piece is in an active step, every active piece is installed by a step, architecture prerequisites come earlier in `stepOrder`.
- [x] Sink redesign (BUILD-07) already implemented: SN1–SN6, clay liner SC1, pipe SP1, 17-step guide, isolated cut board. Dimensions match S5/S1–S3; no recut.
- [x] Garden frame (ARCH-11) already implemented: 8 whole-mm strips, grain along length, card triangles, strength check before plastic. Model sizes match the cut list.
- [ ] Sink door hinges: upper fabric tab lands on S2/S3 inside front corner where SN2 is glued. Moving both tabs below SN1 (no new cuts).
- [ ] Staples as magnet contact (Natalie): record in magnet guidance.

## Nav/search
- (owned by nav session)

## QA
- (owned by QA session)
