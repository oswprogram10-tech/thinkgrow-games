# 3D models

All models here are by Kenney (www.kenney.nl), **CC0 1.0** (public domain, no attribution required; credited anyway).
They were taken from Kenney's starter kits on GitHub (the kits' code is MIT; their models are CC0):

| Folder | Source | Commit | Files |
|---|---|---|---|
| `platformer/` | github.com/KenneyNL/Starter-Kit-3D-Platformer | 3fa8a04 | character, coin, grass, brick-particle, dust, platform-grass-large-round, colormap.png |
| `fps/` | github.com/KenneyNL/Starter-Kit-FPS | 185fd23 | wall-low, wall-high, enemy-flying (the chaser, without its blasters), colormap.png |
| `basic/` | github.com/KenneyNL/Starter-Kit-Basic-Scene (Mini Arena pack) | a6927e6 | bricks, tree, column, block, colormap.png |
| `racing/` | github.com/KenneyNL/Starter-Kit-Racing | 2f2e5f2 | track-finish (its arch, without the piece of track), colormap.png |

`npm run build:models` turns them into `server-games/tg-edu-runner-3d/public/js/models.js`: the palette colour of each
vertex is baked in (no texture), each model is scaled to its size in the game, and smoothed normals are added for the
black outline. The game builds its meshes from that file (no model or image is fetched at run time).
