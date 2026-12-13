# Repository working instructions

Read README.md and project.json first. Use project.json as the shared source of truth; update affected dimensions, parts, grain, notes and material counts together. Keep historical oven/fridge dimensions unchanged unless the user supplies an actual correction. Exclude already-built garden bed parts from new layouts; retain old draft records as reference. Preserve stable piece IDs and local cut/progress records. Never treat draft geometry as cutting approval.

Use whole-mm nominal part sizes and manual marks, explicit sand-to-fit notes, and the future-cut spacing standard below; fractional stock thickness is acceptable. Existing 1 mm layouts remain historical/current until deliberately revised, not a standard for new plans. Prefer simple straight rows and long shared guide lines, with critical grain along slender pieces. When stock or geometry changes, check all affected cut layouts and drawer/cabinet fit. Avoid generating decorative images or committing personal photos; use the existing interactive browser app. Ask for or flag uncertain physical measurements rather than making them exact. Keep code, data, docs, and cache version consistent in a single commit. Record changes and test limitations in the response. Browser local changes are not repository changes.

## Durable user requirements and change control (2026-12-13)

This section is mandatory for every future project change, including small UI fixes and refactors. Explicit user requests are persistent acceptance requirements, not disposable implementation suggestions.

- Before changing anything, read this register and relevant existing requirements, project data, and affected code. Treat prior explicit requests as constraints even when the current request does not repeat them.
- Record each new explicit request in this register (or a linked, version-controlled requirement entry) in the same change that implements it. Include the intended observable behavior and scope, not merely the implementation technique. Keep entries concise, stable and searchable. Record superseded requirements as such with the user's decision; never silently delete them. Distinguish explicit user requests from agent-selected implementation details and provisional physical assumptions.
- Preserve every unrelated requirement. Review the affected requirements before committing, add or update regression tests where practical, and verify the observable behavior, not merely successful parsing or markup generation. State what was verified and what could not be tested.
- If two explicit requirements genuinely cannot both be satisfied, or a physical/safety constraint prevents one, surface the specific conflict, consequences and preferred resolution to the user. Do not silently override a prior request or treat a newer request as blanket permission to erase it. Continue independent non-conflicting work. For ordinary implementation choices that do not change user requirements, use best judgment without asking for approval.
- If an older feature is missing or broken, treat it as a regression to repair, not evidence the requirement no longer applies.


- **Hard cutting constraint:** Every newly hand-cut wooden part or jig must have whole-mm cut dimensions and a minimum in-plane width of 2 mm. Prefer wider strips when practical. Fractional stock thickness, fit clearances, existing parts and sand-to-fit targets are allowed, but must never be presented as fractional cut instructions. For sub-2 mm spacing use existing paper/card/plastic thickness or folded paper with a wide grip tab, not a narrow wooden cut. Exclude these shims from wood cutting layouts; show their actual placement without misleading cut dimensions. Preserve historical already-cut dimensions; if replacement is necessary specify a whole-mm blank and sand to actual fit. Check all new parts, jigs, diagrams and gathering lists against this rule.

### Explicit user acceptance register

This initial register consolidates known prior requests; it is not a claim that every historical conversation has been exhaustively reviewed. Existing mandatory rules elsewhere in this file remain in force.

