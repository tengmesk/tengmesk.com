"""Prepare every image in src/img/ from the repo's originals. Only needed when a photo changes.

  python3 scripts/prepare-images.py        (numpy, scipy, pillow)
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "src" / "img"
SRC = HERE.parents[3] / "assets" / "photos"
OUT.mkdir(parents=True, exist_ok=True)

def save(im, name, widths, q=80, exact=False):
    for w in widths:
        w = min(w, im.width)
        r = im if w >= im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(OUT / f"{name}-{w}.webp", quality=q, method=6, **({"alpha_quality": 92} if r.mode == "RGBA" else {}))

def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)

# ---- the two cut-outs, lit for the forest instead of the studio ----
def portrait(n, name, crop, widths):
    with tempfile.TemporaryDirectory() as t:
        p = Path(t) / "c.png"
        subprocess.run([sys.executable, HERE / "cutout.py", SRC / "headshots" / f"headshot-{n}.jpg", p], check=True)
        a = np.asarray(Image.open(p)).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3]
    lum = rgb @ np.array([.2126, .7152, .0722], np.float32)
    # the grey shirt takes the colour of the place; skin keeps its own, a touch warmer
    skin = smooth(rgb[..., 0] - rgb[..., 2], 0.05, 0.14)
    # highlights on skin are nearly white; close the mask so the forehead stays skin
    blob = nd.binary_fill_holes(nd.binary_closing(skin[::4, ::4] > .5, iterations=9)).repeat(4, 0).repeat(4, 1)
    pad = np.zeros_like(skin, bool); h = min(pad.shape[0], blob.shape[0]); w = min(pad.shape[1], blob.shape[1])
    pad[:h, :w] = blob[:h, :w]
    skin = nd.gaussian_filter(np.maximum(skin, pad * (lum > .45)), 5)[..., None]
    shirt = np.power(lum, 1.22)[..., None] * np.array([0.90, 1.0, 0.86]) * 1.02
    shirt = shirt * 0.8 + rgb * 0.2
    face = np.power(rgb, 1.14)
    face = np.where(face > .78, .78 + (face - .78) * .78, face)  # hold the studio highlight
    face = face * np.array([1.0, 0.955, 0.88])
    g = shirt * (1 - skin) + face * skin
    # key light from upper left, falling away to the right and downwards
    H, W = al.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xs = np.where(al.max(0) > .1)[0]; u = (xx - xs.min()) / (xs.max() - xs.min())
    fall = 1 - 0.34 * smooth(u, .45, 1.0) * (1 - skin[..., 0] * .5) - 0.30 * smooth(yy / H, .42, .80)
    g = g * fall[..., None]
    # thin wrap of green backlight on the silhouette, so he stands in the scene
    rim = nd.gaussian_filter(1 - al, 9) * al
    g = g * (1 - 0.35 * rim[..., None]) + np.array([.42, .62, .44]) * 0.30 * rim[..., None]
    out = Image.fromarray((np.dstack([np.clip(g, 0, 1), al]) * 255 + .5).astype(np.uint8), "RGBA").crop(crop)
    print(name, out.size)
    save(out, name, widths, 84)

portrait(1129, "tengo", (520, 190, 1720, 2000), (1200, 800, 520))
portrait(1175, "tengo-glasses", (180, 225, 1660, 2000), (1400, 900, 560))

# ---- ridgeline: his own Dolomites photo, as green dusk ----
im = Image.open(SRC / "personal" / "dolomites.webp").convert("RGB").crop((0, 60, 1400, 1160))
im = im.resize((2400, round(im.height * 2400 / im.width)), Image.LANCZOS)
g = np.asarray(im).astype(np.float32) / 255
l = nd.gaussian_filter(g @ np.array([.3, .5, .2]), 1.4)
l = np.clip((l - .12) / .72, 0, 1)
stops = np.array([0, .35, .7, 1.])
cols = np.array([[6, 22, 14], [15, 47, 31], [46, 92, 64], [120, 158, 122]]) / 255
d = np.stack([np.interp(l, stops, cols[:, c]) for c in range(3)], -1)
save(Image.fromarray((d * 255).astype(np.uint8)), "ridge", (2400, 1400, 800), 72)

# ---- photographs ----
def photo(path, name, widths, crop=None, q=80):
    im = Image.open(SRC / path).convert("RGB")
    if crop: im = im.crop(crop)
    save(im, name, widths, q)
G = "global-tech-weekend-2025/"
photo(G + "audience-stamba-rooftop.webp", "stage-audience", (2000, 1200, 800))
photo(G + "speaking-sunglasses-mic.webp", "stage-speaking", (1200, 700), (480, 0, 1546, 1333))
photo("personal/baby-tengo.jpg", "about-toddler", (560,), (0, 0, 480, 880), 86)
photo("personal/bloukrans-bridge-bungee.webp", "about-bungee", (1200, 700))
photo("personal/zion-angels-landing.webp", "about-zion", (1200, 700))
photo("personal/lagos-portugal-cliff.webp", "about-lagos", (1200, 700))
