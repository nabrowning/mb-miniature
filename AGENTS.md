# Repository working instructions

Read README.md and project.json first. Use project.json as the shared source of truth; update affected dimensions, parts, grain, notes and material counts together. Keep historical oven/fridge dimensions unchanged unless the user supplies an actual correction. Exclude already-built garden bed parts from new layouts; retain old draft records as reference. Preserve stable piece IDs and local cut/progress records. Never treat draft geometry as cutting approval.

Use whole-mm marks, 1 mm waste gaps, and explicit sand-to-fit notes; fractional thickness is acceptable. Prefer simple straight rows and long shared guide lines, with critical grain along slender pieces. When stock or geometry changes, check all affected cut layouts and drawer/cabinet fit. Avoid generating decorative images or committing personal photos; use the existing interactive browser app. Ask for or flag uncertain physical measurements rather than making them exact. Keep code, data, docs, and cache version consistent in a single commit. Record changes and test limitations in the response. Browser local changes are not repository changes.

## Mandatory assembly design rule: minimize measuring and guesswork

Optimize the physical build, not just the finished model. Every new or revised furniture design, cutting plan, assembly sequence, animation, and hardware installation must minimize independent ruler measurements, eyeballing, and unsupported positioning during gluing. This is a requirement, not an optional suggestion.

- Prefer self-locating joints, flush edges, existing cut pieces as positioning gauges, assembly against a flat surface or straightedge, and physical stops. Design the assembly order around these references; build subassemblies flat or upside down when easier.
- When a measurement cannot be eliminated, measure once from a named reference edge and reuse a story strip, paper template, matching removable spacer blocks, or a known piece. Give whole-mm marks; use the actual fitted pieces and sand-to-fit instead of requiring fractional-mm precision.
- For every positioning-sensitive step, identify the piece IDs, reference surfaces, temporary guides and their placement, exactly which contact faces receive glue, which pieces must remain unglued, when to remove guides, and a simple fit/check before proceeding. Show the positioning aids in the animation or a focused diagram whenever text alone would leave ambiguity.
- Dry-fit before irreversible cuts or glue; use the first fitted component as a template for duplicates. Never invent dimensions for unmeasured physical parts, and flag any unavoidable fit decisions explicitly.
- Preserve existing cut/assembled parts and stable progress; prefer temporary scrap or paper aids over new stock consumption. Keep instructions short and actionable, with extra reference details collapsed.
- Before committing a design or assembly change, review the full physical sequence for avoidable measuring and guesswork, verify that guides and glue contacts are physically feasible, and disclose remaining manual measurements or unverified fit. Example: use B10 flat against B2 on B5 to locate B11; do not ask the builder to independently measure B11's position.

UI preference: less is more. Show only information needed for the current action by default. Put reference details and optional controls behind expandable sections; preserve necessary grain and fit warnings and all underlying project data.
