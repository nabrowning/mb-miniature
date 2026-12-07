# Repository working instructions

Read README.md and project.json first. Use project.json as the shared source of truth; update affected dimensions, parts, grain, notes and material counts together. Keep historical oven/fridge dimensions unchanged unless the user supplies an actual correction. Exclude already-built garden bed parts from new layouts; retain old draft records as reference. Preserve stable piece IDs and local cut/progress records. Never treat draft geometry as cutting approval.

Use whole-mm marks, 1 mm waste gaps, and explicit sand-to-fit notes; fractional thickness is acceptable. Prefer simple straight rows and long shared guide lines, with critical grain along slender pieces. When stock or geometry changes, check all affected cut layouts and drawer/cabinet fit. Avoid generating decorative images or committing personal photos; use the existing interactive browser app. Ask for or flag uncertain physical measurements rather than making them exact. Keep code, data, docs, and cache version consistent in a single commit. Record changes and test limitations in the response. Browser local changes are not repository changes.

UI preference: less is more. Show only information needed for the current action by default. Put reference details and optional controls behind expandable sections; preserve necessary grain and fit warnings and all underlying project data.
