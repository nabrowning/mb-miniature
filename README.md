# MB Miniature

A browser-based 1:19 kitchen and garden miniature planner. Open the GitHub Pages site, or serve this directory locally (e.g. `python3 -m http.server 8000`). The JSON is loaded over HTTP, not file://.

**Resuming in a new session?** Read [HANDOFF.md](HANDOFF.md) for the latest confirmed physical state, the next build step, pending work and preserved constraints.

## Where everything belongs

| File / location | Purpose |
| --- | --- |
| `project.json` | Canonical shared design: stock measurements/counts, floor and furniture dimensions, cut lists, grain, openings, draft/historical statuses, decisions and build workflow. |
| `app.js` | Drawing, layout/packing, geometry, interaction, and local state. No independent inventory values unless derived from project data. |
| `index.html` | HTML shell, styles, and app script cache version. |
| `README.md` | Project map, workflow, conventions and current limitations. |
| `AGENTS.md` | Instructions for anyone or any coding agent modifying the repository. |
| Browser local storage | Cut checkmarks, completed units, drawing checklists, grain settings, experimental dimensions. Export from Progress or Design & fit. Not automatically synced to GitHub. |

Do not commit personal photos, private details, or local backup files to this public repository. Record measurements and decisions as text in the canonical JSON instead.

## Current inventory (2026-12-07)

- Six large sheets, stack ~17 mm: nominal 3 mm for planning (average ~2.8 mm). Assumed to be existing 12 × 12 in stock; confirm face dimensions before cutting. Furniture and walls draw from the same stock, not six each.
- At least 20 small sheets, both grain directions (earlier ten-sheet sample stack ~15 mm): nominal 1.5 mm. Conservative usable area 148 × 98 mm; check actual edges.
- Previously recorded separate 12 × 8 in thin sheet, ~1.5 mm, quantity one previously recorded. User reports it appears the same thickness as the small sheets; plan at ~1.5 mm for both. Exact thickness, count and usable area have not been remeasured.
- Counts describe the reported stacks, not a verified tally of usable uncut material after prior appliance cuts. Check offcuts and remaining sheets.

## Working sequence

1. Record measurements, quantities and uncertainty in project.json; preserve historical cuts and do not upload personal photos.
2. Review Full miniature, Floor plan, Front views and Design & fit. Confirm actual appliance sizes and joints before approving new parts.
3. Update project.json cut lists and grain axes together; keep whole-mm cut sizes, 1 mm waste gaps and stable piece IDs. Update app.js only for rendering, calculation and workflow UI.
4. On Cutting boards choose the stock, verify the actual sheet dimensions and grain, choose a layout, then follow the drawing checklist. Cut one furniture unit or row at a time; label every piece and dry-fit before gluing.
5. Mark cuts and construction progress locally; export a backup. Local edits do not update GitHub or regenerate cut lists; record approved design changes in project.json.
6. Commit related data, code and documentation together. Update the index.html cache version when app.js changes. Verify layouts, fit and historical cuts before treating a draft as ready.

### Mandatory low-measurement assembly rule

Every design and build step must minimize measuring and guesswork. Use existing pieces as physical gauges, flush reference edges, flat assembly, removable spacers and reusable templates before resorting to ruler marks. Specify positioning, glue contacts, temporary pieces and a fit check; depict non-obvious setups in the animations. Measure once and transfer marks from a named edge when unavoidable. Review the physical assembly sequence before committing changes; preserve already-cut pieces and flag unresolved fit. See `AGENTS.md` for the binding repository instructions.

### Cutting rules

- All new piece sizes and pencil/ruler coordinates in whole millimeters; stock thickness may be fractional. Use 1 mm waste gaps, zero edge allowance, cut on waste side and sand to fit.
- Maintain stable IDs. Grain axes refer to original part dimensions: X first, Y second. Narrow legs, braces and drawer walls require grain along their length.
- Keep oven and fridge cut lists historical; do not remake them due to new stock estimates. The fridge is partially assembled; oven cut.
- Drafts are not cutting approval. Test the first drawer before duplicating it. Wall/window/door openings are deferred. Do not override actual measured parts with nominal CAD dimensions.
- Cutting layout checklists reset on a project version change unless a targeted migration preserves unaffected boards; cut and progress checkmarks persist. Check previously marked wood against the new layout.
- Validate JSON, whole-mm sizes, grain entries, joint clearances, sheet bounds/overlaps, shared stock capacity and both straight/grain-aligned layouts before approving cuts. The browser model is schematic and not a physical fit guarantee.

### Responsive cutting workspace

The cutting board opens fitted to the available width (including row and ruler labels). Use Detail zoom or the zoom controls, and scroll inside the board, to read small parts; isolate a row for easier marking. Names, IDs and dimensions appear inside each piece by default, with compact labels along narrow sticks. Tap a piece for its full description and exact X/Y marks. Row labels sit outside the wood. Screen zoom is for reading only, not a calibrated physical ruler. Wide tables scroll within the page on small screens. This display-only change does not alter project.json or reset saved drawing checklists. WB1–WB4 are 9 × 9 mm square blanks with a dashed corner-to-corner trim line; cut the squares first, then trim into right triangles. Keep extra triangles as spares. No board coordinates or part IDs change.

### Kitchen finishes

The five kitchen counter units have a grey/white marble finish (canonical `finishes.countertops` in project.json). The 3D model, floor plan and front views show a schematic marble pattern. The oven cooktop, wall shelves, and outdoor furniture retain their existing finishes. The physical application method is not yet specified; cut dimensions remain unchanged.

### Existing garden bed

The garden bed and tree are already built. Keep the garden bed visible in the model and preserve its old draft parts and grain records for reference only; do not include G1–G5 in new cutting layouts. Patio table and outdoor standing shelves remain draft builds. Version 7 repacks both thin-stock layouts and resets only their drawing checklists when migrating from version 6; thick-stock layouts and their checklists stay unchanged. Verify any pencil marks on thin stock against the new plan. Existing bed dimensions are unverified draft estimates.

### Thick furniture cutting report

All 35 thick furniture pieces were reported cut with vertical sheet grain, some chipping and approximately 50 passes. `cutReports.structure` records the report and defaults the pieces to checked unless locally overridden. Inspect the eight table legs/shelf uprights first; if cross-grain, remake lengthwise from scrap. Inspect and dry-fit other pieces before deciding on repairs. No coordinates or stock dimensions were changed; wall cuts are not included in this report.

### Replacement cuts

All eight narrow legs/uprights require remaking. Open the dedicated 3 mm remake board: 15 × 96 mm minimum usable scrap, vertical grain, four 3 × 58 mm uprights and four 3 × 37 mm legs. Replacement checkboxes are separate from historical original cuts, preserving other progress. The original furniture layout is unchanged. Cut short ends first while the wood is supported, then separate strips along grain using a sharp blade.

### Physical sheets and cutting plans

The Cutting plans tab groups the numbered full-sheet material plans separately from the replacement scrap and historical oven/fridge drawings. Current plan: one thick furniture sheet (already cut), four small thin sheets (one vertical and three horizontal grain), one thick wall sheet (later), plus the replacement offcut. The 12 × 8 thin sheet is reserved. Counts are calculated from the current grain layouts and local cut checkmarks; a partially cut material plan is conservatively counted in full. The original furniture sheet is historical consumption and replacements do not count as another full sheet. Furniture geometry is unchanged; the small-stock inventory and thin-sheet assignments are updated.

