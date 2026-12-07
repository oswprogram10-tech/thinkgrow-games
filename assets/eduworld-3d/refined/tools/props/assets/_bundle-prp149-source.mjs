// Measurements decoded separately from all six original GLBs. Their material factors
// are white; the actual linear colours below are stored in COLOR_0.
const common = {
  tyre: [0.12477182, 0.16513219, 0.19461784],
  chassis: [0.11697067, 0.18447499, 0.22696587],
  steel: [0.33245155, 0.40724021, 0.43965718],
  ivory: [0.85499263, 0.80695224, 0.68668532],
  glass: [0.55834037, 0.77582222, 0.82278575],
  handle: [0.90466118, 0.86315721, 0.76052451],
  tail: [0.65837485, 0.34670407, 0.31854677],
  head: [1, 0.87136710, 0.54572445],
  trim: [0.03433981, 0.07036009, 0.12477182],
  wood: [0.60382736, 0.45078579, 0.28744084],
};

// Each paint sample is from this exact model, including the tanker, not a sibling.
export const SOURCES = {
  'v96-small-flatbed-truck-001-v1': { ...common, paint: [0.45078579, 0.59720176, 0.64447969], variant: 1, tank: false },
  'v96-small-flatbed-truck-003-v1': { ...common, paint: [0.68668532, 0.50288647, 0.57758045], variant: 3, tank: false },
  'v96-small-flatbed-truck-002-v1': { ...common, paint: [0.54572445, 0.61720657, 0.39675522], variant: 2, tank: false },
  'v96-tanker-truck-001-v1': { ...common, paint: [0.45078579, 0.59720176, 0.64447969], variant: 1, tank: true },
  'v96-tanker-truck-003-v1': { ...common, paint: [0.68668532, 0.50288647, 0.57758045], variant: 3, tank: true },
  'v96-tanker-truck-002-v1': { ...common, paint: [0.54572445, 0.61720657, 0.39675522], variant: 2, tank: true },
};

export const linearToSrgb = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
export const srgbToLinear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

export function layout(row, source) {
  const L = row.d - 0.135;
  const top = source.tank ? 1.3687 + (source.variant - 1) * 0.025 : row.h;
  return {
    L, top, cabFront: -L * 0.5, cabRear: -L * 0.2,
    cabCenter: -L * 0.35, upperFront: -L * 0.5 + L * 0.006,
    upperRear: -L * 0.2 - L * 0.006,
    bedFront: -L * 0.14, bedRear: L * 0.48, bedCenter: L * 0.17,
    tankCenter: L * 0.17, tankLength: L * 0.5952,
    wheels: source.tank && source.variant > 1 ? [L * 0.34, L * 0.18, -L * 0.33] : [L * 0.32, -L * 0.32],
  };
}
