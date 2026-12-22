# MB Miniature task board

**Baseline pushed** (2026-12-22, fed274d): main plus test fixes; all node tests in `tests/*.mjs` pass.
**Shared components pushed**: already on main (e3a4cd5 and earlier); API in docs/HANDOFF.md.

Each session edits only its own section. Log bugs found in another area under that area.

## Foundation (this session)
- [x] Reconcile repo: inspected all 7 remote branches. Six (animated-build-guides, clickable-miniature, paint-guide-small-stock, ribbon-hinge-guides, visible-assembly-piece-ids, compact-build-reviewed) are merged PRs #1-5, #7, 110+ commits behind main; features are on main. compact-build-player is open PR #6, an older variant superseded by merged #7. No unmerged work to pull.
- [x] Fix stale assertions in tests/print-app.mjs (label, notice, title).
- [x] Existing: shared piece tooltip/inspector, Show only, scroll preservation, Not using + reason, furniture scope (`saved.remainingFurnitureExcluded`).
- [x] Verified in browser (local server): GL2 selection keeps list scroll (catalog-results scrollTop unchanged) and shows an amber-labeled GL2 in the 3D render with tooltip; wood list 128 equals per-furniture sum.
- [ ] Decision to confirm: Wood/Cardstock tab totals ignore the furniture filter (tests/remaining.mjs pins this); the summary line shows "0 selected to cut · N remaining". Change only if wanted.
- [ ] Audit tooltips on print planner, search results, build guides.
- [ ] Regression tests for counts vs filters.

## Print
- (owned by print session)

## Packing
- (owned by packing session)

## Build content
- (owned by build content session)

## Nav/search
- (owned by nav session)

## QA
- (owned by QA session)
