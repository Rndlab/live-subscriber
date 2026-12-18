# -*- coding: utf-8 -*-
"""Generate the Live Subscriber icon: Bilibili-style TV outline + subscription bell."""
import os

import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.dirname(os.path.abspath(__file__))
SIZE = 512
S = 8  # supersampling factor
BLUE = (0, 161, 214)
PINK = (251, 114, 153)
WHITE = (255, 255, 255, 255)
AMBER = (245, 165, 36, 255)


def gradient_tile():
    n = SIZE * S
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    t = ((x + y) / (2 * (n - 1)))[..., None]
    c1 = np.array(BLUE, dtype=np.float32)
    c2 = np.array(PINK, dtype=np.float32)
    rgb = (c1 + (c2 - c1) * t).round().astype(np.uint8)
    alpha = np.full((n, n, 1), 255, dtype=np.uint8)
    img = Image.fromarray(np.concatenate([rgb, alpha], axis=2), "RGBA")
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [16 * S, 16 * S, (SIZE - 16) * S, (SIZE - 16) * S], radius=96 * S, fill=255
    )
    img.putalpha(mask)
    return img


def bell(draw, cx, cy, s, fill):
    r = s * 0.30
    yd = cy - s * 0.14
    # dome
    draw.pieslice(
        [(cx - r) * S, (yd - r) * S, (cx + r) * S, (yd + r) * S], 180, 360, fill=fill
    )
    # flaring body
    draw.polygon(
        [
            ((cx - r) * S, yd * S),
            ((cx + r) * S, yd * S),
            ((cx + r * 1.30) * S, (yd + s * 0.28) * S),
            ((cx - r * 1.30) * S, (yd + s * 0.28) * S),
        ],
        fill=fill,
    )
    # rim
    rim_y = yd + s * 0.25
    draw.rounded_rectangle(
        [(cx - r * 1.46) * S, rim_y * S, (cx + r * 1.46) * S, (rim_y + s * 0.11) * S],
        radius=s * 0.055 * S,
        fill=fill,
    )
    # clapper
    cr = s * 0.095
    cyc = rim_y + s * 0.11 + cr * 0.9
    draw.ellipse(
        [(cx - cr) * S, (cyc - cr) * S, (cx + cr) * S, (cyc + cr) * S], fill=fill
    )


def line(draw, a, b, width, fill):
    w = round(width * S)
    pts = [(round(a[0] * S), round(a[1] * S)), (round(b[0] * S), round(b[1] * S))]
    draw.line(pts, fill=fill, width=w)
    for x, y in pts:
        draw.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=fill)


def main():
    img = gradient_tile()
    d = ImageDraw.Draw(img)
    # Bilibili-style TV: rounded screen outline + two outward-slanting antennae.
    d.rounded_rectangle(
        [124 * S, 213 * S, 388 * S, 395 * S],
        radius=31 * S,
        outline=WHITE,
        width=22 * S,
    )
    line(d, (186, 204), (128, 136), 22, WHITE)
    line(d, (326, 204), (384, 136), 22, WHITE)
    # Subscription bell.
    bell(d, 256, 300, 122, WHITE)
    # Live notification dot.
    rx, ry, r, ring = 430, 92, 26, 6
    d.ellipse(
        [(rx - r - ring) * S, (ry - r - ring) * S, (rx + r + ring) * S, (ry + r + ring) * S],
        fill=WHITE,
    )
    d.ellipse(
        [(rx - r) * S, (ry - r) * S, (rx + r) * S, (ry + r) * S], fill=AMBER
    )
    master = img.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    master.save(os.path.join(OUT, "icon-512.png"))
    master.resize((180, 180), Image.Resampling.LANCZOS).save(
        os.path.join(OUT, "icon-180.png")
    )
    print("generated icon-512.png and icon-180.png")


if __name__ == "__main__":
    main()
