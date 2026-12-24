"""Cut Tengo out of the grey studio backdrop at full 2400px resolution.

A clean seamless backdrop does not need a neural matte: model the backdrop as a
smooth surface, then solve alpha per pixel from how far each pixel sits between
the backdrop and the nearest solid subject colour. Hair keeps its strands, and
the blue-grey spill is removed from every semi-transparent pixel.

  python3 scripts/cutout.py <headshot.jpg> <out.png>
Needs numpy, scipy, pillow. Only re-run it if the source photo changes; the
result is committed in src/img/.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = sys.argv[1:3]
HAIR_DEPTH = 330  # px below the top of the head where hair ends
C = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
H, W, _ = C.shape
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
x, y = xx / W * 2 - 1, yy / H * 2 - 1

def basis(x, y, deg=5):
    return np.stack([x**i * y**j for i in range(deg + 1) for j in range(deg + 1 - i)], -1)

# 1. Fit the backdrop: start from bright, low-texture pixels, then refit on inliers.
lum = C.mean(-1)
bgmask = (lum > 0.80) & (C[..., 2] - C[..., 0] > 0.005)
bgmask = nd.binary_erosion(bgmask, iterations=12)
bgmask[:60] = False
for it in range(4):
    idx = np.flatnonzero(bgmask.ravel())
    idx = np.random.default_rng(1).choice(idx, min(120000, idx.size), replace=False)
    A = basis(x.ravel()[idx], y.ravel()[idx])
    B = np.zeros_like(C)
    for c in range(3):
        k, *_ = np.linalg.lstsq(A, C[..., c].ravel()[idx], rcond=None)
        for r in range(0, H, 200):
            B[r:r+200, :, c] = basis(x[r:r+200], y[r:r+200]) @ k
    D = np.sqrt(((C - B) ** 2).sum(-1))
    bgmask = nd.binary_erosion(D < 0.045, iterations=6)
# local correction: what the polynomial missed, spread from known backdrop
w = nd.gaussian_filter(bgmask.astype(np.float32), 30) + 1e-5
for c in range(3):
    B[..., c] += nd.gaussian_filter((C[..., c] - B[..., c]) * bgmask, 30) / w * np.clip(w * 20, 0, 1)
D = np.sqrt(((C - B) ** 2).sum(-1))

# 2. Trimap: the biggest solid blob is Tengo, everything a little way outside is backdrop.
# Pale skin is nearly as bright as the backdrop but much warmer, so warmth counts too.
warm = np.abs((C[..., 0] - C[..., 2]) - (B[..., 0] - B[..., 2]))
DS = nd.gaussian_filter(np.maximum(D, 2.2 * warm), 1.0)
solid = DS > 0.16
lab, n = nd.label(solid)
sizes = nd.sum(solid, lab, range(1, n + 1))
solid = lab == (1 + int(np.argmax(sizes)))
holes = nd.binary_fill_holes(solid) & ~solid
hl, hn = nd.label(holes)
for i, s in enumerate(nd.sum(holes, hl, range(1, hn + 1)), 1):
    m = hl == i
    # keep a hole open only if it is really backdrop (e.g. the gap inside an elbow)
    if not (s > 110 and np.median(DS[m]) < 0.11):
        solid |= m
fg = nd.binary_erosion(solid, iterations=7)
near = nd.binary_dilation(solid, iterations=26)
band = near & ~fg

# 3. Local subject colour, spread outwards from the solid interior.
def spread(sig):
    ring = fg & ~nd.binary_erosion(fg, iterations=int(sig * 2))
    w = nd.gaussian_filter(ring.astype(np.float32), sig)
    return np.stack([nd.gaussian_filter(C[..., c] * ring, sig) for c in range(3)], -1) / (w[..., None] + 1e-6), w
F1, w1 = spread(6); F2, w2 = spread(22)
t = np.clip(w1 / 0.02, 0, 1)[..., None]
F = F1 * t + F2 * (1 - t)

# Hair: the rim is a mix of dark strands and bright backdrop. Solve it against the
# dark strands only, and look deeper in, so no pale clumps survive at the edge.
dark = solid & (lum < 0.17)
wd = nd.gaussian_filter(dark.astype(np.float32), 9)
FD = np.stack([nd.gaussian_filter(C[..., c] * dark, 9) for c in range(3)], -1) / (wd[..., None] + 1e-6)
wide = nd.gaussian_filter(dark.astype(np.float32), 26)
FW = np.stack([nd.gaussian_filter(C[..., c] * dark, 26) for c in range(3)], -1) / (wide[..., None] + 1e-6)
k = np.clip(wd / 0.05, 0, 1)[..., None]
FD = FD * k + FW * (1 - k)
hairy = np.clip((wide - 0.16) / 0.14, 0, 1)
ys0 = np.where(solid.any(1))[0].min()
# curls on the crown are too sparse for the density test: treat the whole crown as hair
hairy = np.maximum(hairy, np.clip((ys0 + 190 - yy) / 50, 0, 1) * near)
hairy *= np.clip(((ys0 + HAIR_DEPTH) - yy) / 60, 0, 1)
deep = near & ~nd.binary_erosion(solid, iterations=26)
band = np.where(hairy > 0, deep, band)
fg = fg & ~((hairy > 0) & deep)
F = F * (1 - hairy[..., None]) + FD * hairy[..., None]

# 4. Alpha = projection of the pixel on the backdrop-to-subject line.
v = F - B
a = ((C - B) * v).sum(-1) / np.maximum((v ** 2).sum(-1), 1e-3)
noise = 0.05
a = np.clip((a - noise) / (0.94 - noise), 0, 1)
alpha = np.where(fg, 1, np.where(band, a, 0)).astype(np.float32)
# inside the silhouette (e.g. bright skin near the edge) trust the shape, not the colour
inner = nd.gaussian_filter(solid.astype(np.float32), 2.2)
trust = np.clip((inner - 0.80) / 0.18, 0, 1)
# in the hair only trust pixels that are not backdrop-coloured (cool and bright)
cool = np.clip(((C[..., 2] - C[..., 0]) + 0.015) / 0.02, 0, 1) * np.clip((lum - 0.12) / 0.10, 0, 1)
alpha = np.maximum(alpha, trust * (1 - hairy * cool))
# cloth and skin have clean edges: take the JPEG chatter out of them, leave the hair alone
soft = np.clip((nd.gaussian_filter(alpha, 1.5) - 0.5) * 1.9 + 0.5, 0, 1)
alpha = alpha * hairy + soft * (1 - hairy)
# drop specks that are not attached
lab, n = nd.label(alpha > 0.06)
keep = lab == lab[tuple(np.argwhere(fg)[len(np.argwhere(fg)) // 2])]
alpha *= nd.binary_dilation(keep, iterations=1)

# 5. Un-mix the backdrop out of the colour so no pale fringe is left.
aa = np.maximum(alpha, 0.08)[..., None]
un = np.clip((C - (1 - aa) * B) / aa, 0, 1)
mix = np.clip((alpha - 0.15) / 0.55, 0, 1)[..., None]
rgb = np.where(fg[..., None], C, un * mix + np.clip(F, 0, 1) * (1 - mix))
# last trace of halo: near the hair edge nothing may be much brighter than hair
edge = np.clip(1 - nd.distance_transform_edt(alpha > 0.5) / 22, 0, 1) * np.clip(hairy * 2, 0, 1)
cap = np.clip(F, 0, 1) + 0.10
rgb = rgb * (1 - edge[..., None]) + np.minimum(rgb, cap) * edge[..., None]
Image.fromarray((np.dstack([rgb, alpha]) * 255 + 0.5).astype(np.uint8), "RGBA").save(out)
ys, xs = np.where(alpha > 0.05)
print(out, "bbox", xs.min(), ys.min(), xs.max(), ys.max())
