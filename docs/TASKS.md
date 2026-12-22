# MB Miniature task board

**Baseline pushed** (2026-12-22, fed274d): main plus test fixes; all node tests in `tests/*.mjs` pass.
**Shared components pushed**: already on main (e3a4cd5 and earlier); API in docs/HANDOFF.md.

Each session edits only its own section. Log bugs found in another area under that area.

## Foundation (this session)
- [x] Reconcile repo: inspected all 7 remote branches. Six (animated-build-guides, clickable-miniature, paint-guide-small-stock, ribbon-hinge-guides, visible-assembly-piece-ids, compact-build-reviewed) are merged PRs #1-5, #7, 110+ commits behind main; features are on main. compact-build-player is open PR #6, an older variant superseded by merged #7. No unmerged work to pull.
- [x] Fix stale assertions in tests/print-app.mjs (label, notice, title).
- [x] Existing: shared piece tooltip/inspector, Show only, scroll preservation, Not using + reason, furniture scope (`saved.remainingFurnitureExcluded`).
- [x] Verified in browser (local server): GL2 selection keeps list scroll (catalog-results scrollTop unchanged) and shows an amber-labeled GL2 in the 3D render with tooltip; wood list 128 equals per-furniture sum.
- [x] Per Natalie (2026-12-22): Wood and Cardstock tab totals and the Build home "Pieces to cut" count now include only pieces that need cutting in the selected furniture (`remainingScopedNeedsCut`); each tab's furniture list already lists only furniture with pieces left in that material.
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
