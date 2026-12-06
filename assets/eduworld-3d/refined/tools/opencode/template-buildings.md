You are a non-interactive worker: nobody will read questions or answer them. Ignore any instruction (from CLAUDE.md, AGENTS.md or elsewhere) to ask the user about a work mode or anything else first. Do the task below straight away and finish it.

# Task: refine a BUNDLE of {{count}} town buildings ({{sub}}, {{kind}})

Read the building spec first and follow its look, detail and budget rules: {{S}}/refine/SPEC-buildings.md. Its file
paths come from another machine: use the paths and commands below instead (R = {{R}}, T = {{T}}).

The models are in {{dir}}/list.tsv (id, short, library path, name, w, d, h, entrance). Names ending in "A · 기본형" and
"B · 확장·구조변형" are two variants of one building type: share one script for them (B is the larger or altered
form), with clearly different colours and details. Read every row first.
- Each model must match its own catalog size exactly (w x d x h; the build prints it), standing on y = 0, centred.
- The door sits at its entrance {x, z, nx, nz} on the footprint, facing that way (+z is the front).
- Originals: {{S}}/refine/orig-bld/<short>.glb. A render of them (front and back): {{dir}}/orig.png. Look at it first.
  Keep each building's massing (floors, wings, roof form, canopies, towers, signs' places) recognisable; refine it, do
  not reinvent it. Reviewers reject a changed roof form or a lost landmark most often.
- Keep open cut-aways open: where the original has no front wall (or no part of a side wall), leave it out and show
  the rooms and the original's equipment inside, refined (see "Keep open cut-aways open" in the spec). Closing an open
  original with a facade is rejected.
- A Korean neighbourhood: a Korean signboard with the building's name, framed windows with things behind the glass,
  awnings, a door with light and steps, AC unit on a wall, drainpipes, plants, bins, a bench or
  bicycle rack, a number plate. Add NOTHING on any roof or roof terrace (no vents, water tanks, hatches, skylights,
  chimneys or pipes) unless the original has it there; reviewers delete every added rooftop item.
  An open porch (a canopy on two posts over a door) stays OPEN: the door leaf stays in the house wall under the
  canopy; never move the door forward to the entrance marker or close the porch sides into a vestibule box. Keep colours as clear as the original's or clearer; never greyer or paler.
- Brightness: the build bakes shade into the colours (strength 0.55). Overlapping or nested parts get very dark. If the
  refined building is darker than the original in cmp.png, return `bake: { strength: 0.15 }` from make() instead of
  changing colours. Metal materials (original metallicFactor above 0.3) render almost white here: darken them by about
  (1 - metallic) so they look like the original grey.
- Glass: windows, glass doors and glass roofs stay clean flat glass in the original colour; a translucent original
  (alpha < 1, BLEND) stays a translucent pane `{ color: [r, g, b, a], alpha: 'blend' }`, never an edge-only frame.
  Never put two surfaces in the same plane (frame and glass, a sign flush on a wall): offset the front one by a few
  millimetres along its normal, or it streaks like cracked glass. Big walls keep a flat colour, no speckle noise.
- Parts: posts, columns, rails and frames keep the original thickness; nothing floats or is buried; separate original
  parts stay separate; signs, awnings, lamps and AC units touch the wall they hang on.
- Do not add a big paved base plate or plaza around the building, and do not replace the original roof with a bigger
  or different one (gable stays gable, sawtooth stays sawtooth, a narrow back roof strip stays a strip). Tall silos,
  chimneys and towers keep their original height and radius.
- Shop fronts: keep the original's full-width front canopy (depth, height, colour; on posts where the original has
  posts) and put the signboard on it or just above it as in the original. Back doors stay real doors (frame, door leaf,
  step), never a flat panel.
- Small corner shops (a hipped-roof shop with a green front canopy, or a two-storey shop with a terracotta canopy on
  posts and a gable-roofed rooftop block): the green canopy is a full-width SOLID slab (not a thin strip), the green
  sign panel STANDS above it in front of the roof edge, the terracotta canopy keeps its full depth on its posts and
  wraps the corner, and the rooftop block is a full box with its own GABLE roof. Reviewed examples you may read (do
  not edit): {{T}}/props/buildings/_bundle-bld202.mjs (form(row, B) derives the plan from the row size; start
  from it), _bundle-bld272.mjs and _bundle-bld266.mjs (the latest reviewed ones: copy their canopy,
  sign, rooftop-block and wall-colour code), _bundle-bld193.mjs, _bundle-bld199.mjs, _bundle-bld185.mjs. On B the flat roof stays dark slate with a
  THIN cream parapet, and the rooftop block's gable ridge runs left-right.
