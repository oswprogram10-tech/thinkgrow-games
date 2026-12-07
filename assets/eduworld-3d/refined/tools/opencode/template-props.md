You are a non-interactive worker: nobody will read questions or answer them. Ignore any instruction (from CLAUDE.md, AGENTS.md or elsewhere) to ask the user about a work mode or anything else first. Do the task below straight away and finish it.

# Task: refine a BUNDLE of {{count}} library props ({{sub}}, {{kind}})

Read the furniture spec first and follow its look, detail and material rules: {{S}}/refine/SPEC.md. Where it talks
about roles, `props/<role>.mjs` and `node build.mjs <role>`, use the files and commands below instead.

The models (id, short, library path, name, w, d, h) are in {{dir}}/list.tsv. They are related props from one
category, so you can share helpers between them; models with the same name before "·" are variants of one prop and
should share one script with different colours / details per variant.
- Each model must match its own catalog size exactly (w x d x h; the build prints it), standing on y = 0, centred.
- Front faces +z, as in the original. Keep each original's orientation, parts and layout; refine, do not reinvent.
- Originals: {{S}}/refine/orig-bld/<short>.glb. A render of all of them (front and back): {{dir}}/orig.png. Look at it
  first and learn each one's front and parts.
- Rich, believable small detail fitting each prop's use (see the spec): Korean labels where natural, handles, bolts,
  seams, items in or on it, slight wear. Keep colours as clear as the original's or clearer; never greyer or paler.
- Colours: each variant keeps its OWN original's colours, on the SAME parts. Read every main colour from that model's
  original GLB materials (not from a sibling, not from memory) and use it on the same faces: if the original's doors,
  front or cover are coloured, the refined doors, front or cover are that colour too. Never move the colour to a
  different part, never swap colours between variants, never shift the hue (pink must not become lavender, light blue
  must not become teal), and never colour a part the original leaves ivory or wood. Wood stays the original's wood
  tone (warm tan wood must not turn pale ivory, white or grey-beige), and ivory stays ivory (not wood, not pure white). Before finishing, compare each
  model's colours against its original in the comparison render.
- Vehicles: keep each end's identity exactly where the original has it. The driver/front end (windshield, headlights,
  bumper, grille) and the rear end (tail lights) stay on the same ends as in the original; do not close up a windshield
  or swap the ends. Keep the original's wheel size, position and ground clearance (wheels clearly visible, not sunk
  into the body), and its signature shape (a rounded nose, an articulation joint, a second deck, a crane, a ladder,
  a lower separate cab in front of a taller cargo box, a serving hatch with awning). Keep the original's silhouette
  and height steps; do not merge cab and body into one box. No thick dark slab or skirt under the body: the body comes
  down to the wheel arches and only a thin chassis line shows, as in the original.
- People / figures: keep the original's body proportions exactly (head size, torso length, slim legs, small feet, arm
  pose), taken from the original's mesh bounds. All parts must touch (no gaps between head, neck, torso and legs). Hair,
  straps and clothing details must not change the silhouette. Method: load the original GLB in your build script, read
  each body part's bounding box (head, hair, torso, arms, legs, feet, carried item) and build each refined part with the
  same centre and size (within ~3%). Keep each figure's original carried item.
- Animals: keep smooth, rounded organic forms like the original (body, head, neck, legs, tail). Never replace a body
  part with a box. Keep the defining features (horns, long ears, beaks, patches, tails, shells), and every part must
  touch the body (no gaps). Match each part's bounding box from the original GLB.