### UI preference

Less is more: keep cutting drawings, material, grain checks and actionable progress visible. Collapse reference notes, detailed workflow, stock and optional settings by default; avoid redundant warnings and repeated labels. Preserve underlying information and progress. The cutting workspace uses compact plan selectors and keeps the board near the top.

### Paint guide and small-stock layout (version 8)

Every stable piece key has suggested paint/finish faces in `finishes.paintFaces`, including historical appliances and wall blanks. Tap a piece or read its Pieces row. Dry-fit, keep glue/contact and slide surfaces bare; only the marble countertop finish is confirmed. All 45 active thin pieces fit four 148 × 98 mm working sheets with 1 mm gaps; the fixed `thinSheetPlan` specifies rows and required grain per physical sheet. Repeat the same drawer-wall X marks on three rows. Preserve offcuts and reserve the 12 × 8 sheet. Version 8 resets thin drawing checklists only (including migration from version 6); stable cut/progress checkmarks remain. Recheck old pencil marks. No appliance or thick-board geometry changes.

### Clickable miniature

Tap any visible furniture surface or label in Full miniature, or use Find an object to select an obscured item. A tap (under 6 px movement) selects; dragging rotates. The object panel derives its board thumbnails, piece IDs, cut counts and links directly from current cutting layouts. Open any board to highlight only the related pieces, then tap individual pieces for exact measurements, grain and paint guidance. Wall openings link to the corresponding wall blank and explicitly note that detailed opening/trim cuts are deferred. Already-built garden items and floors without cut lists do not invent pieces. The replacement scrap and original thick cuts are both shown. No geometry, inventory, saved progress or layout-version changes.

### Animated build guides

The Full miniature view numbers the ten unfinished furniture units in the suggested sequence recorded in project.json (`buildGuide.order`), starting with the already-cut appliances and finishing with the wall shelves. Click a number or furniture surface, or Start / resume, to open the assembly player. New pieces slide into position in amber against the assembled parts; Previous, Next and Replay let you control the pace. The drawing uses the canonical piece IDs and sizes with schematic joint positions, not a physical-fit guarantee. Drawers have separate box-building steps and a test-fit prerequisite before final gluing. The fridge guide is reference-only for the parts already glued. The oven door opening is schematic; measure actual wood. Existing tree/garden bed have no new build order. Wall construction and trim are deferred; mount wall shelves only after wall/window work. Per-unit step position saves locally; Mark furniture built updates the same Progress checkbox. No cut layouts, coordinates, material inventory or version changed. Existing board thumbnails and links are preserved.

### Working ribbon hinges

The suggested working hinge is two flexible woven fabric ribbon tabs per door, bonded to bare wood on the fixed inner landing and door back. Paper is for removable spacers/mockups only. Glue the fixed end first, then the door end, leaving the gap bridge flexible; test on scrap and dry-fit before bonding. The four-step close-up (with animated tab placement and swing, replay and per-door local step saving) opens automatically during door-hanging steps and is available throughout each hinged unit's guide. Door directions are front-view left/right, except oven G is bottom-hinged. Back counter B7/B8 require a confirmed fixed jamb at their proposed shared seam; no new wood cut or dimensions have been approved. The oven needs a fixed sill and open-door support. Tab sizes and gap are starting suggestions only; adjust to physical fit. No cutting geometry, saved cut records, or layout version changed.

### Visible assembly piece IDs

All animated assembly steps show a high-contrast ID label for each new piece, with a leader following its movement. Labels sit in separated side gutters, not on tiny wood surfaces. The current ID list appears above the animation. Use Show assembled IDs too to label earlier pieces as well; the setting is saved locally. Hinge close-ups label the actual door ID and the fixed panel ID only when known. No dimensions, layout version, or existing progress changed.

### Version 9 — oven/range and wall bracket replacements

The original oven carcass A–F, H and I sizes are unchanged; old door blank G remains historical. F is the fixed lower cavity divider, I mounts at the rear of the cooktop. Small horizontal-grain sheet 5 holds G1–G4 (separate frame rails), K1–K9 (34 × 25 mm open grate), K10–K11 (side supports) and WB5–WB8 (9 × 9 triangular bracket replacements). G5 is separate 34 × 30 mm clear PET/acetate, not wood. Cut bracket diagonals before releasing the blanks. Dry-fit all new parts to actual oven/shelves before cutting. The first four small sheet coordinates, saved cut IDs, and version-8 drawing checklists are retained; oven and shelf assembly step positions restart to show the updated guides.

### Hardware and magnetic catches

Full miniature and assembly use shared piece geometry. Hardware is separate from wood: five rear oven knobs, four decorative burners, two oven pulls, two fridge handles, six cabinet door knobs and three drawer knobs. Fabric bonding tape is cold-glued, subject to scrap flex/adhesion test. Nine magnet pairs are planned for hinged doors; see the door-specific catches and animated glue/polarity steps. No magnets on drawers or fixed panels. B7/B8 remain blocked pending a fixed hinge jamb. Actual magnet dimensions and catch fit must be checked; no new wood cuts or layout changes.

### Low-measurement assembly

Use cut parts as physical gauges, removable matched spacers, flush edges and story strips. B10 temporarily lies on B5 against B2 to locate B11. First drawer is assembled before the permanent dividers. The guide adds explicit tools, glue contacts and checks, with focused B11/shelf/divider diagrams. Nominal spacer heights must be verified against the actual wood; no new wood cuts or board coordinates changed. Only the drawer guide's saved step is reset to the first drawer if needed; cut and build completion records stay intact.

### Installation and reusable gauges

Each of the ten furniture guides ends with a locator and a slide-in animation in the canonical full miniature. Door-specific front locators identify hinge and magnet positions. The reusable J01/J02/J03/J13/J20/J27 scrap kit appears in Cutting plans and applicable assembly steps; borrow later unbuilt parts first where a stable fit exists, return them after use. Dedicated supports are nominal and must be dry-fitted. No furniture cut dimensions or prior board coordinates changed.

### Glue and in-animation jigs

The assembly player now includes blue removable jig geometry in the primary animation for shelf supports, divider locator, door gap, table edge and bracket gauges, with explicit red orthographic glue-face maps and per-piece contact instructions. Partial/hidden contacts are labeled rather than coating an entire face; hinge/magnet steps use their dedicated guides. The Balsa glue guide records UHU All Purpose and wood-glue manufacturer sources, light application, dry fit, clamping and cure guidance. Actual jig thickness, magnet/tape and appliance fit remain physical checks. No furniture cut lists or layouts changed.

### Visual-first assembly player

One action at a time in the primary Next/Back/Replay player: temporary guides, actual glue faces, seating, hold/cure and removal, with door-specific hinge and catch phases and final installation. Written instructions and detailed glue maps remain collapsed. Oven supports sit on F; borrow DX1-L/R or J09, with nominal runner/rack height raised 0.5 mm. Drawer dividers are separate actions with the same fitted drawer used as a test. No permanent wood cuts or board positions changed. Partial contact without a confirmed landing is shown as a dry-fit check, not a fabricated glue area.

### Angled 3D and physical audit

Primary glue closeups use actual cut geometry and an angle exposing the relevant face. Hardware locators use actual cabinet geometry; small hinge and magnet joints are explicitly schematic until physical fit is confirmed. Corrected fixed panel alignment, grate gaps and interfering spacer, glue group matching, and separate cure gates. Historical appliance backs are 41 mm vs 40 mm bays; verify actual fit, B7/B8 jambs, magnetic catches, tape, sink and walls. No permanent cut sizes or layouts changed.