| ID | User requirement | Acceptance check |
| --- | --- | --- |
| UI-01 | Less is more; concise assembly content without losing core build requirements. | Primary action is short and visual; full necessary details remain available, not deleted. |
| UI-02 | Next must not move as the builder clicks through instructions. | Repeated Next clicks at the same cursor/touch position work across short/long frames, cure labels, step boundaries, normal and fit-to-screen modes; fixed button footprint and stable location. |
| UI-03 | All primary construction animations are angled 3D, not flat 2D substitutes. | 3D pieces and assembly action visible; orthographic reference is supplemental. |
| UI-04 | Show piece IDs, allow all-label toggle, distinguish long/short sides and label joining edge lengths in mm. | Labels and dimensions remain accessible during every applicable assembly action. |
| UI-05 | Every furniture item has a visual pre-build gathering checklist with shapes and IDs. | All required pieces, hardware and gauges can be collected before starting. |
| UI-06 | Main miniature items are clickable, with cutting-board locations and construction animations; show build order numbers. | Click item to see correct board pieces and assembly; build order visible. |
| UI-07 | Explain why positioning aids are needed; support missing/skipped steps and what can safely be done now or later. | Dependency-aware workflow, saved skips/missing status, clear independent next actions; no unnecessary blocking. |
| BUILD-01 | No guesswork on glue or placement. | Name mating pieces, show actual glue surfaces, correct orientation, gauges in place and removal, fit and cure checks. |
| BUILD-02 | Back counter must be shown from the correct front; install fixed panel then each door individually. | Oven left, B9 fixed right, B6/B7/B8 individually handled; no door-to-door glue; B7/B8 supports visible with exact hinge faces, separate structural/front/hinge layers. |
| BUILD-05 | B12 and B13 are already physically cut at 6 × 20 mm in 3 mm wood. | Preserve both physical pieces; never shorten to match nominal model. Flag the 1 mm upper model discrepancy until actual carcass geometry is confirmed. |
| BUILD-03 | Fabric-strip hinges must be shown explicitly. | Fixed and door ends, dry bridge, cure and swing steps visible; unverified physical fit clearly flagged. |
| BUILD-04 | Sink guide must explain basin construction and how it fits into countertop. | Actual pieces, basin material/assembly, opening and attachment shown; dry-fit before cutting. |
| CUT-01 | Whole-mm hand cuts, grain direction shown; prioritize fit and repeatability, preserve already cut pieces. | No fractional freehand cut requirement; actual-size templates only after calibration; existing layouts/progress not silently changed. |
| CUT-04 | No fractional-mm hand cuts; no hand-cut wooden strips narrower than 2 mm. | Shims use existing paper/card/plastic thickness; no sub-2 mm wood cut instructions or misleading shim dimensions. |
| CUT-02 | Prefer small boards/offcuts, avoid wasting large stock, align cuts where practical; account for both grain directions. | Optimize after accuracy and ease of cutting; no forced cross-grain or overly crowded layout. |
| CUT-03 | Ruler marks must be usable with the short metric ruler; show paint sides. | Transfer marks from named reference points, show finish/bare glue faces and piece IDs. |
| DATA-01 | Preserve existing construction progress and prior confirmed design choices. | Stable IDs and migration checks; no silent resets or unnecessary recuts. |

## Mandatory assembly design rule: minimize measuring and guesswork

Optimize the physical build, not just the finished model. Every new or revised furniture design, cutting plan, assembly sequence, animation, and hardware installation must minimize independent ruler measurements, eyeballing, and unsupported positioning during gluing. This is a requirement, not an optional suggestion.

- Prefer self-locating joints, flush edges, existing cut pieces as positioning gauges, assembly against a flat surface or straightedge, and physical stops. Design the assembly order around these references; build subassemblies flat or upside down when easier.
- When a measurement cannot be eliminated, measure once from a named reference edge and reuse a story strip, paper template, matching removable spacer blocks, or a known piece. Give whole-mm marks; use the actual fitted pieces and sand-to-fit instead of requiring fractional-mm precision.
- For every positioning-sensitive step, identify the piece IDs, reference surfaces, temporary guides and their placement, exactly which contact faces receive glue, which pieces must remain unglued, when to remove guides, and a simple fit/check before proceeding. Show the positioning aids in the animation or a focused diagram whenever text alone would leave ambiguity.
- Dry-fit before irreversible cuts or glue; use the first fitted component as a template for duplicates. Never invent dimensions for unmeasured physical parts, and flag any unavoidable fit decisions explicitly.
- Preserve existing cut/assembled parts and stable progress; prefer temporary scrap or paper aids over new stock consumption. Keep instructions short and actionable, with extra reference details collapsed.
- Before committing a design or assembly change, review the full physical sequence for avoidable measuring and guesswork, verify that guides and glue contacts are physically feasible, and disclose remaining manual measurements or unverified fit. Example: use B10 flat against B2 on B5 to locate B11; do not ask the builder to independently measure B11's position.

UI preference: less is more. Show only information needed for the current action by default. Put reference details and optional controls behind expandable sections; preserve necessary grain and fit warnings and all underlying project data.

When building in the recommended order, check later unbuilt furniture pieces for suitable temporary gauges before adding dedicated spacers. Name the borrowed piece ID, its orientation, exact role and removal/return step. Prefer safe, stable fits over forced or stacked substitutes. Supply labeled reusable scrap jigs with dimensions and quantities only where needed; show them in the assembly guide and cutting workspace. Every furniture guide ends with a contextual installation animation showing its neighbors, physical reference surfaces, clearances and whether to fix or leave removable.

All joining steps must have a clear glue plan: exact receiving piece ID, face/edge, and contact extent; show temporary gauges in the primary animation in blue, and red glue maps/close-ups including hidden surfaces. Mark no-glue steps, never glue temporary guides or moving surfaces, and follow the actual adhesive label. Prefer a thin film, dry-fitting, gentle padded supports and clean squeeze-out. Cite reliable adhesive/manufacturer guidance when updating practices.

Visual-first assembly is mandatory: one primary player with short action prompts, IDs, actual spacer placement, red glue-contact animation, seating, cure gate and removal. Include each door's hinge and magnet operations and final installation in the same navigation. Never hide essential action in a wall of text; collapse written reference. Keep cure time user-controlled. If a physical landing is unconfirmed, visibly stop rather than fabricate contact.

