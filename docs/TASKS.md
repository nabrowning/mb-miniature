# MB Miniature task board

**Baseline pushed** (2026-12-22): main at e3a4cd5 plus test fixes; all node tests in `tests/*.mjs` pass.
Shared components: already on main (`pieceRefAttrs`, `pieceInfoFor`, `remainingInfoMarkup`; see docs/HANDOFF.md). Marker "shared components pushed" applies to the existing commit e3a4cd5.

Each session edits only its own section. Log bugs found in another area under that area.

## Foundation (this session)
- [x] Reconcile repo: main only; open PR #6 (compact-build-player) is superseded by merged #7. Other remote branches are merged history.
- [x] Fix stale assertions in tests/print-app.mjs (label, notice, title).
- [x] Existing: shared piece tooltip/inspector, Show only, scroll preservation, Not using + reason, furniture scope (`saved.remainingFurnitureExcluded`).
- [ ] Verify in browser: GL2 identification, list scroll on select, counts per material tab (needs playwright).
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
