# MB Miniature — resume here

**Checkpoint: December 22, 2026 — kitchen shell glued.** This is a dated record of the real build, not a substitute for the app's live checkboxes. Read `AGENTS.md`, `project.json` (especially `architecture.buildSnapshot`, `cardstockPlan`, `base` and `stepOrder`) and `README.md`. Start on **Build → Check the rear corner tie** (step ID 62), unless the builder reports newer work or has already checked it off.

## What is physically confirmed

- Main balsa base is made and sturdy; both finished floors are made; kitchen floor glued over the cardstock flaps; garden floor attachment not reported. Kitchen right-edge extension is two glued craft sticks and was checked level enough.
- M1 (divider), M2 (kitchen back) and M3 (kitchen right) are cut from nominal 3 mm (1/8 in) stock; height 140 mm (5 1/2 in) from base. M1/M3 are about 151 mm (5 15/16 in) long; actual M2 width remains unmeasured. The common base plan is 17 × 6 1/2 in (about 432 × 165 mm); use the physical base, not the backing.
- M2 kitchen window hole is cut; the trimmed artwork fits **inside** it. Trim and permanent installation are not confirmed. Existing floral backsplash tested below; shelves go left of window.
- Bird artwork is trimmed to 48 × 81 mm (1 7/8 × 3 3/16 in). BD1 was cut from a planned 58 × 108 × 3 mm (2 5/16 × 4 1/4 × 1/8 in) blank; arch cut and artwork fits. M1 doorway is cut, no threshold; flat door fit verified. No confirmed hinge, swing, face trim or final artwork attachment.
- All three wooden walls have wallpaper glued. C1/C2/C3 are cut and their vertical faces glued. C1 rear vertical flap was removed; retain its wide underfloor flap and the rear floor excess folded up inside M2 and trimmed clear of the window. All three walls are glued to the base and to each other. Wood kitchen floor is glued over the cardstock flaps. Separate C4 rear corner tie, garden-side flap and garden floor attachment are not confirmed.
- Kitchen furniture mostly assembled; sink basically not assembled (builder clarified on Dec 22); revised cabinet-wide clay basin in app, with divider, pipe and rounded clay lining; check actual cabinet dimensions before cutting SN1–SN6; two wall shelf boards cut but shelves unassembled. Check actual furniture steps in app/with builder rather than assuming completions. Garden bed already made; preserve original furniture cuts.
- Relevant build references are already in the project photo gallery. Measurements from photos are estimates unless explicitly confirmed.

## Next physical action — leave kitchen fixed

1. Let the kitchen glue set. Check whether C4 is already in the M1/M2 corner. If missing, fit and attach the separate folded tie from above; do not lift the floor or pry walls apart.
2. Put the garden floor in place without glue, checking C3 lies flat and the future left/back frame rails have full support on the remaining balsa ledge. Glue garden flap and floor if not already attached.
3. Test the bird door against both actual floor heights with a temporary hinge; expose only the actual hinge landing if necessary.
4. Use the garden frame guide: check fully supported ledges, fit both bottom rails and copy their matching top rails, cut four matching uprights, glue both flat, add eight garden-facing card triangles (clip the rear GL3 pair clear of GB contact), trace/test loose plastic, mount both frames, reinforce their rear joints and front-left foot, then test strength before attaching plastic. If already mounted, fit panels in place. Use real measurements and do not detach the kitchen.

## Constraints to carry forward

- **Never repack automatically.** Only on explicit Repack remaining pieces request; do not move marked/cut stock or reset progress. Whole-mm hand cuts; no wood strip narrower than 2 mm; 1 mm default cutting gap, selectable 2 or 3 mm for explicit new repacks; existing layouts unchanged. Give both mm and inches (nearest 1/16 in where sensible).
- Keep old cut geometry, stable part IDs, completed steps and prior requests. Do not guess actual dimensions or mark unconfirmed work complete. Use physical parts as templates and test fit before irreversible cuts/glue.
- One short, clear action at a time, with visual guidance and exact glue surfaces. Function before decoration. No front wall; optional removable top. Existing build gallery is authorized; do not commit unrelated personal photos.
- Browser-local checks/edited sizes/layouts are not automatically synced through Git; export from Progress or Design & fit if needed. The committed snapshot seeds the reported physical progress; device-specific later edits remain separate.

## Dec 22 — Thermal print batch
App adds Pieces → Print batch, whole furniture or individual piece selection, deliberate reprints, quantities, 0–3 mm paper gaps, explicit optimization, labeled roll PDF and optional mirrored front/back templates. Project geometry, checklist status and saved wood stock plans are unchanged. Dated local profile snapshot: 215.9 mm width, 5 mm physical side margins, 2 mm lead/trail, X/Y scale 1.0, X translation −4.5 mm at PDF generation only; direct printer-ready PDF to jadens-print (driver offset 0), nominal PDF separately. No actual print performed. Tests: print-batch.mjs (22 garden pieces, gaps, pairs, bounds, PDF), print-app.mjs (catalog, holds, persistence, frozen preview, progress, route), workspace.mjs and existing node tests. print-browser.cjs is a browser acceptance test; run with a working Playwright Chromium.