All primary assembly actions must show angled 3D pieces with recognizable IDs and glue faces. Flat orthographic views may remain optional references. Test physical contact, jig intersections, and curing sequence; mark schematic hardware and unresolved fit explicitly.

Contextual glue mode is mandatory: show labeled actual mating pieces in the same orientation, ghosted dry-fit footprint and exploded glue view with matching contact links. Only use parts installed earlier or in the current operation; future parts cannot create a red contact region. Do not guess missing contact. Finish by seating the parts in the same player.

Every furniture guide must include a visual gathering checklist with active piece IDs, shapes, dimensions, quantities, hardware and borrowed guides; exclude superseded cuts and flag unconfirmed hardware. Keep collection checks independent of cut/build progress.

Every named gauge must appear at its real position with visual alignment and removal. Show long/short edge dimensions and matching contact lengths in primary angled views; keep all-label toggle accessible. Prefer accessible edge glue over measuring footprints.


## Precision-first construction plan (2026-12-12)

**Status:** Planning standard for the next cutting/build session; not an implemented repack or approval to recut furniture. This supersedes the older 1 mm gap recommendation for future layouts in README.md. Existing project.json geometry, cut layouts, stable IDs and progress remain unchanged. The builder reported poor fit/quality from manually marking crowded layouts with a thin ruler and mechanical pencil. Optimize in this order: accuracy, repeatability, ease of cutting, ease of assembly, then wood conservation. Prefer physical constraints over repeated independent measurements.

### Available tools and materials
- Existing large flat metal L/framing square, short metal straight ruler, clear metric ruler, plastic set squares and protractors, shape stencil, two sliding gauges (appear to be sewing/seam gauges), gridded cutting mat, X-Acto, mechanical pencil, mini clamps, assorted balsa stock and a large assortment of popsicle/craft sticks in different lengths and widths.
- Existing JADENS thermal printer; exact model, supported paper/label dimensions, adhesive type, print resolution and scaling behavior not yet confirmed. A provisional 4 × 6 in calibration PDF was provided separately in chat; do not assume the printer accepts this size.
- Reuse existing rulers and squares. Use metal only for knife guides; plastic is for layout/checking. Check the metal square by a flip test against a known straight edge, not the presumed factory edge of the balsa. Use a rigid, flat, stable work surface under the cutting mat; use non-slip backing on the straightedge if needed.
- If purchasing tools, prioritize a digital caliper (readout resolution is not accuracy; verify zero and avoid compressing soft wood), then a small thick-base machinist square for 3D assembly. Fresh blades and a rigid sanding block are important. Defer metric marking-hole T-rule until the printer test; optional stripwood cutter with length stop and precision sanding jig. Craft sticks can be harder than balsa: test scrap, use a suitable cutter or fine saw rather than forcing the knife.

### First task: calibrate the printer
1. Confirm model, media size and printable area. Print the provisional calibration template or regenerate for actual media at 100% / Actual Size, not Fit to Page, with automatic shrinking disabled. Use PDF/vector or native-resolution output when supported.
2. Measure from line center to line center: horizontal 80 mm and vertical 100 mm outer rectangle, 25 × 25 mm square, horizontal 50 mm line, 20 × 30 mm practice rectangles, and 3 mm gap on the provisional 4 × 6 template. Confirm against the actual PDF labels before using; if media differs, choose appropriately sized horizontal/vertical references.
3. Repeat on at least two prints; measure both axes and check squareness and local distortion. Use the longest practical reference lengths. If stable scaling error exists, calculate X correction = nominal width / measured width and Y correction = nominal height / measured height. Apply independently, then print and remeasure. Don't compensate for inconsistent feed or distortion as if it were constant scaling. Retain printer model, media, print settings and measured results.
4. Try on scrap: lightly applied glue stick (regular thermal paper), low-tack removable adhesive, or adhesive-backed labels if available. Check for lifting fibers, residue, curling and moisture warping, especially thin balsa. Let the paper lie flat; use the least adhesive that keeps the template from moving. Align grain before attaching. Do not assume adhesive labels are safe on balsa.
5. Cut a few matching test rectangles, peel paper, inspect and dry-fit a simple square mockup. Target roughly ±0.25 mm finished panel dimensions where practical; matched pieces and actual mating clearances matter more than an arbitrary tolerance. No fractional freehand cutting requirement. Verify repeatability before printing a full set.

