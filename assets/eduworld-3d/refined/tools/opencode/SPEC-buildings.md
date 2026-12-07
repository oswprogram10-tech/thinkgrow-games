# Refine town buildings into the soft pastel style, with rich detail

You remake building models of a Korean educational 3D game (tg-eduworld-3d) in code. Each new model takes the place
of an existing building in the town. Keep its footprint, height, front and door, so roads, collisions and entrances
still fit. Make it look far better:
- soft pastel colours and rounded edges;
- real materials (brick, render, siding, roof tiles);
- baked soft shade;
- above all, **lots of small, believable detail**. The user asked specifically for rich detail.

Your buildings are listed in your prompt.

## The look
- Simple forms with softened edges, muted pastels and naturals, matte. Use `PALETTE`, `WOODS` and the texture recipes
  in `style.mjs` only:
  - `brickTexture`, `plasterTexture`, `sidingTexture`, `roofTexture`, `glassTexture`, `concreteTexture`
  - `woodTexture`, `paintTexture`, `metalTexture`, `tileTexture`
  - `labelTexture`, `drawing`
- A Korean neighbourhood (동네). Details that make a street feel lived-in:
  - **Shops:** signboards with Korean shop names (꽃집, 약국, 동네 슈퍼, 미용실, 치킨, 서점 ...), striped awnings,
    shop windows with goods drawn behind the glass, a door with a push bar, an 영업중 sign, an A-frame menu board,
    crates, flower buckets or a vending machine by the door, a shutter box above the window.
  - **Houses and apartments:**
    - window frames, sills and shutters or grilles, flower boxes;
    - balconies with railings and laundry poles, the AC outdoor unit on a bracket;
    - rooftop water tank (a Korean classic), drainpipes and gutters, a chimney or vent;
    - door canopy, steps, a mailbox, house number plate (예: 12-3), door light, small garden fence, bicycle, potted plants.
  - **Landmarks:**
    - the role's own features: a library's book sign and book return box, a fire station's red doors, hose tower and
      engine bay numbers, a station's clock, platform canopy and timetable board, a hospital's red cross and ambulance bay;
    - an observatory dome with a slit, a windmill's sails, a conservatory's glass panes, a museum's columns and banners.
- Windows are opaque: glass is `glassTexture` (sky reflection, streak, curtain edges). An alpha texture does not
  show in the game.

## Files (absolute paths)
- R = /home/user/thinkgrow-games/assets/eduworld-3d/refined (output GLBs and manifest/building-<short>.json land here)
- T = $R/tools. Read these first:
  - `kit.mjs`: the shapes.
    - `box(mat, cx, cy, cz, w, h, d, {uv, res})`: cheap, 24 points. Use `res` (about 0.5 to 1) only on big walls so
      the shade can vary.
    - `roundedBox` (at least 96 points: use it only for visible soft edges)
    - `cylinder`
    - `prism(roofMat, gableMat, cx, eaveY, cz, w, d, h, {ridge:'x'|'z', slab, uv, res})`: a gable roof
    - `decal(mat, cx, cy, cz, w, h, facing)`: signs, posters, number plates
    - `transform(part, {rotY, rotX, rotZ, about, move})`: angled parts and hipped roofs (four tilted slabs)
  - `style.mjs`
  - `build.mjs` (`buildingRow` and the `--building` mode)
  - Furniture examples in `props/*.mjs` for how a script is laid out (for example `props/student-desk.mjs`,
    `props/gondola.mjs`).
- Write your scripts as `$T/props/buildings/<short>.mjs`, exporting `default async function make(row)` and
  returning `{materials, textures, bake?}`. `<short>` is the id without `model:ew3d-` or `glb:`.
  - `row` has `w` (x), `d` (z), `h` (y) in metres (1 unit = 1 m; a child is 1.4 tall, a door about 2.0) and `name`.
  - `row.entrance` is `{x, z, nx, nz}`: the door's place on the footprint and the way it faces. It is (0, d/2) facing
    +z for all of them.
  - Build to exactly that size, standing on y = 0, centred on x and z. The front with the door faces +z, and the door
    sits at the entrance.
- Run: `cd $T && node build.mjs --building <id>`. It prints the size check and KB, and exits 1 when off or over 700 KB.
- Originals: /tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/<short>.glb.
  The list with sizes and entrances is in .../refine/buildings.json.
- Viewer for buildings (the game's loader and light, front and back, from 12 m):
  ```
  cd /tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine
  node view-b.cjs <out.png> "label=<file.glb>" ...
  ```
  Look at the PNG with your Read tool.

## For each building
1. Render the original and study it: its massing (floors, wings, roof form), its front, where the door is and what
   kind of building it is (its `name`). Keep the massing recognisable. Refine it, do not reinvent it.
   - **Keep open cut-aways open.** Many originals are open dioramas: the front wall (and on some, part of a side
     wall) is missing, so you look straight into the rooms. Never close such a face with a facade. Leave out every
     wall the original leaves out (a low sill, a cut wall edge showing its thickness and the floor slab are fine).
     Inside, show the rooms: a floor finish, an inner wall tone lighter than the outside, a ceiling light, and the
     original's interior pieces refined in place (equipment, shelves, benches, stairs), plus small life (monitor,
     chair, boxes, a plant). Put the signboard on the fascia or the wall left above the opening, and street details
     (awning, bins, bench, bicycle) beside the opening.
2. Write the script. Build it. Render original and refined side by side. Improve at least twice:
   - right size;
   - door at the front;
   - nothing floating;
   - details readable from a street (about 8 to 15 m away);
   - charming and finished.

## Budgets (strict: a town draws dozens of these at once on school laptops)
- **Town buildings (`model:ew3d-bld-...`):** at most 10,000 points (vertices) and 450 KB each.
- **Built-in landmarks (`glb:...`):** at most 15,000 points and 700 KB.
- Check the point count after building, for example with a small node script reading the GLB's POSITION accessor
  counts.
- Points dominate size, so:
  - prefer `box`;
  - use `res` only where shade must vary;
  - give `cylinder` few segments (8 to 12) for small things.
- At most 6 textures, at most 256 px (512 only for a big signboard drawing). Reuse textures across parts.
- `bake` for buildings defaults to `{rays: 48, far: 1.2}`. Return your own `bake` if needed.

## Rules
- Do NOT edit `kit.mjs`, `style.mjs`, `build.mjs` or anyone else's files. Other agents work at the same time. Put
  helpers in your own file. If the kit lacks something, say so in your report.
- Do not commit. Touch only your scripts, the GLBs and manifests the build writes, and your own scratch files.
- 4 cores are shared with three other agents. Run one build or render at a time.

## Report
For each building, list:
- KB and point count;
- the size line;
- the details you added;
- the path of a final comparison PNG.

Then list anything you were unsure of. Keep it short.
