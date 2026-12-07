// Sampled independently from each original GLB's material primitives (COLOR_0).
// The originals store linear vertex colours with white material factors. These
// are their sRGB equivalents, for the kit's sRGB fabric/paint/wood textures.
// Keep entries keyed by asset short: variant numbers are not colour identities.
export const ORIGINAL_COLORS = {
  'interior-200-ironing-board-003-v1': {
    cover: [236, 229, 213], frame: [162, 181, 185],
  },
  'interior-200-ironing-board-002-v1': {
    cover: [236, 229, 213], frame: [162, 181, 185],
  },
  'interior-200-wall-folding-bench-001-v1': {
    seat: [183, 203, 209], wood: [208, 180, 143], frame: [162, 181, 185],
  },
  'interior-200-wall-folding-bench-003-v1': {
    seat: [214, 188, 199], wood: [208, 180, 143], frame: [162, 181, 185],
  },
  'interior-200-wall-folding-bench-002-v1': {
    seat: [193, 203, 168], wood: [208, 180, 143], frame: [162, 181, 185],
  },
};
