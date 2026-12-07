// Measured from each of this bundle's six original GLBs. All six independently
// have the same ivory and frame vertex colours; only the indicated tabs/shelves
// differ. Store the measurements so normal builds do not need temporary files.
const TOP = [0.838798999786377, 0.7835378050804138, 0.6653872728347778, 1];
const FRAME = [0.3613067865371704, 0.46207699179649353, 0.48514994978904724, 1];
const MATERIALS = {
  'interior-200-fliptop-seminar-table-001-v1': { top: [...TOP], frame: [...FRAME], accent: [0.47353148460388184, 0.5972017645835876, 0.637596845626831, 1], wood: null },
  'interior-200-fliptop-seminar-table-003-v1': { top: [...TOP], frame: [...FRAME], accent: [0.672443151473999, 0.5028864741325378, 0.5711248517036438, 1], wood: null },
  'interior-200-fliptop-seminar-table-002-v1': { top: [...TOP], frame: [...FRAME], accent: [0.533276379108429, 0.5972017645835876, 0.3915724754333496, 1], wood: null },
  'interior-200-coffee-table-001-v1': { top: [...TOP], frame: [...FRAME], accent: null, wood: null },
  'interior-200-coffee-table-003-v1': { top: [...TOP], frame: [...FRAME], accent: null, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1] },
  'interior-200-coffee-table-002-v1': { top: [...TOP], frame: [...FRAME], accent: null, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505, 1] },
};
const shape = (x, y, z, w, h, d) => ({ min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] });

export function modelSource(row) {
  const { short, w: W, d: D, h: H } = row, colors = MATERIALS[short];
  if (!colors) throw new Error(`Unknown prp128 model ${short}`);
  const variant = Number(short.match(/-(\d{3})-v1$/)[1]), coffee = short.includes('coffee');
  const top = shape(0, H - 0.03, 0, W, 0.06, D), frame = [], tabs = [], bars = [];
  const legHeight = H - 0.06;
  let shelf = null;
  if (variant === 1) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) frame.push(shape(sx * (W / 2 - 0.07), legHeight / 2, sz * (D / 2 - 0.07), 0.045, legHeight, 0.045));
  } else if (variant === 3) {
    const x = W / 2 - 0.0954;
    for (const sx of [-1, 1]) frame.push(shape(sx * x, legHeight / 2, 0, 0.0583, legHeight, 0.5044));
    frame.push(shape(0, legHeight * 0.68, -0.22116, 2 * x + 0.0212, 0.065, 0.0388));
    if (coffee) shelf = shape(0, 0.147, 0, 0.9911, 0.035, 0.4656);
  } else {
    const x = W / 2 - 0.0768;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) frame.push(shape(sx * x, legHeight / 2, sz * 0.231, 0.0432, legHeight, 0.04725));
      frame.push(shape(sx * x, 0.13, 0, 0.0432, 0.035, 0.525));
    }
    frame.push(shape(0, legHeight * 0.68, -0.2079, 2 * x, 0.055, 0.042));
    if (coffee) shelf = shape(0, 0.147, 0, 0.8976, 0.035, 0.504);
  }
  if (!coffee) {
    const spec = variant === 1 ? { xs: [0], z: 0.27, w: 0.045, d: 0.025, bx: 0.48, bw: 0.048, bd: 0.4 }
      : variant === 3 ? { xs: [-0.1272, 0, 0.1272], z: 0.2619, w: 0.0477, d: 0.02425, bx: 0.5088, bw: 0.05088, bd: 0.388 }
        : { xs: [-0.0576, 0.0576], z: 0.2835, w: 0.0432, d: 0.02625, bx: 0.4608, bw: 0.04608, bd: 0.42 };
    for (const x of spec.xs) tabs.push(shape(x, 0.67, spec.z, spec.w, 0.06, spec.d));
    for (const sx of [-1, 1]) bars.push(shape(sx * spec.bx, 0.55, 0, spec.bw, 0.04156923, spec.bd));
  }
  return { short, coffee, variant, oval: coffee && variant === 2, top, frame, tabs, shelf, bars, colors };
}