### Contextual glue mode

Glue actions now derive contact from the current assembly operation and earlier steps in the same scene. A dry-fit view shows the mating parts and their footprint, followed by an exploded angled view with ghosted labeled mates and red contact surfaces. Oven back A only receives the B/C/E U-shaped footprint, not future divider F or cooktop D. Missing contact is a visible stop. Existing cut geometry and build step records remain unchanged; visual sub-action positions reset for the revised sequence.

### Gather pieces

Every assembly guide has a visual collection checklist generated from active cut parts, hardware and reusable/borrowed guides. Collection checks are separate from cut and build state. Superseded blanks are excluded; unresolved catches are flagged.

### Dimensioned contextual assembly

Angled part dimension keys, matching joint lengths, and an always-visible all-label toggle. H and borrowed DX1-L/R support/locate F; remove after cure. Back panels glue via exposed rear edges rather than measuring strips. No permanent cuts or layout changes; measurements nominal, dry-fit real wood.

### Distress & sort

The Cutting plans link and Distress & sort tab show the canonical `finishes.distress` checklist, grouped by cabinet façades, exposed shelves/garden wood, conditional side panels, optional appliance paint wear, and deferred walls. Stable unit-qualified IDs, dimensions and outward-face guidance come from project data; sort checks save independently in local progress. Dry-fit before distressing, protect glue/hinge/magnet/slide/glazing contacts, and avoid deep marks on thin wood. Marble, hidden structure, plastic, internal rack, jigs, already-built garden items and superseded parts are excluded. No cut geometry, layout version or existing saved records changed.

### Complete exposure sorting

Distress & sort now uses `finishes.faceSorting`, an exhaustive partition of all unit and wall cutout IDs: both broad faces (or four long faces of square sticks) vs one or neither, with one and zero separated within pile 2. Includes existing, superseded and plastic cutouts exactly once; replacement originals share an ID, and reusable jigs are listed separately, outside model counts. Exposure includes ordinary accessible interiors, not dismantling or narrow hidden gaps. Geometry, local cut/sort records and layout version are unchanged. Check actual neighbors and fit; visibility does not authorize distressing slide, glue or special-finish surfaces.

### Explicit distress actions

Distress & sort defaults to Needs distressing, with separate filters for check-fit, optional appliance paint wear, deferred walls, skip, and all pieces. `finishes.distressActions` assigns exactly one action and physical surface instruction per model cutout; `finishes.faceSorting` remains the independent exposure partition. Every card shows the action first. Keep fixed blind-corner fronts conditional; exposed sink/open-shelf outer sides are suggested distress targets. No geometry, layout or existing checklist records changed.

### All pieces catalog

Search every canonical furniture/wall cutout by ID (unit-qualified IDs such as `F:D` disambiguate repeated IDs), part name or furniture; filter by furniture. Selected parts show dimensions, grain, 3D shape and an amber installed-position highlight with ghosted neighbors, related assembly steps with a read-only animation preview, current board coordinates/links and distress/paint/exposure guidance. Historical pieces are labeled; unverified garden-bed geometry and deferred wall openings are not fabricated. Hardware and temporary jigs are not model cutouts. Search and preview do not write assembly progress. No cut dimensions or coordinates changed.

### Restart assembly playback

Every furniture player has Start over beside Replay: return only that furniture to step 1, action 1. The All pieces preview also has Start over, returning to the selected cutout's first primary step/action without changing saved assembly position. Neither clears cutting, gathering, distress sorting, build-completion checks or other furniture playback positions.

### Paint orientation in animation players

`finishes.paintOrientation` stores per-piece finish/conditional/bare face classifications in furniture-local coordinates (+y front, +z top). All ten assembly guides and the catalog preview use symbolic teal finished faces, tan bare wood, lavender optional/exposure-dependent finish, red glue/contact overlays and blue temporary guides. Each relevant step includes two opposite 3D face views plus directional labels and the existing finish constraints. Colors are orientation aids, not paint colors; all physical glue/hinge/catch/glazing/sliding contact patches stay bare, even on a finished face. Hardware-only schematic close-ups keep their original meanings. No dimensions, coordinates, or progress records changed.

Assembly and All pieces preview navigation appears above and below the visual player. Both control rows use the same current step/action and disabled states, and invoke the same playback handlers.

### Compact assembly player

Top and bottom navigation share the same handlers. Animation and paint/edge card sit side by side when width permits; multiple paint cards use a piece selector. Dimension thumbnails and gathering checklist are collapsed by default, still available. Fit to screen opens an in-page viewport overlay for the current animation, with Escape or Exit to return. Face names distinguish broad faces, edges, long faces, and ends; notch contacts remain bare. Small screens or unusually tall diagrams may still require scrolling inside the player. No geometry or progress data changed.

### 20 mm shelf blocks

Both B10 and R6 use existing 20 mm-high blocks directly on their cabinet bottoms; shelf undersides are at nominal Z=23 mm (3 mm base + 20 mm). B10 uses two, R6 uses one centered with clamps because two 20 mm cubes cannot fit across the 32 mm opening. J20 replaces the former 19 mm scrap jig and is excluded from the scrap cutting diagram. No cutout dimensions or coordinates changed; leave already installed shelves alone.

### Adaptive construction work queue

`project.json` → `adaptiveBuild.rules` contains explicit physical prerequisites, required cutouts/hardware, positioning/fit checks and safe deferral notes for every assembly step (key `unit:zero-based-step`). `adaptiveBuild.aids` explains why each jig is used and what safe substitutes are available. The What can I do now? tab shows ready/check-supplies, deferred, blocked and physically completed work across furniture. Local `saved.work` records explicit part availability, per-step aid confirmations, deferral reasons, completion and B6-only partial work independently of cutting, gathering and playback. A checked cut/gather record is evidence of availability, not proof of actual fit. Unknown availability is not ready. Record earlier work explicitly using Already done? only if physically finished/cured. Previewing a blocked or deferred step never completes it; do not glue. Moving/installation steps for unfinished freestanding furniture are dry placement only. B7/B8 hinge jambs/catches remain blocked; B6-only work can be recorded separately. W lower/upper shelves can be assembled independently using their own trimmed brackets; all four-bracket preparation is not mandatory if both pairs have been individually trimmed. Existing cut/build records are retained. No furniture dimensions or assembly order changed.

Availability can also be changed directly from All pieces. Explicit unknown/missing overrides recorded cut status; damaged originals do not count as replacement stock. Marking a replacement cut can clear a missing flag. Aid checklists stay open while checking supplies. B6 partial completion can be recorded/undone separately; ready deferred steps are identified for resumption.

### Assembly view orientation

The local geometry uses +Y for the front, +X for front-relative right. B6/B7/B8/B9 read left to right from the kitchen; B1 is the wall-facing back. The assembly player now identifies front/rear/side/contact views and shows a front-elevation order strip for cabinet doors. Occluded pieces no longer have leaders pointing to unrelated visible faces; when Show all labels is enabled, hidden IDs are listed separately. B7/B8 and their planned knobs have dashed outlines in the main assembly preview, reflecting unresolved hinge jambs (loose dry-fit only). No geometry, dimensions or progress changed.

### Back counter: individual door operations