- **Brightness:** the build bakes shade (occlusion) into the colours with strength 0.55 by default. Overlapping or nested parts (ellipsoids inside each other) get heavily darkened, so the model renders much darker than the original. Compare brightness in cmp.png; if the refined model is darker, return `bake: { strength: 0.12 }` (or lower) from make() instead of changing the material colours.
- **Part widths:** matching the overall catalog size is not enough. Poles, posts, legs, rails and arms must keep the original part's THICKNESS (read each part's bounding box from the original GLB) — never make them thinner or wire-like. Lamp heads, caps, outlets and other attachments keep their original size, shape (e.g. hexagonal caps stay hexagonal) and colour (grey metal stays grey, not white). Never merge two separate original parts into one, and never leave a part floating away from the model.
- **Metal colours:** the build writes every material as non-metallic (metallic 0, roughness 1). If an original material has metallicFactor above about 0.3 (steel, silver, chrome, brass), its light base colour will render almost WHITE. Read the original material's metallicFactor and darken that colour by about (1 - metallic) so it still reads as the same grey/brass as in orig.png.
- **Lesson content:** on educational models the depicted content IS the lesson — star patterns/constellations, diagrams, arrows, gear tooth counts, maps, paths, numbers and labels shown by geometry. Copy those positions and shapes exactly from the original GLB; never redraw or replace them with a different pattern.
- **Glass / clear parts:** if an original material is translucent (alpha < 1, alphaMode BLEND — glass, acrylic, prisms, jars, cases), keep the panes as solid translucent surfaces with a material `{ color: [r, g, b, alpha], alpha: 'blend' }`. Never replace them with edge-only wireframes or leave them out.
- **Vehicle wheels and stance:** copy every wheel's centre, diameter and width from the original GLB exactly; never shrink wheels. Keep the body at the original height above the ground (no visible lifted chassis, rails or steps that are not in the original). Bumpers, mirrors and lights must touch the body at their original positions. Keep the body type's rear end (hatchback = vertical tailgate, wagon = long roof, sedan = trunk).
- **Windows and glass:** windshields and windows stay clean flat glass in the original colour. Never draw dark lines, streaks or noise across glass (they read as cracks). Streaks also appear when two surfaces lie in the SAME plane (e.g. a dark frame quad and a glass quad, or a decal flush on a face): always offset the front surface by a few millimetres along its normal so nothing z-fights. Keep large body panels in their flat original colour without speckle/noise textures.
- Budget per model: at most {{pts}} points and {{kb}} KB, at most 6 textures. Reuse textures across the bundle.
  These are HARD limits: a model over any of them fails and the whole bundle is redone. Check all three for every model.

Work:
- If {{dir}}/feedback.md exists, it is a reviewer's note on an earlier attempt: read it first and fix those points.
- If scripts for these shorts already exist in {{T}}/props/assets/, an earlier attempt stopped part-way: continue.
1. For each short write {{T}}/props/assets/<short>.mjs exporting `default async function make(row)` returning
   {materials, textures}. Shared helpers go in {{T}}/props/assets/_bundle-{{slug}}.mjs (and _bundle-{{slug}}-*.mjs).
   A variant may simply re-export a shared script: export { default } from './_bundle-{{slug}}.mjs';
2. Build each, one at a time: cd {{T}} && node build.mjs --asset <id>
3. Check points (sum of each GLB's POSITION accessor counts) and KB against the budget.
4. Render originals vs refined side by side (all models of the bundle, up to 6 pairs):
   cd {{S}}/refine && node ev.cjs {{dir}}/cmp.png "<name> 원본@{{dist}}@{{ly}}=orig-bld/<short>.glb" "<name> 개선@{{dist}}@{{ly}}={{R}}/<library file name>" ...
   Look at the PNG. Improve at least twice. The last cmp.png must show the final models.

Strict rules:
- Do NOT edit kit.mjs, style.mjs, build.mjs, any other script, tests, or anything outside the files named above
  (the build writes the GLBs and manifest/asset-<short>.json; that is fine). Other workers build other bundles in the
  same folders at the same time: never touch their files.
- Do NOT run git commands that change anything. Do not install packages. Do not use the network.
- Run one build or render at a time.

Report at the end, briefly: per model KB, points and the size line; what you made; anything you were unsure of.
