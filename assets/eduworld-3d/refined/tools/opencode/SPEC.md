# Refine library furniture into the soft pastel style, with rich detail

You remake furniture models of a Korean educational 3D game (tg-eduworld-3d) in code. Each new model takes the place
of a library model in a room, so it must have the same size, the same front and the same purpose, but look far better:
soft pastel colours, rounded edges, baked soft shade, and above all **lots of small, believable detail**. The user
asked specifically that the detail be kept rich. Your roles are listed in your prompt.

## The look (from a reference set of Korean neighbourhood-bathhouse props)
- Simple forms (boxes, tubes, slabs) with rounded edges and corners. Nothing sharp.
- Muted pastels and naturals, matte. Use `PALETTE` and `WOODS` from `style.mjs` only.
- Soft shade where parts meet. The build bakes this for you.
- Small everyday details that make it feel used and real: handles, hinges, screw heads, edge banding, rubber feet,
  number tags, Korean labels, items sitting on or in it, seams, slight wear.

## Files (absolute paths)
- R = /home/user/thinkgrow-games/assets/eduworld-3d/refined (the output GLBs and `manifest/<role>.json` are written here)
- T = $R/tools. Read these first:
  - `kit.mjs`: the shapes.
    - `roundedBox(mat, cx, cy, cz, w, h, d, r, {seg, res, uv})`
    - `cylinder(mat, cx, cy, cz, radius, length, {axis, seg, bevel, caps, uv, res})`
    - `decal(mat, cx, cy, cz, w, h, facing)` with facing 'up', '+z', '-z', '+x' or '-x'
    - `transform(part, {rotY, rotX, rotZ, about, move})` for tilted or angled parts
  - `style.mjs`: palette and texture recipes.
    - `woodTexture`, `paintTexture`, `fabricTexture`, `metalTexture`, `tileTexture`
    - `labelTexture` (Korean text)
    - `drawing(svg, w, h)` for anything drawn: book spines, posters, chalk writing, product boxes
  - `build.mjs`: the runner.
  - **`props/student-desk.mjs`: the finished example. Copy its structure.**
- Originals: /tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig/<model short id>.glb
- Viewer (renders with the game's own loader and room light, front and back):
  ```
  cd /tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine
  node view.cjs <out.png> "label=<file.glb>" ...
  ```
  Look at the PNG with your Read tool.

## For each role
1. Render the role's originals with the viewer and look at them.
   - **Learn their front:** which side faces +z (the "앞" view looks from +z, slightly to the right).
   - Learn their parts and layout.
   - Model front is +z by the library's rule:
     - a chair's sitter faces +z;
     - a shelf or cabinet opens toward +z;
     - a counter's customer side or a desk's sitting side is the one the original shows at +z.
   - Keep each original's orientation. If unsure, match the original exactly.
2. Write `$T/props/<role>.mjs`.
   - It exports `default async function make(row)` and returns `{materials, textures}`, like the desk.
   - `row` has `w` (x), `d` (z), `h` (y) in metres, plus `variant` (0, 1, 2 ...) and `name`.
   - Build the model to exactly that size, standing on y = 0 and centred on x and z.
   - One script covers every model of the role. Variants must look clearly different: colour scheme, wood, and a
     detail or two (as in the desk). Where the original's variants differ in form (for example 2-seat and 3-seat
     sofas, curved and straight desks, a teacher desk and a computer desk), follow the catalog `name` and make that form.
3. Run `cd $T && node build.mjs <role>`.
   - Each line prints the size against the catalog and the KB.
   - It exits 1 if a size is off or a file is over 700 KB.
4. Render original and refined side by side, look closely, and improve. Do at least two rounds.
   - Check that the front is right and nothing floats or sinks.
   - Check that the details read at a glance, and that it looks finished and charming, not like a few boxes.

## Detail (required)
- Every model needs at least 6 distinct kinds of small detail fitting its use. Examples:
  - **Shelves:** books of varied heights, colours and thickness with spines drawn, a few lying flat, bookends, a
    plant or box, Korean category labels on the shelf edges.
  - **Chairs:** seat and back shapes, a curved back (several slats or a tilted panel), a stacking bumper, foot caps,
    rivets.
  - **Sofas:** cushions with piping seams, stitched lines, a throw pillow, wooden feet.
  - **Counters:** a POS screen, a card reader, a receipt roll, a bell, a menu stand, kick-plates, drawers with pulls.
  - **Boards:**
    - a chalkboard has chalk writing, a chalk tray with chalk sticks and an eraser;
    - a pinboard has notices, magnets and pins;
    - a whiteboard has markers.
  - **Cabinets:** handles, hinges, ventilation slots, a key lock, number plates.
  - **Beds:**
    - a bed has a pillow, a folded blanket and a headboard detail;
    - a care bed has side rails, castors and a chart holder.
  - **Kitchen and lab:** a tap, a basin rim, drawer pulls, a tiled splash back, a soap dispenser, beakers.
  - **Workbenches:** a vice, tools on a pegboard, a pencil, wood shavings.
  - **Waiting seats:** a beam frame, armrests, seat numbers.
- Korean text where natural (labels, signs, menus, notices), via `labelTexture` or `drawing`. Keep text short and
  friendly for a primary school.
- Subtle wear is welcome. Nothing dirty or broken.

## Limits
- At most 700 KB per file; aim for 150 to 500 KB.
  - Geometry dominates. Use `seg: 1` and a large `res` for small or thin parts.
  - Keep `seg: 2` or `3` only for large visible rounded edges.
- At most 8 textures per model, 512 px at most (most 128 to 256). Reuse one texture across many parts.
- Materials:
  - Untextured materials take `color: [r, g, b, 1]` (0..1, linear-ish; sRGB/255 is fine).
  - Use textures for everything that should read as a material.
- No transparency. Glass is a pale blue-grey opaque panel with a light diagonal streak drawn. An alpha texture does
  not show in rooms.
- Do NOT edit `kit.mjs`, `style.mjs`, `build.mjs` or other roles' files: other agents use them at the same time.
  Put helpers in your own prop file. If something is missing in the kit, say so in your report.
- Do not commit. Do not touch anything outside `$T/props/<your roles>.mjs`, the GLBs `build.mjs` writes, your
  `manifest/<role>.json`, and your own scratch files.
- This machine has 4 cores shared with three other agents. Run one build or render at a time.

## Report
For each role, list:
- each model's KB and size line;
- the details you put in;
- the path of a final comparison PNG (original and refined);
- anything you were unsure of.

Keep it short.