B9 stays fixed at the far right; dry-fit all three loose fronts before fixing it. After B9, the guide isolates B6 hinge, knob and catch, then B7 and B8 each with their own hinge/knob/catch operations. B6 is the only currently confirmed hinge landing (B2); B7/B8 hinge and catch steps are explicitly blocked until a real stationary center jamb/catch is verified. Individual knob preparation can proceed on loose doors. B6 shows the actual closed overlay and a schematic open-position view of B2 and B6 with separate fixed-end and rear-end glue markings, followed by cure and closed/open checks. Actual fabric bend and clearance must be dry-fitted; no new cut dimensions or jamb invented. Legacy B6 partial records migrate to its own operation, previous completed knob work is preserved, and no legacy record can unblock B7/B8.

B6 tape is drawn as a continuous flexible strip with its free end lifted before attachment; cured views omit fresh-glue overlays. Closed/open checks are schematic, not a measured swing-axis guarantee.

### Joinery audit: stationary hinge and catch supports

B12 (6 × 20 × 3) and B13 (6 × 19 × 3) form a split center jamb centered behind B7/B8 seam without notching B10. B14–B16, L8, S8/S9, FC1/FC2, OC1 are 8 × 6 × 3 nominal fixed catch blanks. Use the separate 100 × 60 mm scrap plan, not previously marked boards. Fit to real stock and magnet stack, preserving historical cuts. All named hinges have fixed wood IDs and contextual tape/glue views. New work steps precede hinge or catch use, with old progress mapped by identity. The oven's internal catch is optional: G3/glazing/cooktop clearance may require an exterior keeper or omitting the catch. Do not glue to glazing. All geometric checks are nominal; actual adhesive fit, hardware, appliance clearances, basin and wall openings remain physical checks. J09 uses two 9 mm-high supports.

Final consistency pass updates the standalone hinge/catch reference panels to the contextual views and removes stale unresolved-jamb labels. B7/B8 are tested one at a time. The optional oven catch has a fit-only animation rather than a guessed glue map.

### Sink basin revision (2026-12-13)

S1–S9 and existing cutting coordinates remain unchanged. SB1–SB5 form a 34 × 18 mm outer tub with 10 mm walls, nominal 1.5 mm stock; sand ends to actual gap. Sixth thin plan is an offcut layout; new cutting plans now use 1 mm gaps. Verify a 30 × 14 mm opening at (8,8) on existing S4 using paper and real tub before cutting. Seal/paint silver or white; glue upper rim beneath S4, then mount top. Optional bent-wire faucet SF1; actual wire not confirmed. Catch blocks have 1 mm nominal clearance, verify physically. Existing progress migrated; new basin work not assumed complete. No physical test or printer calibration yet.


### Compact assembly player (2026-12-13, reviewed)
Keep the 3D action and one navigation row prominent. Show prerequisite warnings before the action, including in fit-to-screen mode. Supplies, missing pieces, skip/defer and completion controls remain in a reachable expandable panel within the player. Preserve exact guide placement, dry-fit, gentle pressure, cure and spacer reuse reminders, all reference text and frame ordering. Based on the latest sink-basin revision; no change to project.json or progress schema.

### Cutting layout optimizer and editor (2026-12-13)
Unmarked sheets use a deterministic row-packing search with verified factory-edge reuse, repeated coordinate scoring, 1 mm cutting gaps, and mixed-height rows where useful. Edit layout enables row/piece dragging, automatic row wrapping, local undo/redo, lock, and compatible thin-sheet transfers and consolidation. Already-cut or marked sheets retain their actual layout; Preview optimized layout includes cut pieces without changing records. Original marks can be restored on eligible unmarked sheets. Historical marks remain unchanged; the earlier larger-gap proposal has been superseded by the user's explicit 1 mm instruction. Grain and nominal dimensions are preserved; no forced rotation. Layout edits are local and included in progress export. Browser pointer interaction and deployed Pages cache require a live check; algorithm and state checks were run against canonical data.

**Historical 1 mm migration (now retired):** The larger-gap archives remain in `historicalCutLayouts`. Saved layouts retain their own gap and rows; never rewrite existing marks to match a new spacing setting.

### Reusable spacer cutting board (2026-12-14)

Cutting plans → Scrap · Reusable spacers is a dedicated 59 × 40 mm example scrap layout for the 12 cuttable guides, with normal ruler marks, row controls and cut checkboxes. J01 uses existing paper/card and J20 uses existing blocks; neither is included as a wood cut. Check actual scrap size before marking. No furniture stock is allocated.

## Connected workspace

Use Find or Cmd/Ctrl+K from any view. Try B7, select its board or a numbered step, then use Return to resume the previous view. Click a board piece outside layout editing, a labeled piece in the player, or an ID marked ↗ to open its card. Select Pieces & progress on furniture to browse that unit. Secondary views are under More tools.

Cut and Sorted use the original browser records. Painted is a separate local check. Assembly reflects completed primary guide steps. Gathering remains independent. Return history lasts for the session in the current page. Run `node tests/workspace.mjs` from the repository root for rendering and state checks.

### Adirondack chair
Select **Adirondack chair** in Full miniature or global search. The separate 3 mm offcut and small thin sheet contain all 29 new pieces; old boards are unchanged. Use the side-profile paper guide and removable card shims. Nominal geometry and joint connectivity are checked; dry-fit actual stock and garden ground before permanent glue. Leave the chair freestanding.

## Simplified home and furniture workspace

Miniature returns home. Tools keeps the reference views available. Continue reopens the last board or furniture guide on this browser. The last task resumes on reload. Editing mode stays off on reopen. Select furniture for quick piece checks and links to gathering, cutting boards and the player. Completed assembly entries can be expanded. A filtered board dims completed cuts and hides them in the table unless selected. Turn off Dim completed cuts to review them. Teal indicates selection, green indicates completion, blue identifies temporary guides, amber signals checks and red identifies glue contacts in assembly.

Focus expands the current action. The next suggestion respects recorded holds and dependencies. Use the step status controls to defer while glue cures and resume manually. Sorting, sanding, painting, collecting and assembly are separate records. Browser storage stays local.


### Architectural draft
Choose Walls, openings & façade in Full miniature or search door/window/part ID. Wall board shows opening waste; door/window details use a separate 148 × 98 mm 3 mm scrap. Plastic backing cut separately. Ivory/sage paint-only cottage style proposed; verify actual base support, stained-glass dimensions and hinge landing before cutting. Architecture step checks and deferrals saved locally.

### Per-furniture progress checklist (2026-12-14)
Progress is a primary navigation action. Each furniture detail and Progress overview uses the same saved physical-step and piece records. Check completed steps directly, uncheck to record not done, or mark unfinished work with a reason; open the exact guide as needed. The unreviewed state is distinct from an explicit not-done record. Completed steps remain editable. Legacy whole-unit completion is expanded into prior step records before a correction, and built status is derived from required assembly steps. Hard-blocked and partial operations retain their restrictions. Cut, sanding, paint, collection, and missing-piece status use existing records. Progress is browser-local; export a backup. No layout or geometry changes.

### Progress-first navigation and scene status (2026-12-14)
Selecting furniture opens its checklist alone. Build next and Continue choose actionable unfinished steps. Guide/Review opens a separate player; completed work is reference only and never automatically resumed. Back/Next visits every instruction in order (including completed, deferred and blocked steps), independently of physical eligibility; the All steps picker jumps directly to any step. View steps from beginning on the furniture checklist opens the first step. At the true end, return to the checklist. Any unmet supplies or earlier work are shown openly; browsing does not mark work done or glue cured. Browser history and breadcrumbs track step changes, with action position restored when returning. Start over replays the selected step. Marking a physical step done returns to its checklist; playback alone never records completion. Gathering, boards, written references and blockers remain available on demand. Reload opens the last furniture checklist; board resume is unchanged. Scene labels use derived required-step progress and preserve build order numbers. No geometry or stored progress reset.

