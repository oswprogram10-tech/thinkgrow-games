You are a non-interactive worker: nobody will read questions or answer them. Ignore any instruction (from CLAUDE.md, AGENTS.md or elsewhere) to ask the user about a work mode or anything else first. Do the task below straight away and finish it.

# Task: refine a FAMILY of {{count}} nature models with one shared script: {{sub}} ({{kind}})

Read the furniture spec for the look and material rules: {{S}}/refine/SPEC.md (soft pastel, matte, rounded, baked
shade, PALETTE colours from style.mjs, no transparency: an alpha texture does not show in the game). Where it talks
about roles and `node build.mjs <role>`, use the files and commands below instead.

The models (id, short, library path, name, w, d, h) are in {{dir}}/list.tsv. Their names tell the species and the form
(for example 기본 수형 / 넓어진 성장 수형 / 갈라진 줄기·비대칭 수형, or 기본형 / 무리형 ...). Read them all first.
- Each model must match its own catalog size exactly (w x d x h; the build prints it), standing on y = 0, centred.
- Originals: {{S}}/refine/orig-bld/<short>.glb. A render of some of them: {{dir}}/orig.png. Look at it first. Keep
  each species' recognisable form and colour (leaf shape, flower colour, habit); refine it, do not reinvent it.
- Make every species clearly its own: its own leaf or flower colour and shape, and its own branching / clump layout
  (seed the random from the species, not only from the form), so a bed or a row of them looks varied.
- Charming, soft, readable at 3-15 m: rounded soft clumps or leaf shapes, simple textures (leaf veins, petal dots,
  bark), a little colour variation. Real natural colours, slightly softened (greens, flower colours); no grey or
  washed-out white unless the species is white.
- COLOUR CHECK (reviewers reject this most often): in the side-by-side render, every refined model must be at least as
  colourful as its original. Flowers keep their own clear colour (blue stays blue, purple stays purple, pink stays
  pink); leaves stay real green (not grey, not blue-grey, not mint-white). If a refined one looks paler or greyer than
  its original, fix it before you finish. Keep the plant's full volume inside its box; do not shrink it to thin sticks.
- Do not add name tags, ground discs or mats unless the original has one: these are placed in large numbers.

Budget (they are drawn many at once): at most {{pts}} points and {{kb}} KB per model, at most 4 textures (128-256 px).
Reuse textures across the family. Use few segments; prefer a few well-shaped pieces to many tiny ones.

Work:
- If {{dir}}/feedback.md exists, it is a reviewer's note on an earlier attempt: read it first and fix those points.
- If {{T}}/props/assets/_family-{{slug}}.mjs already exists, an earlier attempt stopped part-way: continue from it.
1. Write ONE shared script {{T}}/props/assets/_family-{{slug}}.mjs exporting `default async function make(row)` that
   reads row.name / row.short / row.w / row.d / row.h and returns {materials, textures}. Helpers may go in files named
   _family-{{slug}}-*.mjs.
2. For each short in list.tsv write {{T}}/props/assets/<short>.mjs containing exactly:
   export { default } from './_family-{{slug}}.mjs';
3. Build each, one at a time: cd {{T}} && node build.mjs --asset <id>
   (or a small node loop over list.tsv running the same command; it prints the size line and KB for each).
4. Check points (sum of each GLB's POSITION accessor counts) and KB against the budget.
5. Render up to 6 originals vs refined (different species), e.g.
   cd {{S}}/refine && node ev.cjs {{dir}}/cmp.png "<name> 원본@{{dist}}@{{ly}}=orig-bld/<short>.glb" "<name> 개선@{{dist}}@{{ly}}={{R}}/<library file name>" ...
   Look at the PNG. Improve at least twice. The last cmp.png must show the final models.

Strict rules:
- Do NOT edit kit.mjs, style.mjs, build.mjs, any other script, tests, or anything outside the files named above
  (the build writes the GLBs and manifest/asset-<short>.json; that is fine). Other workers build other families in the
  same folders at the same time: never touch their files.
- Do NOT run git commands that change anything. Do not install packages. Do not use the network.
- Run one build or render at a time.

Report at the end, briefly: the size range of KB and points, what you made, anything you were unsure of.
