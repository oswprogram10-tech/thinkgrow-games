import { PALETTE as P, drawing } from '../../style.mjs';

// Sampled independently from each original GLB's frame COLOR_0, multiplied by
// its white WoodAndPanels baseColorFactor. These values are already linear.
export const CABINET_FINISHES = {
  '001': { frame: [0.47353148460388184, 0.5972017645835876, 0.637596845626831], doorWidth: 0.615, mirrorWidth: 0.550 },
  '003': { frame: [0.672443151473999, 0.5028864741325378, 0.5711248517036438], doorWidth: 0.6519, mirrorWidth: 0.583 },
  '002': { frame: [0.533276379108429, 0.5972017645835876, 0.3915724754333496], doorWidth: 0.5904, mirrorWidth: 0.528 },
};

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
// Compensate the shared almost-white paint texture, preserving the sampled hue.
export const cabinetFrameColor = finish => [
  ...finish.frame.map((v, i) => v / linear(P.white[i] / 255)), 1,
];

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

export async function cabinetMirrorTexture() {
  const top = hex(mix(P.white, P.sky, 0.28));
  const bottom = hex(mix(P.white, P.steel, 0.34));
  const white = hex(P.white);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512"><defs><linearGradient id="mirror" x2="0.15" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="256" height="512" fill="url(#mirror)"/><path d="M-60 325L245 -30L298 -30L-10 325Z" fill="${white}" opacity=".25"/><path d="M15 512L305 165L305 193L41 512Z" fill="${white}" opacity=".20"/><path d="M9 120V15H100M247 392V497H156" fill="none" stroke="${white}" stroke-opacity=".42" stroke-width="2"/></svg>`, 128, 256);
}