### Layout and cutting standard
- New/revised layouts: default 3 mm sacrificial gap between pieces. Consider 2 mm for thin stock only after a successful trial; allow 4 mm around fragile narrow legs/uprights where practical. These are provisional working margins, not validated material limits. Allow adequate outer-edge margin as needed; no assumption that factory edges are square. Repack and revalidate stock capacity before approval, prioritizing small sheets/offcuts and whole-mm dimensions. Preserve grain along slender parts, stable IDs, historical cuts and saved progress.
- Prefer calibrated, actual-size individual furniture or small-group print templates to drawing an entire sheet. Show each part ID, quantity, nominal dimensions, grain arrow, fine finished-edge line, clearly hatched waste and keep side; show calibration references and page registration marks if tiling large parts. Avoid splitting a part across pages if possible. Make labels readable without obscuring the edge. On-screen zoom is never a physical measurement.
- If manual marking is unavoidable, establish a verified straight/square datum, measure once from it, transfer with a square or physical stop, and avoid accumulated measurements. Fine mechanical pencil for final boundaries; Sharpie only for IDs or waste, not exact cut lines (ink may bleed).
- Place a rigid metal straightedge on the keep side, hands clear of the blade, and cut on the waste side leaving a small sanding allowance where feasible. Use a fresh sharp blade, first pass very light, then controlled shallow passes without force. Keep the blade perpendicular through the sheet thickness; cut short cross-grain ends while supported before releasing narrow strips along grain. No plastic knife guides or unsafe forcing of thick wood.
- Sand to finished size with a rigid flat sanding block and square fence. Clamp or hold matching panels/legs together gently and gang-sand their corresponding ends/edges; check absolute dimension as well as consistency. Use a fitted first part as the physical template for duplicates. Do not sacrifice accuracy to shared cuts or wood savings.

### Reusable craft-stick jigs and part options
- Measure representative sticks by width, thickness and usable straight length (exclude rounded ends); note variation, warping and straightness. Do not treat nominal stick sizes as verified stock.
- Build a flat reusable 90-degree assembly station with verified perpendicular fences; use removable spacers/story strips, repeat-length stop blocks, sanding sticks with abrasive fixed to a rigid backing, and temporary supports. Label actual dimensions, protect jig from glue and show its placement/removal. Reuse existing suitable parts as gauges first. No need to cut new dedicated balsa gauges repeatedly.
- Consider craft sticks for narrow legs/uprights, door frames, fences, flooring, braces, shelves, drawer fronts or trim if their real dimensions and strength suit the design; keep large appliance panels in suitable sheet stock. Test joints and cutting method before substituting. Basswood is another possible future choice for fragile components, not an approved material change.

### Quality control and salvage before assembly
- Gather all active parts for the unit. Check each part's width/length/thickness as relevant, straightness, square corners, perpendicular cut edges, chips/cracks and matching counterparts. Inspect and dry-fit complete subassemblies before permanent glue. Use actual opening sizes to fit doors/drawers, not nominal geometry alone.
- Oversized: sand to a straight reference and recheck. Undersized: assess whether a shim, revised mating part or selective remake is appropriate; don't silently change design dimensions. Crooked/beveled: square by sanding if enough stock remains; otherwise remake. Chipped/split: assess structural/contact area, repair cosmetic defects where feasible and remake weak parts. Preserve usable pieces and history rather than wholesale recutting. Test one finished drawer/door before duplicating.
- Assemble against flat surfaces/fences and physical gauges. Verify joint contact, perpendicularity, alignment and door swing before gluing; allow cure and remove temporary guides. Continue independent steps if a piece is missing, and explicitly mark blocked/skipped steps and what can safely proceed. Keep prior visual-first 3D, one-action, exact glue-contact, hinge-landing, no-guesswork requirements.

### Future app implementation checklist (not yet implemented by this note)
- [ ] Add measured craft-stick inventory and reusable tools/jigs, distinguishing measured from assumed sizes.
- [ ] Add print mode with physical media dimensions, margins, actual-size export, separate X/Y calibration, calibration page and verification; avoid dependence on browser zoom. Support per-furniture/group templates with grain, IDs, waste hatching and optional tiled alignment marks.
- [ ] Repack only new/uncut or explicitly approved replacement layouts using 3 mm default gap; validate bounds, non-overlap, grain, stock capacity, whole-mm sizes and stable IDs. Preserve old layouts and cut/progress records, avoid accidentally resetting existing work.
- [ ] Add pre-assembly inspection, dimension checks, matching-piece and dry-fit gates, plus repair/remake status. Allow missing/skipped/deferred steps with dependency-aware next steps; keep the UI simple, extra information collapsible.
- [ ] Add reusable jig/stop/spacer inventory and visually demonstrate physical placement, glue avoidance, removal and reuse. Use existing tools before adding new purchases.
- [ ] Validate one real-world print/cut/sand/assemble trial before rolling out to the rest of the project.

Next session: confirm printer media, run calibration and adhesive test, then cut and inspect a small matched test set. Do not buy a marking-hole ruler or revise every cut list until this test establishes whether printed templates work. No confirmed printer accuracy, adhesive behavior, craft-stick dimensions or revised sheet counts yet.
