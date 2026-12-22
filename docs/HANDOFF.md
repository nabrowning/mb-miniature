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
All 19 `tests/*.mjs` pass at baseline. Browser tests were not run (playwright missing) at baseline.

## Open questions
None for the user yet.
