// Each record was read independently from its own original GLB, including COLOR_0 multiplied by
// the primitive's baseColorFactor. These six originals intentionally have the same three main colours.
// Values are linear RGB, retained at the original Float32 precision; no source-file dependency at build time.
const SOURCE = {
  'interior-200-garment-rack-001-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505] },
  'interior-200-garment-rack-002-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505] },
  'interior-200-garment-rack-003-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505] },
  'interior-200-folding-market-stand-001-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505], top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778] },
  'interior-200-folding-market-stand-002-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505], top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778] },
  'interior-200-folding-market-stand-003-v1': { frame: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724], wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505], top: [0.838798999786377, 0.7835378050804138, 0.6653872728347778] },
};

export function sourceColours(short) {
  const record = SOURCE[short];
  if (!record) throw new Error(`prp097: no independently inspected source colours for ${short}`);
  return record;
}