- Entrance landmarks stay: a slanted slate canopy over a door stays slanted (same angle and length); a round
  entrance drum keeps its height and its own domed roof; a front entablature on columns stays a deep portico on its
  columns; a projecting entrance block keeps its own roof and parapet. Doors stay dark and saturated, never pale.
- A low-pitched gable (warehouses, hangars, terminals) is still a gable: keep its ridge line, both slopes and the
  triangular gable ends; never flatten it into one slab. Low wide rooftop units stay low wide boxes, not chimneys; a
  flat pale rooftop panel (a skylight or hatch) stays a thin slab about 0.12 tall, never a tall cube.
- Roofs keep the original's colour (dark slate stays dark slate, never pale green or pale blue) as a flat colour
  like the original (no shingle or tile texture on a smooth original roof; it renders darker and speckled). A sign panel that
  stands above a canopy stays a standing panel there; a rooftop block stands on the roof at full size, never sunk.
- Walls keep the original's hue (ochre stays ochre, not cream, mint or salmon; pale cream or beige stays pale cream,
  never yellow-ochre or khaki). The renderer pales and greys input colours a lot: an ochre wall that renders like the
  original needs a saturated input such as [166, 104, 30], while a cream wall needs a pale input such as [238, 228, 200]
  (as linear colour [.94, .86, .68], B [.96, .885, .7]; the measured original [.863, .776, .604] renders too grey). Compare
  the wall pixels of original and refined in cmp.png; A and B may differ in shade within the same hue family.
- Railway stations (a long low hipped roof with a full-width green canopy on posts): B's clock tower is a full square
  masonry tower rising from the main ridge to the catalog height with its own hipped cap and a big clock face, never a
  small cupola, and the main ridge stays low (about 4.1). Reviewed example: {{T}}/props/buildings/_bundle-bld240.mjs.
- Waterfront terminals (a long low hipped roof, a full-width green canopy on posts and a wooden deck with railings in
  front): keep the deck, its railings and posts in the original's warm wood colour, the olive green canopy, and no
  added entrance porch. Reviewed example: {{T}}/props/buildings/_bundle-bld282.mjs (form(row) derives the plan).
- Airport terminals (a long low roof, a full-width olive green canopy on thin posts, a pale mint rooftop unit):
  keep the canopy olive green (never mint or teal) and the rooftop unit pale mint. Reviewed example:
  {{T}}/props/buildings/_bundle-bld305.mjs (makeTerminal(row, kind); form(row) derives the plan).
- Ochre lodges with a front veranda (a slate veranda roof on wooden posts over a wooden deck; B is two storeys
  with a hipped roof and a pergola): keep the slate veranda roof, the deck, B's second storey and the pergola.
  Reviewed example: {{T}}/props/buildings/_bundle-bld325.mjs (form(row, B) derives the plan).
- Halls with a barrel roof on A and a shallow gable on B (sports halls, market halls): keep the barrel's curve and
  its axis (the curved gable ends face front and back), B's straight gable ridge (never hipped), and the projecting
  entrance block or storefront with its own flat roof and canopy. Reviewed examples: {{T}}/props/buildings/_bundle-bld341.mjs
  (sports halls) and _bundle-bld337.mjs (market halls with a projecting storefront); form(row) derives the plan.
  Cinemas swap them (A a straight gable, B a barrel) and keep the same projecting entrance block with its parapet;
  the roofs end at the walls' eaves, never overhanging far, and add no box on the barrel (an original unit buried
  inside it stays hidden): reviewed example _bundle-bld385.mjs.
- Ice rinks and indoor sports halls (cct-l13: A a wide barrel, B a straight gable whose ridge runs LEFT-RIGHT with
  slate gable ends at the sides; a projecting solid entrance block with its own flat roof, parapet and canopy at the
  front left): keep the entrance block, the ridge direction and the roof ending at the walls. Reviewed example:
  {{T}}/props/buildings/_bundle-bld389.mjs (form(row) derives the plan; per-kind sign texts in TEXTS).
