#!/usr/bin/env python3
"""창업팀 로고를 같은 크기 느낌으로 맞춰 assets/teams/<이름>.webp 로 저장.

사용: python3 tools/team_logos.py 원본그림 저장이름
  - 흰 여백·투명 여백을 잘라내고, 640x400(16:10) 흰 바탕 가운데에
    '보이는 면적'이 비슷해지도록 크기를 맞춰 놓는다(가로로 긴 로고는 폭, 세로로 긴 로고는 높이 제한).
"""
import sys, os, math
from PIL import Image, ImageChops

W, H = 640, 400
MAXW, MAXH = 520, 270      # 가장 커질 수 있는 크기
AREA = 300 * 150          # 목표 면적(정사각형이면 약 212x212)

def trim(im):
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    flat = Image.alpha_composite(bg, im).convert('RGB')
    a = im.getchannel('A')
    box_a = a.point(lambda v: 255 if v > 16 else 0).getbbox()
    diff = ImageChops.difference(flat, Image.new('RGB', im.size, (255, 255, 255)))
    diff = diff.convert('L').point(lambda v: 255 if v > 24 else 0)
    box = diff.getbbox() or box_a
    return flat.crop(box) if box else flat

def fit(im):
    w, h = im.size
    s = math.sqrt(AREA / (w * h))
    s = min(s, MAXW / w, MAXH / h)
    return im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)

def make(src, out):
    im = Image.open(src)
    if im.mode == 'P': im = im.convert('RGBA')
    im = fit(trim(im))
    c = Image.new('RGB', (W, H), (255, 255, 255))
    c.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    c.save(out, 'WEBP', quality=88, method=6)

if __name__ == '__main__':
    src, name = sys.argv[1], sys.argv[2]
    root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'teams')
    os.makedirs(root, exist_ok=True)
    out = os.path.join(root, name + '.webp')
    make(src, out)
    print(out)
