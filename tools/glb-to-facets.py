#!/usr/bin/env python3
"""Turn a textured GLB into the bay's own faceted model file.

    python3 tools/glb-to-facets.py model.glb assets/models/name.bin

The bay draws everything flat-shaded with one colour to a face, so the texture is
read once per triangle and thrown away. What is written:

    'LBM1', uint32 triangles, float32 scale
    int16  x,y,z for each corner of each triangle (multiply by scale / 32767)
    uint8  r,g,b,glow for each triangle (sRGB; glow marks lamp and window faces)

Needs numpy and Pillow. A 6,000 triangle model comes to about 130 KB.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
assert raw[:4] == b'glTF', 'not a GLB file'
off, chunks = 12, []
while off < len(raw):
    n, kind = struct.unpack('<I4s', raw[off:off + 8]); chunks.append(raw[off + 8:off + 8 + n]); off += 8 + n
doc, blob = json.loads(chunks[0]), chunks[1]
TYPES = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def view(i):
    v = doc['bufferViews'][i]; return blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']], v.get('byteStride')

def accessor(i):
    a = doc['accessors'][i]; data, stride = view(a['bufferView']); w = WIDTH[a['type']]; dt = np.dtype('<' + TYPES[a['componentType']])
    start = a.get('byteOffset', 0)
    if stride and stride != dt.itemsize * w:
        return np.stack([np.frombuffer(data, dt, w, start + k * stride) for k in range(a['count'])])
    return np.frombuffer(data, dt, a['count'] * w, start).reshape(a['count'], w)

pos, col = [], []
for mesh in doc['meshes']:
    for prim in mesh['primitives']:
        p = accessor(prim['attributes']['POSITION']).astype(np.float64)
        idx = accessor(prim['indices']).reshape(-1, 3) if 'indices' in prim else np.arange(len(p)).reshape(-1, 3)
        tri = p[idx]
        mat = doc['materials'][prim['material']]['pbrMetallicRoughness'] if 'material' in prim else {}
        base = np.array(mat.get('baseColorFactor', [1, 1, 1, 1])[:3])
        if 'baseColorTexture' in mat and 'TEXCOORD_0' in prim['attributes']:
            img = doc['images'][doc['textures'][mat['baseColorTexture']['index']]['source']]
            tex = np.asarray(Image.open(io.BytesIO(view(img['bufferView'])[0])).convert('RGB'), dtype=np.float64)
            uv = accessor(prim['attributes']['TEXCOORD_0']).astype(np.float64)[idx]         # (tris, 3, 2)
            mid = uv.mean(axis=1, keepdims=True)
            pts = np.concatenate([mid, mid + (uv - mid) * 0.55], axis=1)                    # the middle and three points round it
            x = np.clip((pts[..., 0] % 1.0) * tex.shape[1], 0, tex.shape[1] - 1).astype(int)
            y = np.clip((pts[..., 1] % 1.0) * tex.shape[0], 0, tex.shape[0] - 1).astype(int)
            c = tex[y, x].mean(axis=1) * base
        else:
            c = np.tile(base * 255, (len(tri), 1))
        pos.append(tri); col.append(c)
pos, col = np.concatenate(pos), np.concatenate(col)
area = np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1)
keep = area > 1e-9
pos, col = pos[keep], col[keep]
centre = (pos.reshape(-1, 3).min(axis=0) + pos.reshape(-1, 3).max(axis=0)) / 2
pos[..., 0] -= centre[0]; pos[..., 2] -= centre[2]; pos[..., 1] -= pos[..., 1].min()     # stand it on the ground, centred
scale = float(np.abs(pos).max())
r, g, b = col[:, 0], col[:, 1], col[:, 2]
glow = (r > 215) & (g > 130) & (b < 150) & (r - b > 90)                                    # lit amber: lamps and windows
out = np.concatenate([np.clip(col, 0, 255), (glow * 255)[:, None]], axis=1).astype(np.uint8)
with open(dst, 'wb') as f:
    f.write(b'LBM1' + struct.pack('<If', len(pos), scale))
    f.write(np.round(pos / scale * 32767).astype('<i2').tobytes())
    f.write(out.tobytes())
size = pos.reshape(-1, 3).max(axis=0) - pos.reshape(-1, 3).min(axis=0)
print(f'{len(pos)} triangles, {int(glow.sum())} glowing, size {size.round(3)}, scale {scale:.4f}, {12 + len(pos) * 22} bytes')