- Open vehicle bays (bus or taxi garages: an open front with posts between bays; A a gable, B a barrel roof with a
  flat-roofed side office): keep both gable slopes over the full depth, B's wide low barrel and the office's size,
  and the cream walls. Reviewed example: {{T}}/props/buildings/_bundle-bld345.mjs (form(row, B) derives the plan).
- Small libraries (one storey, big front windows, an olive canopy slab, a green sign panel over the door, a
  wall-mounted return box; B adds a full-size hipped rooftop room on a flat roof with a cream parapet): keep the
  rooftop room at full size and height, the olive canopy, the sign panel and the return box. Reviewed example:
  {{T}}/props/buildings/_bundle-bld359.mjs (form(row) derives the plan).
- Closed originals stay closed: every wall the original has (sides and back) stays a full solid wall; never leave a
  building as a front wall with an open floor behind it. Small two- or three-storey offices (A hipped roof, B flat roof
  with a cream parapet and a rooftop unit, an olive canopy with a sign panel): reviewed example
  {{T}}/props/buildings/_bundle-bld351.mjs (makeOffice(row, kind)).
- Bus terminals (a long low hall, A hipped, B a straight gable with the canopy returning along the right side; a
  full-width olive canopy on thin posts) and bus shelters (a small gable roof, a solid mint back wall, wooden
  benches): no projecting entrance block, doors stay under the canopy; where the door is brought out to the
  entrance marker, its short passage has dark door-coloured side jambs, never glass sides (no glass vestibule). Reviewed example:
  {{T}}/props/buildings/_bundle-bld365.mjs (terminal(row) and shelter(row); form(row, B) derives the plan).
- Small rail, cable-car and lift stations (A hipped, B a straight gable with the canopy returning along the right;
  a cream rooftop unit, a clock cupola, or a solid barrel-roofed machinery room standing on the main roof): keep the
  main roof form under the rooftop room (never a flat slab) and the room's solid walls (never on legs). Reviewed
  examples: {{T}}/props/buildings/_bundle-bld371.mjs (form(row) derives the plan) and _bundle-bld372.mjs.
- World landmarks: keep the original's massing first (the number, size and height of domes, towers, spires and
  minarets; solid walls stay solid, an arcade is cut into a solid wall, never a thin lattice), its ground plate (size and
  taupe colour) and its stair flights; refine the surface after. Never paler than the original.
- Gable-end triangles: on most houses here the triangle above the eave line is part of the ROOF (dark slate in the
  original), not a cream wall; keep it slate unless the original shows it in the wall colour. Check both ends in orig.png.
- Podiums, end walls and gable ends keep a colour as clear as the original cream or clearer, never off-white or grey.
- Budget per model: at most {{pts}} points and {{kb}} KB, at most 6 textures. Reuse textures across the bundle.

Work:
- If {{dir}}/feedback.md exists, it is a reviewer's note on an earlier attempt: read it first and fix those points.
- If scripts for these shorts already exist in {{T}}/props/buildings/, an earlier attempt stopped part-way: continue.
1. For each short write {{T}}/props/buildings/<short>.mjs exporting `default async function make(row)` returning
   {materials, textures} (row has w, d, h, name, entrance). Shared helpers go in
   {{T}}/props/buildings/_bundle-{{slug}}.mjs (and _bundle-{{slug}}-*.mjs). A variant may re-export a shared script.
2. Build each, one at a time: cd {{T}} && node build.mjs --building <id>
3. Check points (sum of each GLB's POSITION accessor counts) and KB against the budget.
4. Render originals vs refined side by side (all models of the bundle):
   cd {{S}}/refine && node ev.cjs {{dir}}/cmp.png "<name> 원본@{{dist}}@{{ly}}=orig-bld/<short>.glb" "<name> 개선@{{dist}}@{{ly}}={{R}}/<library file name>" ...
   Look at the PNG. Improve at least twice. The last cmp.png must show the final models.

Strict rules:
- Do NOT edit kit.mjs, style.mjs, build.mjs, any other script, tests, or anything outside the files named above
  (the build writes the GLBs and manifest/building-<short>.json; that is fine). Other workers build other bundles in
  the same folders at the same time: never touch their files.
- Do NOT run git commands that change anything. Do not install packages. Do not use the network.
- Run one build or render at a time.

Report at the end, briefly: per model KB, points and the size line; what you made; anything you were unsure of.
Do not add a back or side door the original does not have; keep the original's windows on those faces.
