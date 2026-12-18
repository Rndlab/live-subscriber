# -*- coding: utf-8 -*-
"""v3 素材准备：用户提供的大肥鱼立绘（m00964）去白底 + 白色贴纸描边（不改画、不裁关键部位）。
输入：promo/.tools/art/dafeiyu-source.png（用户原图副本，1052x1870，SHA-256 9a99dc7a…）
输出：promo/src/v3/dafeiyu-art.png（RGBA，透明底 + 白描边贴纸；仅供 v3 装饰使用）
用法：python promo/scripts/prep-dafeiyu.py
"""
import hashlib
import os
import sys
from collections import deque

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
PROMO = os.path.dirname(HERE)
SRC = os.path.join(PROMO, ".tools", "art", "dafeiyu-source.png")
OUT_DIR = os.path.join(PROMO, "src", "v3")
OUT = os.path.join(OUT_DIR, "dafeiyu-art.png")
PREVIEW = os.path.join(PROMO, "verify", "v3", "dev", "art-preview.png")
EXPECT_SHA = "9a99dc7a8e474084e442869f7a4a74b722e2cf7431a80bab3f83db1eafd8eb4f"
WHITE_TOL = 236      # 背景：min(R,G,B) >= 236 且饱和差 <= 22
SAT_TOL = 22
STROKE = 7           # 白描边半径（px @ 原图尺度）
PAD = 10


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    if not os.path.exists(SRC):
        print("missing source", SRC)
        sys.exit(1)
    sha = hashlib.sha256(open(SRC, "rb").read()).hexdigest()
    print("source sha256", sha)
    im = Image.open(SRC)
    print("source", im.mode, im.size)
    if im.mode == "RGBA":
        alpha_min, alpha_max = im.getchannel("A").getextrema()
        print("existing alpha", alpha_min, alpha_max)
        if alpha_min < 250:
            rgba = im.copy()
            print("source already has transparency; using as-is")
        else:
            rgba = None
    else:
        rgba = None
    if rgba is None:
        rgb = im.convert("RGB")
        w, h = rgb.size
        px = rgb.load()
        # 1) 从四边洪泛：只把与边界连通、且接近纯白的区域判为背景（保护白衬衫/白袜内部）
        bg = [[False] * w for _ in range(h)]
        dq = deque()

        def is_bg(x, y):
            r, g, b = px[x, y]
            mn = min(r, g, b)
            mx = max(r, g, b)
            return mn >= WHITE_TOL and (mx - mn) <= SAT_TOL

        for x in range(w):
            for y in (0, h - 1):
                if is_bg(x, y) and not bg[y][x]:
                    bg[y][x] = True
                    dq.append((x, y))
        for y in range(h):
            for x in (0, w - 1):
                if is_bg(x, y) and not bg[y][x]:
                    bg[y][x] = True
                    dq.append((x, y))
        while dq:
            x, y = dq.popleft()
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx] and is_bg(nx, ny):
                    bg[ny][nx] = True
                    dq.append((nx, ny))
        # 2) 软边：紧邻背景的前景亮像素按亮度给 alpha，减轻白边毛刺
        out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        opx = out.load()
        for y in range(h):
            for x in range(w):
                if bg[y][x]:
                    continue
                r, g, b = px[x, y]
                a = 255
                # 检查是否贴着背景
                near_bg = False
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg[ny][nx]:
                        near_bg = True
                        break
                if near_bg:
                    mn = min(r, g, b)
                    mx = max(r, g, b)
                    if mn > 190 and (mx - mn) < 40:
                        a = max(0, min(255, int((255 - mn) * 255 / 65)))
                opx[x, y] = (r, g, b, a)
        rgba = out
        # 去掉极淡孤点
        alpha = rgba.getchannel("A").point(lambda v: 0 if v < 18 else v)
        rgba.putalpha(alpha)

    # 3) 白描边贴纸：alpha 膨胀后铺白，再把原图叠上去
    a = rgba.getchannel("A")
    # 膨胀：用 MaxFilter 近似圆形扩张（多次小半径）
    grown = a
    steps = max(1, STROKE // 2)
    for _ in range(steps):
        grown = grown.filter(ImageFilter.MaxFilter(5)) if STROKE >= 4 else grown.filter(ImageFilter.MaxFilter(3))
    grown = grown.filter(ImageFilter.GaussianBlur(0.6))
    white = Image.new("RGBA", rgba.size, (255, 255, 255, 0))
    white.putalpha(grown)
    # 柔光外圈：再膨胀一层低 alpha（淡暖白）
    halo_a = grown.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(6))
    halo_a = halo_a.point(lambda v: int(v * 0.38))
    halo = Image.new("RGBA", rgba.size, (255, 236, 208, 0))
    halo.putalpha(halo_a)
    comp = Image.alpha_composite(halo, white)
    comp = Image.alpha_composite(comp, rgba)

    # 4) 按 alpha 裁到内容包围盒 + 边距（仅裁透明边，不裁角色）
    bbox = comp.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    print("content bbox", bbox, "of", comp.size)
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - PAD)
    y0 = max(0, y0 - PAD)
    x1 = min(comp.size[0], x1 + PAD)
    y1 = min(comp.size[1], y1 + PAD)
    final = comp.crop((x0, y0, x1, y1))
    final.save(OUT, optimize=True)
    print("saved", OUT, final.size, os.path.getsize(OUT), "bytes; bbox", (x0, y0, x1, y1))

    # 5) 深色底预览（供目检）
    pw, ph = 760, 1000
    prev = Image.new("RGB", (pw, ph), (12, 20, 42))
    scale = min((pw - 80) / final.width, (ph - 60) / final.height)
    nw, nh = int(final.width * scale), int(final.height * scale)
    small = final.resize((nw, nh), Image.LANCZOS)
    prev.paste(small, ((pw - nw) // 2, (ph - nh) // 2), small)
    prev.save(PREVIEW, quality=92)
    print("preview", PREVIEW)


if __name__ == "__main__":
    main()
