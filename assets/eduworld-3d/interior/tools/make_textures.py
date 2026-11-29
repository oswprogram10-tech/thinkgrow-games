# Makes the interior textures (assets/eduworld-3d/interior/*.jpg, SOURCES.md there): 512px seamless JPEGs from the
# sources' base colour maps. Grab3D's 1K packages (<tex>/final/zips/<slug>.zip, from https://grab3d.com/dl/textures/<slug>/<slug>-1k.zip)
# as they are (the herringbone and the warm planks lightly softened); ambientCG's 1K colour maps (<tex>/flat/acg/<id>.jpg) softened:
# their own colour, less saturation and contrast, a touch lighter. Usage: python3 make_textures.py <tex> <out folder>
import io, sys, zipfile, pathlib
from PIL import Image
T, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
GRAB = {'floor-oak': 'cozy-oak-planks', 'floor-herringbone': 'cozy-herringbone-parquet', 'floor-wood-warm': 'cozy-wood-planks',
        'floor-terrazzo': 'cozy-terrazzo', 'floor-concrete': 'cozy-concrete', 'wall-brick-white': 'cozy-brick-white'}
ACG = {'floor-wood-light': 'WoodFloor039', 'floor-carpet': 'Carpet016', 'floor-tile-grey': 'Tiles002', 'floor-tile-cream': 'Tiles009', 'floor-tile-check': 'Tiles013'}
def soften(im, amount=.55):
    px = im.load(); w, h = im.size; n = w * h
    mr = sum(px[x, y][0] for x in range(w) for y in range(h)) / n; mg = sum(px[x, y][1] for x in range(w) for y in range(h)) / n; mb = sum(px[x, y][2] for x in range(w) for y in range(h)) / n
    ml = .3 * mr + .59 * mg + .11 * mb
    for y in range(h):
        for x in range(w):
            p = px[x, y]; l = .3 * p[0] + .59 * p[1] + .11 * p[2]; out = []
            for v0, m in zip(p, (mr, mg, mb)):
                v = v0 * .55 + l * .45; mean = m * .55 + ml * .45; v = mean + (v - mean) * .6 + (255 - mean) * .06
                out.append(round(max(0, min(255, v0 * (1 - amount) + v * amount))))
            px[x, y] = tuple(out)
    return im
OUT.mkdir(parents=True, exist_ok=True)
for name, slug in GRAB.items():
    z = zipfile.ZipFile(T / 'final' / 'zips' / f'{slug}.zip')
    im = Image.open(io.BytesIO(z.read(f'{slug}-1k/{slug}_1k_basecolor.png'))).convert('RGB').resize((512, 512), Image.LANCZOS)
    if name in ('floor-herringbone', 'floor-wood-warm'): im = soften(im, .35)  # (their orange stood out in a large room)
    im.save(OUT / f'{name}.jpg', quality=84, optimize=True, progressive=False)
for name, aid in ACG.items():
    im = Image.open(T / 'flat' / 'acg' / f'{aid}.jpg').convert('RGB').resize((512, 512), Image.LANCZOS)
    soften(im).save(OUT / f'{name}.jpg', quality=84, optimize=True)
for p in sorted(OUT.glob('*.jpg')): print(p.name, p.stat().st_size)
