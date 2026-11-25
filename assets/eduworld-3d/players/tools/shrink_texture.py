# Rewrite a GLB with its base colour image as a smaller JPEG (and nothing else changed), packing the binary again.
import io, json, struct, sys
from PIL import Image
src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
b = open(src, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); o = 20 + l
bl = struct.unpack('<I', b[o:o + 4])[0]; binary = b[o + 8:o + 8 + bl]
views = j['bufferViews']; pieces = []
images = {im['bufferView']: im for im in j.get('images', [])}
for i, v in enumerate(views):
    data = binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if i in images:
        im = Image.open(io.BytesIO(data)).convert('RGB'); im.thumbnail((size, size), Image.LANCZOS)
        out = io.BytesIO(); im.save(out, 'JPEG', quality=88, optimize=True); data = out.getvalue(); images[i]['mimeType'] = 'image/jpeg'
    pieces.append(data)
blob = b''
for v, data in zip(views, pieces):
    blob += b'\0' * ((4 - len(blob) % 4) % 4); v['byteOffset'] = len(blob); v['byteLength'] = len(data); blob += data
blob += b'\0' * ((4 - len(blob) % 4) % 4)
j['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + blob
open(dst, 'wb').write(out); print(dst, len(out))