### Expected result previews and progress meters (2026-12-14)
Every furniture assembly checklist row has a static angled 3D result using the canonical part geometry; amber identifies current parts, green prior parts, ghosting loose reference pieces. Select the preview to enlarge it. The guide has a collapsible larger result above the walkthrough. Sink opening, separate subassemblies, loose preparation, shelf brackets, and schematic magnet fit have focused views rather than indiscriminately showing the final unit. Furniture summary and miniature label progress bars reflect required physical steps; guide header shows a direct completion checkbox. All existing step, cut and geometry records remain unchanged.

### Architecture and floor workspace (2026-12-14)
Click floor, wall, opening, façade or its scene label; use the object picker for occluded geometry. Each group has a checklist, 3D result previews, build-next and shared architecture progress. The Progress overview counts each architectural operation once. Existing numeric architecture step IDs are preserved. GF1 is an optional provisional garden substrate; use existing base if suitable. The finished kitchen floor is preserved; the candidate enlargement is not a cut size. Wall and opening cuts remain HOLD until real footprint, swing and support are checked. The scene retains the original nominal layout; no furniture or wall sizes changed. Floor extension diagrams are schematic, not dimensions.

### Unified build order (2026-12-14)
Numbered scene labels and the clickable Build order list use projectOrder for all furniture and architectural groups. Architecture guides use stepOrder (not storage indices); prerequisites display before cutting/gluing and Build next skips deferred or blocked operations. Existing step IDs and completion records remain unchanged. Floor/base and wall dry-fit precede permanent cuts; fit windows/door flat; install supported walls before mounting wall shelves. Physical footprint remains on hold. Bench work is independent where possible.

### Base-first shell (2026-12-14)
Builder confirmed equal existing kitchen and garden inserts. Mount on one rigid substrate with actual divider gap; 420 × 165 × nominal 6 mm BASE1 is an example, not approved cut or confirmed stock. Separate board plan; 12-inch balsa cannot span it. Reserve outside kitchen for fit. Cut openings before standing shell; keep right wall removable if clearance unresolved. Begin loose furniture placement before decoration. GF1 superseded, historical progress retained. Old step IDs unchanged; new base and placement steps appended. Garden left and front stay open; no roof or new garden wall selected.

### Numbered component finder
The main miniature's picker sits above the scene and lists all components in build order, with explicit numbers. The clickable order also shows explicit numbers, and moved scene labels use leaders and expanded bounds at normal zoom. Every numbered component has a scene label in the cutaway and full-wall views: cutaway walls (M3, garden left) keep theirs at the wall's base line. The old "missing #10" was the kitchen right wall when it was #10 (Dec 14); `tests/build-integrity.mjs` guards this. Zoomed views may intentionally crop; the picker remains available.

### Thin laminated base (2026-12-14)
17 × 6½ in common base: BASE1 12 × 6½ in and BASE2 5 × 6½ in from existing 3 mm balsa, butt seam on thick cardstock; stagger any backing joints, press flat and test stiffness. Photo estimates garden 203 × 150 and kitchen 202 × 150 mm, with 3 mm divider BETWEEN them; retain both inserts, exterior walls outside. Nominal wall blanks include 3 mm floor thickness; trace real height/fit before final cuts. Supersedes older separate 420 × 165 × 6 mm rigid-stock example. Preserve furniture dimensions and step IDs. No personal photo committed.

### Cardstock reinforcement (2026-12-14)
Base cuts stay 12 × 6½ in and 5 × 6½ in. Main base guide now explains full cardstock backing, staggered joins, flat pressing and an optional 40–50 mm underside seam strip or craft-stick braces if the base bends. Check before gluing the finished floors. Wall guide shows 20 mm folded card at the confirmed rear corner, 10 mm on each wall; repeat at the right corner only after M3 is fixed. Use exposed ledges only for wall-bottom flaps. Card thickness and physical glue strength are untested. No new wooden cuts, geometry or saved progress IDs changed.

### S4 countertop — four-piece default (version 11)
Open Cutting plans → Scrap · Sink countertop S4 for four independent 3 mm parts. S4a 45 × 8 (back), S4b 45 × 10 (front), S4c 8 × 14 (left), S4d 7 × 14 (right). Side strips rotate to align long grain; 92 × 20 mm working scrap, 1 mm gaps. Glue short ends only, square and cure flat. The original S4 blank remains on the historical board as an alternative. The finished top is modeled as aggregate S4 in cabinet/hinge views, with separate 3D strips in assembly and piece views. Version 11 preserves version 10 progress/layouts. Dry-fit actual basin before glue.


### Finish today — December 21
Use **Finish today** on the main toolbar. The active architecture checklist replaces the old separate bird window / working door plan: fixed bird artwork, existing kitchen window, three wood walls, folded card feet before floors, two flat-built wooden garden frames, unshrunk plastic outside, no front wall, optional removable roof. Openings are transferred from actual artwork using square paper masks; no old hole marks are valid. The frame strips are cut to fit on site (not forced into the old board layout). Original architecture step indices and cut records remain historical; new steps start at index 22 and do not reset furniture progress. The diagram shows approximate sizes only. Use the real box and adhesive label for fit and set time.

The Finish today toolbar opens the active box checklist; Done / glue set moves to the next eligible required step without silently completing other work. Historical trim cuts open a retired-plan notice. Roof remains optional.


### Walls & floors view (2026-12-21)
Choose **Walls & floors** at the top of the main miniature. Blue shows the cardstock backing, four folded divider feet and rear corner braces. Lift the floors and backing to see the layers, hide the floors to see the supports, or place the floors back over the feet. Open sides hides the right kitchen and left garden walls for a better view. Drag to rotate as usual. The diagram uses the existing nominal floor footprint and illustrative card thickness, not a cutting plan; the right-side floor extension must be measured in the real box. Furniture and assembly guides, cut lists and physical progress are unchanged.


### Actual build update — 2026-12-21 (supersedes fixed bird panel)

The common base is finished and sturdy. Both existing floors remain loose; the kitchen has a right-edge extension made of two glued craft sticks, checked level enough by the builder. M1/M3 are cut at approximately 151 × 140 mm, and M2 at 140 mm high (226 mm rear span is only a preview estimate). All wall heights are measured from the base, not the floor. The kitchen artwork was trimmed and fits **inside the already-cut M2 opening**. Use thin 6 mm face trim on both faces and the existing yellow floral backsplash below it; the 5–6 mm of visible tile was before trim, so fit the final gap on site. Do not recut M2. Wall shelves move left of the window. The right-side furniture row is illustrated fridge, drawers, open shelf from back to front; actual positions are checked loose.

The fixed bird panel is retired (old steps 25–27, 30–31 retain historical records). The working garden door uses the actual trimmed arched 48 × 81 mm artwork inside a separate BD1 58 × 108 × 3 mm wood blank, vertical grain. Trace the real arch, make matching thin face frames, trap artwork between them without gluing plastic, check swing toward the garden and both finished floor levels, then cut M1 to fit the completed door. Hang on two fabric tabs touching solid wood after the walls/floors set. The door blank, arched inset and M1 doorway are now cut; the actual bird artwork and door fit when lying flat. Swing and hinge are not yet tested. Doorway position/size, actual M2 hole dimensions, floor-extension width and fit remain provisional: illustrations are NOT new cut dimensions.

