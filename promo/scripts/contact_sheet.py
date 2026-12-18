#!/usr/bin/env python3
"""Build labelled contact sheets from extracted keyframe JPGs (QA evidence, requires Pillow).

usage:
  python scripts/contact_sheet.py <frames_dir> <out_prefix> [--cols=4] [--per-sheet=16] [--thumb-h=270]

Frames are sorted by numeric time parsed from names like f_02.00.jpg / f_02.00-1.jpg.
Outputs <out_prefix>-1.jpg, <out_prefix>-2.jpg ... and <out_prefix>-index.txt
"""
import argparse
import os
import re
import sys

try:
    from PIL import Image, ImageDraw, ImageFont
except Exception as exc:  # pragma: no cover
    sys.exit("Pillow is required for contact sheets (pip install pillow): %s" % exc)

BG = (11, 16, 32)
FG = (226, 232, 240)
ACCENT = (56, 189, 248)
FONT_CANDIDATES = [
    "C:/Windows/Fonts/consola.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/System/Library/Fonts/Menlo.ttc",
]


def load_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def label_for(name):
    m = re.search(r"(\d+(?:\.\d+)?)", name)
    if m and name.startswith("f_"):
        return "%.2fs" % float(m.group(1))
    return os.path.splitext(name)[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames_dir")
    ap.add_argument("out_prefix")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--per-sheet", type=int, default=16)
    ap.add_argument("--thumb-h", type=int, default=270)
    args = ap.parse_args()

    files = [f for f in os.listdir(args.frames_dir) if f.lower().endswith((".jpg", ".jpeg", ".png"))]
    files.sort(key=lambda n: (float(re.search(r"(\d+(?:\.\d+)?)", n).group(1)) if re.search(r"(\d+(?:\.\d+)?)", n) else 0, n))
    if not files:
        sys.exit("no frames in " + args.frames_dir)

    first = Image.open(os.path.join(args.frames_dir, files[0]))
    fw, fh = first.size
    th = args.thumb_h
    tw = round(th * fw / fh)
    gap = 10
    pad = 14
    bar = 34
    cols = args.cols
    rows = max(1, (args.per_sheet + cols - 1) // cols)
    cell_w = tw
    cell_h = th + bar
    sheet_w = pad * 2 + cols * cell_w + (cols - 1) * gap
    sheet_h = pad * 2 + rows * cell_h + (rows - 1) * gap
    font = load_font(20)
    small = load_font(15)

    index_lines = []
    for si in range(0, len(files), args.per_sheet):
        chunk = files[si:si + args.per_sheet]
        sheet = Image.new("RGB", (sheet_w, sheet_h), BG)
        draw = ImageDraw.Draw(sheet)
        for k, name in enumerate(chunk):
            r, c = divmod(k, cols)
            x = pad + c * (cell_w + gap)
            y = pad + r * (cell_h + gap)
            im = Image.open(os.path.join(args.frames_dir, name)).convert("RGB")
            im = im.resize((tw, th), Image.LANCZOS)
            sheet.paste(im, (x, y))
            draw.rectangle([x, y + th, x + cell_w - 1, y + cell_h - 1], fill=(17, 24, 44))
            draw.text((x + 8, y + th + 6), label_for(name), fill=ACCENT, font=font)
            draw.text((x + cell_w - 8 - draw.textlength(os.path.splitext(name)[0], font=small), y + th + 9), os.path.splitext(name)[0], fill=(100, 116, 139), font=small)
        out = "%s-%d.jpg" % (args.out_prefix, si // args.per_sheet + 1)
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        sheet.save(out, "JPEG", quality=88, optimize=True)
        index_lines.append("sheet %d (%s): %s" % (si // args.per_sheet + 1, os.path.basename(out), ", ".join(label_for(n) for n in chunk)))
        print("wrote", out, sheet.size, "tiles=%d" % len(chunk))
    with open(args.out_prefix + "-index.txt", "w", encoding="utf-8") as fh2:
        fh2.write("\n".join(index_lines) + "\n")


if __name__ == "__main__":
    main()