Finish today opens the live build snapshot and checklist. The new architecture snapshot imports confirmed cut keys (base panels, wall blanks, two shelf boards) and earlier physical architecture steps once per browser, preserving unrelated local progress and later user corrections. The shelves are cut but unassembled; brackets have not been checked individually, sink is half assembled and most other kitchen furniture is assembled. Do not infer individual assembly completions. Historical cut layouts and old IDs are preserved; the wall board displays updated nominal cut-blank dimensions for reference only, and the separate BD1 scrap board does not move existing stock. The 3D home, structure toggle (including lifted floors), floor plan, elevations, and architecture guides use the updated preview geometry and an open/closed door. The builder approved a gallery of relevant build photos. Web-sized copies are in photos/, with metadata stripped.


### Current work — December 21, 2026

Both floors remain loose; all three wooden walls are cut and loose. Main base is sturdy; kitchen extension made with two glued craft sticks. Kitchen window and bird door artwork fit their cutouts; floral backsplash tested; finish trim, glue, and hinge deferred. Refer to the dated snapshot in project.json for nominal and confirmed measurements. Next: trace the off-white card liners using the actual walls and floors. Full floor coverage at a uniform card thickness; M1/M3 sections butt together, with same-thickness infill if needed. Rear tabs at the M2 corner are proposed, not final cut sizes. Current sheet falls short of full kitchen floor. Check real sheet size and orientations, then cut and fit; glue wall faces flat first, stand M1/M2/M3, glue card and floor, dry-test hinge, finish later. The Full miniature > Walls & floors view shows the proposed layers. The architecture guide includes the four cardstock templates and captioned photo gallery. New dimensions must include mm and inches. Existing layouts are not repacked automatically.

### Build, Explore and Pieces — December 21 UX update

The three main destinations are **Build** (next action and progress), **Explore** (rotating miniature and component checklists), and **Pieces** (remaining cut checklist). More tools retains reference views. Build can start, skip or confirm just the suggested task; skipped work is separately listed and resumable without marking it complete. Browser history and clickable breadcrumbs identify the current component/guide/board/sheet. Existing detailed guides, 3D animations, checklists, search and physical progress remain available.

In Pieces, choose Wood or Cardstock. Check real pieces off, including the ones previously cut, or expand Already cut to correct a check. The already-cut walls, two wall shelf boards and base panels are checked from the actual build snapshot; backing is checked based on the finished base. For the remaining garden frame dimensions, full cardstock liners, optional rear ties, and actual window/door trim, enter measured sizes rather than assuming preview dimensions. BD1 is already cut; planned size 58 × 108 mm (2.28 × 4.25 in), with vertical grain. The two matching arched face frames can be card or thin wood, to be measured from BD1; the eight thin-wood window trim strips (four each side) fit the already-cut M2 opening. Optional garden retaining tabs and reusable jigs are included only if needed; additional pieces can be entered. No other new furniture cut is assumed.

Choose the actual fresh sheet/offcut dimensions and grain, then explicitly press **Repack remaining pieces**. The optimizer tries several straight-row arrangements, using the chosen 1, 2 or 3 mm gap (default 1) and grouping by material/thickness. It prioritizes fitting the pieces on stock, then shared ruler marks; it is a heuristic rather than a proof of global optimality. Each sheet lists exact marks from top-left. Checkmarks never move the saved layout, nor do stock or measurement changes; a new repack archives the old layout. Never apply a new layout to sheets already marked or cut. Missing measurements and unfit pieces remain visible. Original layouts remain separate and are carried forward as displayed; historical parts are not recut. All new checklist state, actual measurements, layouts and prior layouts stay on this browser and are included in progress export.

Tests: run `node tests/remaining.mjs`, `node tests/structure.mjs`, and `node tests/workspace.mjs`. The optional Playwright browser workflow can be run with a local HTTP server and installed Chromium via `node tests/ux-browser.cjs`. Physical fit and stock dimensions are still the builder's actual measurement checks.

### C1 fold update
C1 is traced, rear vertical wrap trimmed off, and folded. The wooden M1 is intact. Build next is the no-glue standing fit check (step 60): actual base, wooden M1 with dry support, wide C1 flap beneath loose kitchen floor, rear excess retained. Use separate C4 rear tie instead of the lost wrap after checking M2; do not recut/repack existing C1. Confirm doorway clear and exact rear/floor fit before marking C1 finished or gluing. Existing saved cutting layouts are unchanged. The gallery includes the trimmed C1 photo.

C1 dry-fit follow-up: photo confirms M1 standing with doorway clear and the loose kitchen floor over its card flap. Next place M2 without glue to establish where the rear floor surplus meets the actual wall/base. Do not mark the fit check complete or cut the excess until that is verified. Latest standing-fit photo was used for observations, not publication.

C1 rear-fold follow-up: the excess horizontal floor card now turns upward against M2's **inside face** and is trimmed clear of the window. Target clearance was 5 mm (0.20 in); exact actual clearance remains unmeasured. M2 bottom must still contact bare main base. Next stand M3 beside the extended kitchen floor on the actual main balsa base and derive C2 from C1's free floor edge; no cuts/glue until fit. Step 60 is the completed rear-flap operation; the square/base/floor checks remain in step 56 and before glue. No additional photos published.

Kitchen liner follow-up: builder confirmed C1 and C2 vertical kitchen faces glued. Both are checked off as cut; actual C2 dimensions remain unmeasured. Underfloor flaps, M2 rear flap, wall joints and base remain loose. Next step 57: fit C3 on garden face, leaving it loose until a temporary door swing test establishes the bare-wood fabric hinge landing. Step 58 retains actual base and floor fit checks and fits C4; step 59 attaches only remaining garden liner. No automatic repack or new photos.

December 22: builder reports all wood walls wallpapered. Record C3 cut and all face gluing complete, not structural adhesive or hinge work. Next dry-fit and mark on main base, lift floors, stand M1 then M2 then M3, attach each wall's flaps, let joints set and only then glue floors. C4 fits the actual seated rear corner; exact footprint and hinge side unmeasured. Existing cuts/layouts unchanged.

Centering guidance (Dec 22): center the joint kitchen/garden footprint on the actual balsa base, including future garden left/rear frame thickness and any projected plastic. Align the front edges and balance the remaining base margins before marking M1/M2/M3. Exact margins and placement not yet confirmed.

December 22 handoff: corrected the stale architecture status banner and consolidated the already-confirmed C1/C2/C3 cuts in the canonical snapshot. The centering target of roughly 3–5 mm (1/8–3/16 in) is conditional on full garden-frame support, never a new cut dimension. See HANDOFF.md; no changes to existing geometry, cutting coordinates or saved progress.

### Bigger built-in clay basin — December 22
Meredith wants a cabinet-wide sink; builder confirmed the existing sink is basically not assembled. Open Explore → Sink → Build next, or Pieces → Big sink. The existing 45 × 32 × 48 mm cabinet envelope, doors and original cutting coordinates stay. SN1 39 × 27 × 3 mm divider sits 14 mm below the cabinet top; SN2 39 × 14 × 3 mm fixed short front wall sits on SN1 behind the doors. SN3 45 × 3, SN4 45 × 5, SN5/SN6 24 × 3 (all 3 mm thick) form a narrow rim at 48 mm height. Nominal opening 39 × 24 mm vs old 30 × 14 mm; approximately 37 × 22 mm before rounded corners with 1 mm liner. User confirmed they want the six new pieces cut and printed to the listed sizes based on the original cabinet, without measuring again. Sand to fit during assembly if needed. Use horizontal grain in the 91 × 37 mm scrap layout. Keep previous SB1–SB5 and S4/S4a–d as historical, no recuts. All old plans/checks are preserved; no auto repack. Glue cabinet first, set divider using two equal 14 mm supports with cabinet inverted, then front wall and rails. Seal wood and test clay adhesion on scrap; thin air-dry clay, round corners, dry fully, paint glossy white. Painted drain dot and straw/wire pipe below SN1 are decorative, not a working sink. S8/S9 now mount below SN1, not inside bowl; actual magnet stack and door clearance must be confirmed. Faucet optional, rear rail only 3 mm wide or wall mount. New guide and 3D previews use shared geometry; changed S steps archived, unchanged cabinet/doors/knobs retained. Physical fit, clay brand/sealer/adhesion and actual faucet/magnets unverified.

### Cutting-board gap options (2026-12-22)
Choose **Gap for next repack** (1, 2 or 3 mm) in Pieces to cut → Wood/Cardstock or Original cutting boards. The preference is saved locally, but existing plans keep their original marks. Click **Repack remaining pieces** on fresh stock, or **Repack this sheet at … mm** on an eligible unmarked original sheet. Protected sheets offer reference-only previews. If a larger gap does not fit a **full-size stock sheet**, nothing changes; repack remaining pieces to use more stock. Dedicated scrap boards calculate a new required footprint when explicitly repacked, and show the minimum dimensions (mm and rounded-up inches) so the builder can find any suitable scrap. Saved plans and previous layouts show their actual gaps.


### Kitchen shell and floor attached (2026-12-22)
Builder reports M1/M2/M3 and their structural joints are glued to the main base; kitchen wood floor is glued over the cardstock flaps. The app seeds this confirmation once, marks the placement step superseded and keeps garden-floor attachment separate (step 36). Kitchen floor has its own completed step (61). Next: let glue set, check the C4 rear tie (62) and add only if missing, then fit the garden floor on the remaining base. Garden-side flap, door swing, artwork/trim and exact margins remain unconfirmed. Do not lift the kitchen floor or shift the shell. Fit window trim upright. No cut sizes, saved layouts or unrelated progress changed.

## Print batch — JADENS PD-A4 roll (2026-12-22)

Open **Pieces → Print batch** or **Print this furniture** on a furniture overview. Choose individual pieces from any furniture, or **Add all remaining** / **Add entire item (incl. cut)**. Already-cut pieces can explicitly be reprinted; excluded, superseded and genuinely unmeasured parts are not silently added. SN1–SN6 use the approved original-cabinet design dimensions and are directly printable. Use quantity for intentional duplicates. The batch is local to the browser and separate from the wood cutting checklist and board positions. Click **Optimize print layout** to place everything on one custom-length 215.9 mm roll. Existing preview stays unchanged when choosing more items or changing a setting; optimize again to enable PDF download. Zero paper gap shares line segments; 1 mm is the default; 2/3 mm give handling room. Pieces may rotate independently on paper, and grain markings rotate with them. Tiny parts have a compact key when the description cannot fit. Optional **Front + mirrored back** is visible beside the optimize/download buttons. It duplicates wood templates, marks F/B, mirrors the entire printed scrap layout (part positions and trim geometry) about its vertical midline, and adds matching top alignment ticks. Keep the top datum aligned while flipping wood left-to-right; double-check actual fit. Cardstock is single-sided. Special outlines remain blanks wherever only trace-to-fit dimensions exist.

**Download printer-ready PDF** embeds the dated local profile snapshot in the file: actual size, 215.9 mm width, X/Y scale 1.0, −4.5 mm X shift, 5 mm default physical side margins, 2 mm lead/trail. The local harness reported that its roll_layout.py normally applies the correction in its own PDF writer, not in jadens-print. Send this PDF as-is to jadens-print, keeping driver offset 0 and no Fit-to-page or additional correction. The separate **Nominal PDF** has no offset; use it only with an up-to-date correction workflow. The 100 mm cross-roll reference is always printed; a 20 mm feed-direction reference is included only if free space exists. The local profile remains authoritative; this snapshot must be revisited if calibration changes. No printing or construction changes are triggered. Browser-stored selection and frozen preview remain separate from build data. 

### Visual-first guide (Dec 22)
The compact guide displays step purpose, current action, a draggable/rotatable 3D model, named pieces, fit-by-eye and measurement guidance, and a completion cue. Exact instructions, paint orientation, glue, supplies and reference photos remain expandable. The step picker and Back/Next browse the canonical sequence independently of checkmarks. Cutting plans and saved physical progress are unchanged.

### Garden frame strength audit (2026-12-22)

Keep all eight existing wood designs: actual supported rail spans govern cuts, match each upper/lower pair and use real wall height minus both rail widths for the matching uprights. The revised architecture order is 36 (supported garden floor), 37 (fit/cut), 38–39 (glue flat), 63 (eight card triangles), 41 (trace/test plastic loose), 40 (attach the frames to the base and real wood joints), 64 (corner braces, front foot, strength/door check), 42–43 (attach plastic). The four existing card-square IDs now specify 18 × 18 mm (11/16 in) blanks with diagonal cut lines. Glue triangles to the garden-facing face, clipping the two GL3 rear triangles clear of GB contact. Fold a strip at the inside left/back right-angle joint; use a flat rear splice across GB4–M2 where coplanar, or a real perpendicular M1 landing. The foot block and final brace lengths are fit-dependent. Actual supports, glue cure and panel fit are physical gates. The focused garden walkthrough has the shared rotation and tilt controls plus drag rotation; concise action/why/check and collapsible details. Existing wood sizes, saved plans and progress are untouched.

### Saved-layout piece location previews (Dec 22)
Hover or focus a saved cutting-layout rectangle or its matching table link to see the named furniture in 3D. Amber identifies the exact stable piece; light surrounding geometry reveals internal and rear parts. The existing dimensions, marks, grain, finish and cut status remain beside the drawing, and clicking opens the full inspector. Custom parts, unmodeled temporary guides and superseded pieces show an honest no-location message; fit-dependent structural drawings are schematic and interchangeable card pairs are examples. This is a read-only view: no cut progress, layout, geometry or stock changes.


### Cutting checklist decisions (Dec 22)
Check Cut to remove a piece immediately from the active list; the saved sheet drawing keeps every original mark. Find completed pieces under Already cut and uncheck to correct. Choose Not using, enter a short reason, and save; the piece is excluded from future repacks and the print picker, but not marked physically cut or installed. Edit the reason or restore the piece under Not using. Notes are stored in this browser and included in progress export; use Share all not-using notes with ChatGPT to copy them. No automatic layout changes, or remote synchronization.

### Lettered scraps in Print batch (2026-12-22)

Open **Pieces → Print batch**. My scraps lists A–K from the ruler photos (E/H/I/J thin, all others thick) and current availability. Select pieces and press **Optimize print layout**. The wood placement preview assigns copies to matching thickness and apparent grain within conservative, inset rectangular usable regions; missing corners are never considered wood. Its heuristic tries several large-first orders, prefers existing groups and smaller suitable stock, then aligned edges/compact placement. Unmatched parts are explicitly labeled new/unlisted thick or thin stock; card is separate. The PDF keeps each scrap group in its relative physical arrangement and prints the scrap letter on each template; paper groups pack on the roll. Use actual fit/grain checks for the photo-estimated catalog. Wood gap is 1/2/3 mm; paper gap 0/1/2/3; grouped placement uses the larger value.

Only **I cut from [letter]**, followed by confirmation, retires that entire current revision. Selection, preview, PDF export, and ordinary part progress do not retire stock or mark furniture pieces cut. Consumption is stored in browser progress and included in its backup; it is not synced between devices. Refreshing, editing selection or changing inventory does not rearrange a saved layout; stale previews remain reference-only and require explicit re-optimization for downloads. To re-catalog, send a new ruler photo with the scrap letter; update that record in project.json and increment its revision, preserving consumed revision history. No source photos are committed. The catalog estimates are not measured to cutting precision.

Run `node tests/scrap-print.mjs` plus the existing print, cutting and progress regressions and `node tests/print-browser.cjs` with the local HTTP server.

#### Scrap-first remaining cuts
In **Pieces → To cut**, choose the furniture for this cutting session (uncheck items you are saving for later), then explicitly repack. Matching, available lettered scraps A–K are tried first. An unlisted-stock board shows the minimum required footprint; **New wood sizes (optional)** limits that fallback. Check the actual scrap's fit/grain, then use the sheet's **Print sheet PDF** for the saved positions or **Add remaining to print batch** for individual templates. Filtering and cut checks do not move saved marks; excluded furniture is not printed. Confirm **I cut from [letter]** when you use a scrap, and send a new labeled ruler photo before using that letter again. Photo-derived measurements are estimates; print at actual size and verify the calibration line.

### All pieces: selection and placement (UI-28)

Select a part without losing the list's scroll position or keyboard focus. Back/Forward restores the catalog list and search; a direct piece link reveals its row. The location drawing highlights the exact selected part with its ID, including the garden's left and rear frame strips. Surrounding geometry stays faint; for frame parts an optional full-box view highlights the same part. No generic illustration caption; fit requirements remain in the piece details and build steps. Viewing parts does not modify physical progress or move saved cuts.

### Compact navigation (UI-30)

A single compact project bar contains the title, main sections, contextual Pieces tabs, global search and an overlay for More tools. Navigation wraps on smaller screens, with breadcrumbs directly above the current content. All routes and existing browser Back/Forward behavior remain unchanged. This is a shell-only change; no part dimensions, physical progress, stock or saved layouts are changed.

Use **Show only** next to a furniture group to temporarily filter all other furniture out of both Wood and Cardstock; **Select all** restores the full list. The saved cutting layout is unchanged. **Print sheet PDF (JADENS)** / **Download JADENS PDF** applies the existing horizontal offset for the JADENS printer; **PDF without JADENS offset** is actual size with no horizontal offset (for another printer or recalibration).

### Compact stock placement and cached selections (CUT-15)
Filtering a saved layout hides unselected pieces without moving their physical marks. If that leaves scattered pieces, **Repack selection** (on a filtered sheet) or **Repack remaining pieces** explicitly makes a fresh plan for the current scope, archiving the previous plan. Use only unmarked available stock. The scrap allocator minimizes the occupied group footprint before rewarding shared ruler marks and prefers preserving a large unobstructed straight-edge offcut. For example, SN3/SN5/SN6 on K fit in one 97 × 3 mm row at 2 mm gaps. The optimizer is heuristic, not proof of a global optimum. Exact repeated stock selections reuse a validated bounded browser-local geometry cache (including after reload); changes in selected IDs, counts, sizes, material, grain, gap, available scrap or revision trigger a fresh calculation. Cache storage is replaceable and independent of all physical progress and saved layouts.

### Print planner
The printer button in the upper-right opens your persistent selection from any page. Add parts individually or add a furniture item's unfinished parts or current sheet's active uncut parts without leaving your task. Open the planner to add/remove parts by furniture, inspect individual 3D locations, and optionally enable extra copies. Optimize explicitly to match your available scraps and preview the physical cut layout and roll; each selected part shows its suggested stock. Choose **Front + mirrored back** directly above the placement preview and optimize again; both labeled sides are included in the same PDF, with matching top-edge registration marks. Paper settings and the alternative actual-size PDF without JADENS offset are under Layout & printer settings. Queue edits preserve old layout coordinates and disable stale downloads until optimization. Printing does not change cut or build state. Fixed-sheet PDFs still preserve original sheet positions. Existing print-batch local storage is retained.

In **To cut**, each material tab shows its total unfinished part count; its furniture controls count only unfinished parts of that material. Furniture selection is shared across tabs, so the heading distinguishes a finished material from remaining pieces outside the selection. Select a group to restore its pieces. If nothing is selected, new layout and sheet-size controls stay out of the way; saved layouts and reference lists remain available.

### Adaptive cutting-stock search (CUT-16)
The shared wood scrap allocator now adapts its work to selection size. Up to four pieces get a bounded exhaustive search of simple straight-cut partitions (horizontal/vertical splits, aligned edges, safe-zone corners and stock assignments); this is exact for that finite model only when the search completes, not all possible 2D layouts. Medium (5–24) and larger selections get fast greedy passes plus a deterministic, capped contact-candidate search. Extra ordering passes run only when the first plan leaves meaningful spread, consolidation opportunities, or a part that individually fits unassigned. Every piece remains accounted for even when the deeper search budget is exhausted.

The score prioritizes matching as many pieces as possible; then compares estimated stock area, occupied footprint, avoiding repeated scrap handling (500 mm²-equivalent per used scrap), and straight-line cut effort (20 mm²-equivalent per estimated cut run). These are tunable planning weights, not measured cutting costs. Smaller stock and compact, low-effort cuts can beat fewer but much larger scraps. The largest untouched safe-zone strip is a tie-breaker. Old validated cached geometry is retained as an incumbent on optimizer upgrades and replaced only by a strictly better score; identical up-to-date inputs return the best cached geometry immediately. The derived cache holds up to 16 entries and about 500,000 JSON characters, separate from cut progress and saved plans. No automatic repack or print. Tests: `node tests/adaptive-stock.mjs`, `node tests/compact-stock-cache.mjs`, `node tests/scrap-print.mjs`.

### Compact paper labels (PRINT-06)
The piece key is removed. Names, IDs, compact dimensions and grain are fitted inside cut outlines, using small type for narrow strips. The stock header identifies the scrap; labels do not repeat that header or the furniture name. Only when information will not fit may a short supplemental label use free paper space, without adding length. The 100 mm scale check also uses free space first, with a short footer only when needed. The SVG and actual-size PDF use the same geometry and text placement; old saved paper layouts keep the same cutout positions but their export length is recalculated without the old key. Actual tiny-type legibility depends on printer resolution.

### Shared piece references and 3D rendering

Build-step piece lists, named instructions and drawing IDs use the same full hover/focus and detail system as remaining-cut and print references. The tooltip resolves the stable piece key to canonical geometry and current status, and highlights matching geometry in the active diagram. Click a named piece or press Enter to inspect it; cut/collect controls stay independent. The shared projection/face pipeline supports animated assembly, expected-result thumbnails and installed-part highlights without changing the step-specific geometry or camera. Multi-section walls have one callout; only real known cut IDs get piece references. Fits awaiting measurement, historical plans, hardware and generic assembly objects are not passed off as verified individual cutouts.
