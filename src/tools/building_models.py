"""High-resolution procedural watercolor 3D building models for Komorebi Guild.

All models share the exact ground pivot (0, 0, 0) -> (69, 116) and orthographic
projection of town_architecture.Model so every building rotates cleanly across
all 16 turntable views and harmonizes with the hand-painted watercolor town.
"""
from functools import lru_cache
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

from town_architecture import Model, TRI, UV, barrel, garden, pigment


def _rgb(hex_color):
    return tuple(bytes.fromhex(hex_color.lstrip('#')))


def _rgba(hex_color, alpha=255):
    r, g, b = _rgb(hex_color)
    return (r, g, b, alpha)


def _scale_color(rgb, factor):
    return tuple(int(np.clip(c * factor, 0, 255)) for c in rgb)


def apply_watercolor(im, seed, strength=0.055):
    """Add warm paper grain and multi-scale watercolor wash granulation."""
    arr = np.array(im.convert('RGBA'), dtype=float)
    h, w = arr.shape[:2]
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, (h, w))
    wash = (noise * 0.18 + gaussian_filter(noise, 1.8) * 0.36
            + gaussian_filter(noise, 5.5) * 0.46)
    factor = 1.0 + wash * strength
    arr[:, :, :3] = np.clip(arr[:, :, :3] * factor[:, :, None], 0, 255)
    # Subtle warm paper lift on bright tones
    arr[:, :, 0] = np.clip(arr[:, :, 0] * 1.01, 0, 255)
    arr[:, :, 2] = np.clip(arr[:, :, 2] * 0.99, 0, 255)
    return Image.fromarray(arr.astype(np.uint8))


@lru_cache(None)
def surface(kind, color):
    """Extended procedural watercolor building materials."""
    if kind in ('roof', 'stone', 'wood', 'plain'):
        return pigment(kind, color)
    base = np.array(_rgb(color), dtype=float)
    rng = np.random.default_rng(int(color, 16) ^ sum(ord(c) * (i + 1) for i, c in enumerate(kind)))
    size = (168, 96)
    im = Image.new('RGBA', size, (*base.astype(int), 255))
    pen = ImageDraw.Draw(im)

    def wash(v, a=255):
        return (*np.clip(base * v, 0, 255).astype(int), a)

    if kind == 'brick':
        bw, bh = 18, 9
        for row, y in enumerate(range(-2, size[1], bh)):
            for x in range(-bw + (row % 2) * (bw // 2), size[0], bw):
                v = rng.uniform(0.84, 1.15)
                pen.rectangle((x, y, x + bw - 2, y + bh - 2), fill=wash(v))
                pen.line([(x, y + bh - 1), (x + bw, y + bh - 1)], fill=(216, 202, 174, 255), width=1)
                pen.line([(x + bw - 1, y), (x + bw - 1, y + bh)], fill=(208, 193, 165, 255), width=1)
    elif kind == 'marble':
        bw, bh = 34, 18
        for row, y in enumerate(range(0, size[1], bh)):
            for x in range(-bw + (row % 2) * (bw // 2), size[0], bw):
                v = rng.uniform(0.93, 1.06)
                pen.rectangle((x, y, x + bw, y + bh), fill=wash(v))
                pen.line([(x, y + bh - 1), (x + bw, y + bh - 1)], fill=wash(0.82), width=1)
                pen.line([(x, y), (x, y + bh)], fill=wash(0.85), width=1)
                pen.line([(x + 2, y + 1), (x + bw - 3, y + 1)], fill=wash(1.06), width=1)
    elif kind == 'copper':
        # Ribbed standing-seam copper dome sheet with verdigris patina
        for x in range(0, size[0], 14):
            v = rng.uniform(0.92, 1.08)
            pen.rectangle((x, 0, x + 13, size[1]), fill=wash(v))
            pen.line([(x, 0), (x, size[1])], fill=wash(0.66), width=2)
            pen.line([(x + 2, 0), (x + 2, size[1])], fill=wash(1.18), width=2)
        for y in range(16, size[1], 18):
            pen.line([(0, y), (size[0], y)], fill=wash(0.76), width=2)
            pen.line([(0, y + 2), (size[0], y + 2)], fill=wash(1.12), width=1)
    elif kind == 'water':
        for i in range(18):
            cx, cy = rng.uniform(10, size[0] - 10), rng.uniform(8, size[1] - 8)
            rx, ry = rng.uniform(14, 34), rng.uniform(6, 14)
            pen.ellipse((cx - rx, cy - ry, cx + rx, cy + ry),
                        outline=(220, 248, 244, 150), width=2)
    elif kind == 'plaster':
        for _ in range(28):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            r = rng.uniform(10, 26)
            v = rng.uniform(0.94, 1.05)
            pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill=wash(v, 90))
    elif kind == 'glass':
        # Conservatory glass grid with dark sage-wood mullions and hints of interior greenery
        im = Image.new('RGBA', size, (*base.astype(int), 235))
        pen = ImageDraw.Draw(im)
        for x in range(0, size[0], 24):
            pen.rectangle((x + 2, 2, x + 21, size[1] - 3), fill=wash(1.03, 235))
            # Soft interior botanical silhouettes behind the glass
            pen.ellipse((x + 3, size[1] - 34, x + 20, size[1] - 6), fill=(116, 152, 92, 190))
            pen.ellipse((x + 6, size[1] - 30, x + 15, size[1] - 20), fill=(228, 156, 174, 180))
            # Diagonal specular glass glints
            pen.line([(x + 4, 10), (x + 18, 28)], fill=(252, 255, 252, 200), width=3)
            pen.line([(x + 4, 42), (x + 17, 58)], fill=(252, 255, 252, 170), width=2)
            pen.line([(x, 0), (x, size[1])], fill=(114, 126, 98, 255), width=3)
        for y in range(0, size[1], 32):
            pen.line([(0, y), (size[0], y)], fill=(114, 126, 98, 255), width=3)
    elif kind == 'soil':
        for _ in range(120):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            r = rng.uniform(2, 8)
            v = rng.uniform(0.82, 1.16)
            pen.ellipse((cx - r, cy - r * 0.7, cx + r, cy + r * 0.7), fill=wash(v))
    return apply_watercolor(im, int(color, 16) + len(kind) * 37, 0.05)


def _draw_window(pen, x, y, w, h, style='mullion', shutter=None, flowers=False, frame='#6b492d'):
    """Draw a crisp warm-lit window with frame, mullions, sill, optional shutters/flowers."""
    frame = _rgb(frame) if isinstance(frame, str) else frame
    if style == 'slit':
        cx = x + w // 2
        sw = max(6, min(10, w // 3))
        pen.rectangle((cx - sw // 2 - 3, y - 2, cx + sw // 2 + 3, y + h + 2), fill='#9b8b72')
        pen.rectangle((cx - sw // 2, y, cx + sw // 2, y + h), fill='#473d34')
        pen.line([(cx, y + 2), (cx, y + h - 2)], fill='#2f2822', width=2)
        return
    if shutter:
        sw = max(5, w // 3)
        s_rgb = _rgb(shutter)
        s_dark = _scale_color(s_rgb, 0.72)
        for sx in (x - sw - 2, x + w + 2):
            pen.rectangle((sx, y, sx + sw, y + h), fill=s_rgb, outline=s_dark, width=1)
            for ly in range(y + 4, y + h - 2, 5):
                pen.line([(sx + 1, ly), (sx + sw - 1, ly)], fill=s_dark, width=1)
    # Outer frame
    if style in ('arched', 'lancet', 'stained'):
        r = w // 2
        pen.pieslice((x - 3, y - 3, x + w + 3, y + w + 3), 180, 360, fill=frame)
        pen.rectangle((x - 3, y + r, x + w + 3, y + h + 3), fill=frame)
        if style == 'stained':
            colors = ['#6ec8cf', '#d790a8', '#f2cf78', '#9882c8']
            pen.pieslice((x, y, x + w, y + w), 180, 360, fill='#f4d482')
            pen.rectangle((x, y + r, x + w, y + h), fill='#80c2c9')
            mid_y = y + (h + r) // 2
            pen.rectangle((x + 1, y + r, x + w // 2, mid_y), fill=colors[0])
            pen.rectangle((x + w // 2, y + r, x + w - 1, mid_y), fill=colors[1])
            pen.rectangle((x + 1, mid_y, x + w // 2, y + h), fill=colors[2])
            pen.rectangle((x + w // 2, mid_y, x + w - 1, y + h), fill=colors[3])
        else:
            pen.pieslice((x, y, x + w, y + w), 180, 360, fill='#fff0b4')
            pen.rectangle((x, y + r, x + w, y + h), fill='#f6cb72')
            pen.rectangle((x + 2, y + r, x + w - 2, y + h - 3), fill='#ffe69d')
        pen.line([(x + w // 2, y), (x + w // 2, y + h)], fill=frame, width=2)
        pen.line([(x, y + r), (x + w, y + r)], fill=frame, width=2)
        if h > w + 8:
            pen.line([(x, y + r + (h - r) // 2), (x + w, y + r + (h - r) // 2)], fill=frame, width=2)
    elif style == 'shoji':
        pen.rectangle((x - 3, y - 3, x + w + 3, y + h + 3), fill=frame)
        pen.rectangle((x, y, x + w, y + h), fill='#ffedc0')
        pen.rectangle((x + 2, y + 2, x + w - 2, y + h - 2), fill='#fae09d')
        for gx in range(x + w // 3, x + w - 2, max(6, w // 3)):
            pen.line([(gx, y), (gx, y + h)], fill=frame, width=2)
        for gy in range(y + h // 3, y + h - 2, max(6, h // 3)):
            pen.line([(x, gy), (x + w, gy)], fill=frame, width=2)
    elif style == 'display':
        # Large arched shop display bay with colorful interior hints
        pen.rectangle((x - 4, y - 4, x + w + 4, y + h + 4), fill=frame)
        pen.rectangle((x, y, x + w, y + h), fill='#ffe9b0')
        pen.rectangle((x + 2, y + h // 2, x + w - 2, y + h - 1), fill='#f0c97e')
        # Silhouette of displayed wares/dresses inside
        for i, col in enumerate(('#d77e8f', '#72a8a1', '#e0a958')):
            cx = x + 6 + i * ((w - 12) // 2)
            pen.polygon([(cx, y + 8), (cx - 6, y + h - 3), (cx + 6, y + h - 3)], fill=col)
            pen.ellipse((cx - 3, y + 4, cx + 3, y + 10), fill='#f4e6d0')
        pen.line([(x + w // 2, y), (x + w // 2, y + h)], fill=frame, width=2)
        pen.line([(x, y + h // 3), (x + w, y + h // 3)], fill=frame, width=2)
    else:
        # Classic warm glowing mullioned window
        pen.rectangle((x - 3, y - 3, x + w + 3, y + h + 3), fill=frame)
        pen.rectangle((x, y, x + w, y + h), fill='#f2c16b')
        pen.rectangle((x + 2, y + 2, x + w - 2, y + h - 3), fill='#ffe9a3')
        pen.line([(x + w // 2, y), (x + w // 2, y + h)], fill=frame, width=2)
        pen.line([(x, y + h // 2), (x + w, y + h // 2)], fill=frame, width=2)
    # Stone/wood sill
    pen.rectangle((x - 5, y + h + 1, x + w + 5, y + h + 5), fill='#c8b694', outline='#7d6b52', width=1)
    if flowers:
        pen.rectangle((x - 3, y + h + 1, x + w + 3, y + h + 7), fill='#8c623d', outline='#593d25', width=1)
        cols = ('#e592a2', '#f3d16e', '#d6828e', '#c997d6', '#f7e9c4')
        for i, fx in enumerate(range(x - 2, x + w + 2, 4)):
            pen.ellipse((fx - 2, y + h - 4, fx + 3, y + h + 2), fill='#678747')
            if i % 2 == 0:
                pen.ellipse((fx - 1, y + h - 5, fx + 3, y + h - 1), fill=cols[i % len(cols)])


def _draw_door(pen, cx, bottom, w, h, style='arched', trim='#765336'):
    """Draw a crisp arched, double, noren, portcullis, or marquee door."""
    x0, y0 = cx - w // 2, bottom - h
    if style == 'portcullis':
        r = w // 2
        pen.pieslice((x0 - 6, y0 - 6, x0 + w + 6, y0 + w + 6), 180, 360, fill='#b8a789', outline='#6f624d', width=2)
        pen.rectangle((x0 - 6, y0 + r, x0 + w + 6, bottom), fill='#b8a789', outline='#6f624d', width=2)
        pen.pieslice((x0, y0, x0 + w, y0 + w), 180, 360, fill='#3d352f')
        pen.rectangle((x0, y0 + r, x0 + w, bottom), fill='#3d352f')
        for gx in range(x0 + 5, x0 + w - 3, 6):
            pen.line([(gx, y0 + 2), (gx, bottom)], fill='#7d7a74', width=2)
        for gy in range(y0 + r, bottom - 3, 7):
            pen.line([(x0 + 1, gy), (x0 + w - 1, gy)], fill='#7d7a74', width=2)
        return
    if style == 'noren':
        pen.rectangle((x0 - 4, y0 - 4, x0 + w + 4, bottom), fill='#63442b')
        pen.rectangle((x0, y0, x0 + w, bottom), fill='#f0cf88')
        # Wooden sliding lattice door
        for gx in range(x0 + 4, x0 + w, 6):
            pen.line([(gx, y0), (gx, bottom)], fill='#7b5535', width=1)
        # Deep indigo noren curtains split in 3
        panel_w = (w - 4) // 3
        nh = int(h * 0.56)
        for i in range(3):
            px = x0 + 2 + i * (panel_w + 1)
            pen.rectangle((px, y0 + 1, px + panel_w - 1, y0 + nh), fill='#435478', outline='#2e3b56', width=1)
            pen.ellipse((px + panel_w // 2 - 3, y0 + nh // 2 - 3, px + panel_w // 2 + 3, y0 + nh // 2 + 3),
                        outline='#f0dfb4', width=1)
        return
    if style == 'marquee':
        r = w // 2
        pen.pieslice((x0 - 6, y0 - 6, x0 + w + 6, y0 + w + 6), 180, 360, fill='#d9b366', outline='#7a5b2b', width=2)
        pen.rectangle((x0 - 6, y0 + r, x0 + w + 6, bottom), fill='#d9b366', outline='#7a5b2b', width=2)
        pen.pieslice((x0, y0, x0 + w, y0 + w), 180, 360, fill='#8f3842')
        pen.rectangle((x0, y0 + r, x0 + w, bottom), fill='#7c2f3a')
        pen.rectangle((x0 + 5, y0 + r + 3, x0 + w - 5, bottom), fill='#ffe49e')
        pen.line([(cx, y0 + r), (cx, bottom)], fill='#5c252c', width=2)
        return
    # Arched or double oak door
    r = w // 2
    pen.pieslice((x0 - 5, y0 - 5, x0 + w + 5, y0 + w + 5), 180, 360, fill='#ccb996', outline='#7b6c52', width=2)
    pen.rectangle((x0 - 5, y0 + r, x0 + w + 5, bottom), fill='#ccb996', outline='#7b6c52', width=2)
    pen.pieslice((x0, y0, x0 + w, y0 + w), 180, 360, fill='#8b603b')
    pen.rectangle((x0, y0 + r, x0 + w, bottom), fill='#8b603b')
    for px in range(x0 + 4, x0 + w - 2, 5):
        pen.line([(px, y0 + 2), (px, bottom)], fill='#664428', width=1)
    if style == 'double':
        pen.line([(cx, y0), (cx, bottom)], fill='#4c311c', width=2)
        pen.ellipse((cx - 5, bottom - h // 2, cx - 2, bottom - h // 2 + 3), fill='#e8c068')
        pen.ellipse((cx + 2, bottom - h // 2, cx + 5, bottom - h // 2 + 3), fill='#e8c068')
    else:
        pen.ellipse((x0 + w - 7, bottom - h // 2, x0 + w - 3, bottom - h // 2 + 4), fill='#e8c068')
    # Iron strap hinges
    for hy in (y0 + r + 5, bottom - 9):
        pen.line([(x0 + 1, hy), (x0 + 8, hy)], fill='#4c4640', width=2)
        if style == 'double':
            pen.line([(x0 + w - 8, hy), (x0 + w - 1, hy)], fill='#4c4640', width=2)


@lru_cache(None)
def facade(wall='timber', color='ebd8b2', beam='6f4d31', stories=2, door='arched',
           win_style='mullion', win_count=2, shutter=None, flowers=False,
           ivy=False, crest=None, arcade=False, seed=11):
    """Paint a crisp 192x128 watercolor architectural facade."""
    w, h = 192, 128
    if wall == 'stone':
        im = surface('stone', color).resize((w, h))
    elif wall == 'marble':
        im = surface('marble', color).resize((w, h))
    elif wall == 'brick':
        im = surface('brick', color).resize((w, h))
    else:
        im = surface('plaster', color).resize((w, h))
    pen = ImageDraw.Draw(im)
    beam_rgb = _rgb(beam)
    beam_hi = _scale_color(beam_rgb, 1.28)
    beam_dk = _scale_color(beam_rgb, 0.72)

    # Stone foundation plinth at bottom
    plinth_h = 20 if stories == 2 else 24
    stone_strip = surface('stone', 'c4b292').resize((w, plinth_h))
    im.paste(stone_strip, (0, h - plinth_h))
    pen.line([(0, h - plinth_h), (w, h - plinth_h)], fill='#7f6e55', width=2)

    if wall == 'timber':
        # Vertical posts & horizontal beams
        ys = [0, h // 2 - 4, h - plinth_h - 3] if stories == 2 else [0, h - plinth_h - 3]
        for y in ys:
            pen.rectangle((0, y, w, y + 6), fill=beam_rgb)
            pen.line([(0, y), (w, y)], fill=beam_hi, width=1)
            pen.line([(0, y + 6), (w, y + 6)], fill=beam_dk, width=1)
        for x in (0, 60, 126, w - 7):
            pen.rectangle((x, 0, x + 6, h - plinth_h), fill=beam_rgb)
            pen.line([(x + 1, 0), (x + 1, h - plinth_h)], fill=beam_hi, width=1)
        # Corner diagonal timber braces on upper story
        top_y = 6
        mid_y = (h // 2 - 4) if stories == 2 else (h - plinth_h - 3)
        pen.line([(6, top_y + 22), (26, top_y + 2)], fill=beam_rgb, width=5)
        pen.line([(w - 6, top_y + 22), (w - 26, top_y + 2)], fill=beam_rgb, width=5)
        if stories == 2:
            pen.line([(6, mid_y - 16), (22, mid_y)], fill=beam_rgb, width=4)
            pen.line([(w - 6, mid_y - 16), (w - 22, mid_y)], fill=beam_rgb, width=4)
    elif wall == 'cedar':
        # Lower warm cedar wainscoting + upper cream plaster with dark beams
        mid = h // 2 + 4
        wood_strip = surface('wood', '8e6644').resize((w, h - mid))
        im.paste(wood_strip, (0, mid))
        pen.rectangle((0, mid - 3, w, mid + 3), fill=beam_rgb)
        for x in (0, 46, 94, 142, w - 6):
            pen.rectangle((x, 0, x + 5, h), fill=beam_rgb)
        pen.rectangle((0, 0, w, 5), fill=beam_rgb)
    elif wall in ('stone', 'marble'):
        # Corner quoins & stringcourse molding
        for y in range(0, h, 14):
            qw = 12 if (y // 14) % 2 == 0 else 8
            pen.rectangle((0, y, qw, y + 12), fill=_scale_color(_rgb(color), 1.07), outline='#8e7d64', width=1)
            pen.rectangle((w - qw, y, w, y + 12), fill=_scale_color(_rgb(color), 1.07), outline='#8e7d64', width=1)
        if stories == 2:
            pen.rectangle((0, h // 2 - 4, w, h // 2 + 1), fill=_scale_color(_rgb(color), 1.1), outline='#84755d', width=1)
        pen.rectangle((0, 0, w, 5), fill=_scale_color(_rgb(color), 0.85))
    elif wall == 'brick':
        for y in range(0, h, 14):
            pen.rectangle((0, y, 8, y + 12), fill='#cbb99a', outline='#82735c', width=1)
            pen.rectangle((w - 8, y, w, y + 12), fill='#cbb99a', outline='#82735c', width=1)
        if stories == 2:
            pen.rectangle((0, h // 2 - 3, w, h // 2 + 2), fill='#cbb99a', outline='#82735c', width=1)

    if arcade:
        # Three grand ground-floor stone arches
        for cx in (38, 96, 154):
            aw, ah = 36, 48
            x0, y0 = cx - aw // 2, h - ah - 2
            pen.pieslice((x0 - 4, y0 - 4, x0 + aw + 4, y0 + aw + 4), 180, 360, fill='#d7c6a5', outline='#7d6d55', width=2)
            pen.rectangle((x0 - 4, y0 + aw // 2, x0 + aw + 4, h), fill='#d7c6a5', outline='#7d6d55', width=2)
            pen.pieslice((x0, y0, x0 + aw, y0 + aw), 180, 360, fill='#5d4b3c')
            pen.rectangle((x0, y0 + aw // 2, x0 + aw, h), fill='#5d4b3c')
            pen.rectangle((x0 + 5, y0 + aw // 2 + 2, x0 + aw - 5, h - 4), fill='#f2cf7e')

    # Windows on upper floor (or single floor)
    if stories == 2:
        if win_count == 3:
            xs = [24, 82, 140]
            ww, wh = 26, 30
        elif win_count == 2:
            xs = [32, 132]
            ww, wh = 28, 30
        else:
            xs = [78]
            ww, wh = 36, 32
        for wx in xs:
            _draw_window(pen, wx, 14, ww, wh, win_style, shutter, flowers, frame=beam)
        # Ground floor windows flanking door
        if not arcade:
            if door:
                _draw_window(pen, 20, 70, 28, 28, 'display' if win_style == 'display' else win_style,
                             shutter, flowers, frame=beam)
                _draw_window(pen, 144, 70, 28, 28, 'display' if win_style == 'display' else win_style,
                             shutter, flowers, frame=beam)
                _draw_door(pen, w // 2, h - 2, 36, 52, door, beam)
            else:
                for wx in (26, 82, 138):
                    _draw_window(pen, wx, 70, 28, 30, win_style, shutter, flowers, frame=beam)
    else:
        if not arcade:
            if door:
                _draw_door(pen, w // 2, h - 2, 36, 62, door, beam)
                _draw_window(pen, 20, 34, 32, 38, win_style, shutter, flowers, frame=beam)
                _draw_window(pen, 140, 34, 32, 38, win_style, shutter, flowers, frame=beam)
            else:
                xs = [26, 82, 138] if win_count >= 3 else [36, 122]
                ww = 28 if win_count >= 3 else 34
                for wx in xs:
                    _draw_window(pen, wx, 30, ww, 44, win_style, shutter, flowers, frame=beam)

    if crest == 'rose':
        cx, cy, r = w // 2, 32, 22
        pen.ellipse((cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3), fill='#cbb895', outline='#74654d', width=2)
        pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#4f4058')
        petal_cols = ('#f5d276', '#d87b92', '#6fc4cc', '#9c80c6', '#e8a264', '#7ab584')
        for i in range(12):
            a0, a1 = i * 30, i * 30 + 26
            pen.pieslice((cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), a0, a1, fill=petal_cols[i % 6])
        for i in range(12):
            ang = math.radians(i * 30)
            pen.line([(cx, cy), (cx + r * math.cos(ang), cy + r * math.sin(ang))], fill='#6a5a44', width=2)
        pen.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill='#fff0b4', outline='#6a5a44', width=2)
    elif crest == 'clock':
        cx, cy, r = w // 2, 28, 15
        pen.ellipse((cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2), fill='#d9ad54', outline='#6b4d27', width=2)
        pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#faf1d7')
        pen.line([(cx, cy), (cx, cy - 10)], fill='#493828', width=2)
        pen.line([(cx, cy), (cx + 8, cy + 2)], fill='#493828', width=2)
    elif crest == 'lyre':
        cx, cy, r = w // 2, 28, 16
        pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#8e3a46', outline='#e0b860', width=3)
        pen.arc((cx - 8, cy - 8, cx + 8, cy + 10), 0, 180, fill='#f7da84', width=3)
        for dx in (-4, 0, 4):
            pen.line([(cx + dx, cy - 8), (cx + dx, cy + 6)], fill='#f7da84', width=2)
    elif crest == 'book':
        cx, cy = w // 2, 28
        pen.rectangle((cx - 18, cy - 13, cx + 18, cy + 13), fill='#4a6e7c', outline='#e2ba64', width=2)
        pen.rectangle((cx - 13, cy - 8, cx - 1, cy + 8), fill='#faf0d4')
        pen.rectangle((cx + 1, cy - 8, cx + 13, cy + 8), fill='#faf0d4')
        pen.line([(cx, cy - 9), (cx, cy + 9)], fill='#7c5b37', width=2)

    if ivy:
        rng = np.random.default_rng(seed + 77)
        for corner_x in (10, w - 10):
            for _ in range(38):
                lx = corner_x + rng.uniform(-12, 12)
                ly = h - rng.uniform(4, 62)
                col = rng.choice(['#5f7a42', '#738e4d', '#8da459', '#4f6937'])
                pen.ellipse((lx - 4, ly - 3, lx + 4, ly + 3), fill=col)

    # Subtle top eaves shadow for crisp depth separation
    for dy, alpha in ((0, 72), (2, 52), (4, 34), (6, 18)):
        pen.line([(0, dy), (w, dy)], fill=(70, 52, 36, alpha), width=2)

    return apply_watercolor(im, seed * 131 + stories, 0.045)


@lru_cache(None)
def gable(color='e7d1a4', beam='6f4d31', window='round', crest=None):
    """Crisp triangular timbered or stone gable end."""
    im = surface('plaster', color).resize((160, 96))
    pen = ImageDraw.Draw(im)
    b = _rgb(beam)
    b_hi = _scale_color(b, 1.25)
    for p1, p2 in [((2, 94), (80, 2)), ((80, 2), (158, 94)),
                   ((80, 4), (80, 95)), ((6, 86), (154, 86)),
                   ((42, 48), (42, 94)), ((118, 48), (118, 94))]:
        pen.line((p1, p2), fill=b, width=6)
        pen.line((p1, (p2[0] + 1, p2[1])), fill=b_hi, width=2)
    if crest == 'clock':
        pen.ellipse((62, 42, 98, 78), fill='#d9ad54', outline='#6b4d27', width=3)
        pen.ellipse((66, 46, 94, 74), fill='#fcf4dc')
        pen.line([(80, 60), (80, 49)], fill='#463425', width=2)
        pen.line([(80, 60), (89, 62)], fill='#463425', width=2)
    elif crest == 'scales':
        pen.ellipse((62, 42, 98, 78), fill='#477e75', outline='#e0b860', width=3)
        pen.line([(80, 49), (80, 71)], fill='#f7dc88', width=2)
        pen.line([(69, 55), (91, 55)], fill='#f7dc88', width=2)
        pen.arc((66, 56, 76, 67), 0, 180, fill='#f7dc88', width=2)
        pen.arc((84, 56, 94, 67), 0, 180, fill='#f7dc88', width=2)
    elif crest == 'compass':
        pen.ellipse((62, 42, 98, 78), fill='#3e6a73', outline='#e0b860', width=3)
        pen.polygon([(80, 47), (85, 60), (80, 73), (75, 60)], fill='#f7dc88')
        pen.polygon([(67, 60), (80, 55), (93, 60), (80, 65)], fill='#f3eed8')
    elif window == 'round':
        pen.ellipse((66, 47, 94, 75), fill=b, outline=b_hi, width=3)
        pen.ellipse((71, 52, 89, 70), fill='#ffe49c')
        pen.line((80, 51, 80, 71), fill=b, width=3)
        pen.line((70, 61, 90, 61), fill=b, width=2)
    elif window == 'arched':
        _draw_window(pen, 68, 46, 24, 34, 'arched', frame=beam)
    return apply_watercolor(im, 411 + hash((color, window, crest)) % 997, 0.04)


@lru_cache(None)
def awning_tex(col_a, col_b, stripes=7):
    """Striped fabric canopy with scalloped bottom edge."""
    w, h = 140, 76
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    pen = ImageDraw.Draw(im)
    sw = w / stripes
    for i in range(stripes):
        col = _rgb(col_a if i % 2 == 0 else col_b)
        dark = _scale_color(col, 0.80)
        x0, x1 = round(i * sw), round((i + 1) * sw)
        pen.rectangle((x0, 0, x1, h - 12), fill=(*col, 255))
        pen.pieslice((x0, h - 22, x1, h - 2), 0, 180, fill=(*dark, 255))
        pen.line([(x0, 0), (x0, h - 12)], fill=(*dark, 255), width=2)
    pen.line([(0, h - 13), (w, h - 13)], fill=(90, 72, 54, 150), width=2)
    return apply_watercolor(im, int(col_a, 16) ^ stripes, 0.045)


@lru_cache(None)
def sign_tex(motif, bg='526288', fg='f7df92', border='8c623d'):
    """Hanging signboard texture with an unmistakable symbol."""
    im = Image.new('RGBA', (64, 64), _rgba(border))
    pen = ImageDraw.Draw(im)
    pen.rectangle((4, 4, 60, 60), fill=_rgba(bg), outline=_rgba(fg), width=2)
    c = _rgba(fg)
    if motif == 'cup':
        pen.rectangle((18, 28, 42, 48), fill=c)
        pen.arc((36, 30, 50, 44), 270, 90, fill=c, width=3)
        pen.line([(15, 50), (47, 50)], fill=c, width=3)
        for dx in (24, 30, 36):
            pen.arc((dx - 3, 14, dx + 3, 26), 90, 270, fill='#fff4d6', width=2)
    elif motif == 'flower':
        for i in range(6):
            ang = i * math.tau / 6
            px, py = 32 + 10 * math.cos(ang), 32 + 10 * math.sin(ang)
            pen.ellipse((px - 7, py - 7, px + 7, py + 7), fill='#f2a2b4')
        pen.ellipse((25, 25, 39, 39), fill=c)
    elif motif == 'dress':
        pen.polygon([(26, 16), (38, 16), (35, 28), (29, 28)], fill=c)
        pen.polygon([(29, 28), (35, 28), (47, 50), (17, 50)], fill='#f4b4c0', outline=c)
    elif motif == 'mug':
        pen.rectangle((18, 22, 40, 48), fill=c)
        pen.arc((36, 26, 50, 42), 270, 90, fill=c, width=3)
        pen.ellipse((16, 15, 42, 26), fill='#fff6dd')
    elif motif == 'onsen':
        pen.arc((14, 36, 50, 52), 0, 180, fill=c, width=3)
        for dx in (22, 32, 42):
            pen.line([(dx, 35), (dx - 3, 26), (dx + 3, 18)], fill=c, width=3)
    elif motif == 'gift':
        pen.rectangle((16, 24, 48, 50), fill='#e59088', outline=c, width=2)
        pen.line([(32, 24), (32, 50)], fill=c, width=4)
        pen.line([(16, 37), (48, 37)], fill=c, width=4)
        pen.ellipse((21, 14, 32, 24), outline=c, width=3)
        pen.ellipse((32, 14, 43, 24), outline=c, width=3)
    elif motif == 'lodge':
        pen.polygon([(32, 14), (16, 32), (48, 32)], fill=c)
        pen.rectangle((21, 32, 43, 49), fill='#f4e6c2')
    elif motif == 'banner':
        pen.polygon([(14, 14), (50, 14), (50, 42), (32, 54), (14, 42)], fill=c)
    return apply_watercolor(im, sum(ord(x) for x in motif), 0.04)


@lru_cache(None)
def banner_tex(color='a14346', motif='chevron', trim='e5c068'):
    """Heraldic cloth pennant/banner with watercolor weave."""
    im = Image.new('RGBA', (64, 96), (0, 0, 0, 0))
    pen = ImageDraw.Draw(im)
    col = _rgba(color)
    t = _rgba(trim)
    pen.polygon([(4, 2), (60, 2), (60, 74), (32, 92), (4, 74)], fill=col, outline=t, width=3)
    if motif == 'chevron':
        pen.line([(14, 26), (32, 42), (50, 26)], fill=t, width=5)
        pen.line([(14, 44), (32, 60), (50, 44)], fill=t, width=5)
    elif motif == 'star':
        pen.polygon([(32, 18), (38, 36), (52, 36), (40, 46), (44, 62), (32, 52),
                     (20, 62), (24, 46), (12, 36), (26, 36)], fill=t)
    elif motif == 'scales':
        pen.line([(32, 20), (32, 60)], fill=t, width=3)
        pen.line([(16, 30), (48, 30)], fill=t, width=3)
        pen.ellipse((12, 38, 24, 46), fill=t)
        pen.ellipse((40, 38, 52, 46), fill=t)
    elif motif == 'crown':
        pen.polygon([(14, 52), (16, 28), (26, 40), (32, 22), (38, 40), (48, 28), (50, 52)], fill=t)
    return apply_watercolor(im, int(color, 16) + len(motif), 0.04)


@lru_cache(None)
def steam_tex(tint='f7f3e8', alpha_scale=0.68):
    """Delicate curling S-shaped watercolor steam or smoke wisps."""
    im = Image.new('RGBA', (64, 96), (0, 0, 0, 0))
    pen = ImageDraw.Draw(im)
    r, g, b = _rgb(tint)
    # Two slender rising curl ribbons + tiny floating puffs (reads cleanly with alpha threshold)
    col_hi = (r, g, b, 215)
    col_lo = (_scale_color((r, g, b), 0.91)[0], _scale_color((r, g, b), 0.91)[1], _scale_color((r, g, b), 0.91)[2], 190)
    pts1 = [(24, 88), (20, 72), (26, 56), (22, 38), (28, 22)]
    pts2 = [(40, 82), (44, 64), (38, 46), (43, 28), (38, 14)]
    for i in range(len(pts1) - 1):
        pen.line([pts1[i], pts1[i + 1]], fill=col_hi, width=max(3, 7 - i))
    for i in range(len(pts2) - 1):
        pen.line([pts2[i], pts2[i + 1]], fill=col_lo, width=max(2, 6 - i))
    for cx, cy, rad in [(26, 18, 6), (39, 12, 5), (22, 58, 5)]:
        pen.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=col_hi)
    return im


@lru_cache(None)
def flower_bush_tex(palette=('e892a4', 'f5d77c', 'c99ad8', 'e6787e')):
    """Lush flowering shrub brush for florist, gardens, and cottages."""
    rng = np.random.default_rng(sum(int(c, 16) for c in palette) % 10000)
    im = Image.new('RGBA', (72, 52), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(180):
        x = rng.uniform(4, 68)
        y = 44 - 26 * math.sin(x * math.pi / 72) + rng.uniform(-10, 8)
        leaf = rng.choice(['#5b763d', '#708c47', '#8aa353', '#9eb560'])
        d.ellipse((x - 3, y - 2, x + 3, y + 2), fill=leaf)
        if i % 3 == 0:
            col = _rgba(palette[i % len(palette)])
            d.ellipse((x - 2.5, y - 3, x + 2.5, y + 2), fill=col)
    return im


@lru_cache(None)
def target_tex():
    """Straw archery target with crisp bullseye rings."""
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    pen = ImageDraw.Draw(im)
    for r, col in ((30, '#c89d58'), (26, '#f4ebd0'), (19, '#b84b49'), (12, '#f4ebd0'), (6, '#e2b54f')):
        pen.ellipse((32 - r, 32 - r, 32 + r, 32 + r), fill=col, outline='#6d5232', width=1)
    return apply_watercolor(im, 811, 0.04)


@lru_cache(None)
def map_board_tex():
    """Painted town map bulletin board for the tourist guide pavilion."""
    im = Image.new('RGBA', (96, 64), _rgba('6d4b2f'))
    pen = ImageDraw.Draw(im)
    pen.rectangle((6, 6, 90, 58), fill='#f4e6c4', outline='#8d6c45', width=2)
    # Tiny painted town roads, river and red pin markers
    pen.line([(12, 46), (48, 34), (84, 20)], fill='#6daeb0', width=5)
    pen.line([(18, 18), (48, 34), (78, 48)], fill='#b89a6d', width=3)
    pen.line([(48, 10), (48, 54)], fill='#b89a6d', width=3)
    for px, py, col in ((48, 30, '#c9524c'), (26, 22, '#4c8b68'), (70, 40, '#d89b3c'), (68, 22, '#695898')):
        pen.ellipse((px - 4, py - 4, px + 4, py + 4), fill=col, outline='#4c3828', width=1)
    return apply_watercolor(im, 912, 0.04)


@lru_cache(None)
def stall_goods_tex(kind='produce'):
    """Colorful market/souvenir goods displayed on wooden stalls."""
    im = Image.new('RGBA', (96, 48), _rgba('9c7148'))
    pen = ImageDraw.Draw(im)
    pen.rectangle((2, 2, 94, 46), fill='#b08354', outline='#6b492c', width=2)
    if kind == 'produce':
        bins = [(6, 6, 30, 42, '#d45c4c'), (35, 6, 60, 42, '#7da44c'), (65, 6, 90, 42, '#e3ae4b')]
    elif kind == 'flowers':
        bins = [(6, 6, 30, 42, '#e68ea2'), (35, 6, 60, 42, '#f2d36b'), (65, 6, 90, 42, '#ba8ed4')]
    else:
        bins = [(6, 6, 30, 42, '#5a9498'), (35, 6, 60, 42, '#d98a5b'), (65, 6, 90, 42, '#d9b55c')]
    for x0, y0, x1, y1, col in bins:
        pen.rectangle((x0, y0, x1, y1), fill='#7b5435')
        for gx in range(x0 + 4, x1 - 3, 6):
            for gy in range(y0 + 4, y1 - 3, 6):
                pen.ellipse((gx - 3, gy - 3, gx + 3, gy + 3), fill=col, outline='#5a3e28', width=1)
    return apply_watercolor(im, 505 + len(kind), 0.04)


@lru_cache(None)
def bunting_tex():
    """Colorful festival triangular flags along eaves."""
    im = Image.new('RGBA', (140, 32), (0, 0, 0, 0))
    pen = ImageDraw.Draw(im)
    pen.line([(0, 4), (140, 4)], fill='#6e4f32', width=2)
    cols = ('#d6625a', '#e8be59', '#56978d', '#b078b4', '#e08b5a')
    for i in range(10):
        x = i * 14 + 2
        pen.polygon([(x, 4), (x + 12, 4), (x + 6, 26)], fill=cols[i % len(cols)], outline='#5a4534')
    return im


@lru_cache(None)
def crate_tex():
    im = surface('wood', 'b28452').resize((64, 64))
    pen = ImageDraw.Draw(im)
    pen.rectangle((2, 2, 62, 62), outline='#6b492b', width=4)
    pen.line([(4, 4), (60, 60)], fill='#7d5836', width=4)
    pen.line([(60, 4), (4, 60)], fill='#7d5836', width=4)
    return im


# ---------------------------------------------------------------------------
# Extended 3D geometric helpers on top of town_architecture.Model
# ---------------------------------------------------------------------------

def add_hip_roof(m, x, y, z, w, d, h, tiles, ridge_w=0, ridge_d=0, fascia=True):
    """Hipped or mansard roof with crisp ridge cap and wooden fascia."""
    hw, hd = w / 2, d / 2
    rw, rd = ridge_w / 2, ridge_d / 2
    # 4 sloped sides (front +y, right +x, back -y, left -x)
    sides = [
        ([(x - rw, y + rd, z + h), (x + rw, y + rd, z + h), (x + hw, y + hd, z), (x - hw, y + hd, z)], 1.0),
        ([(x + rw, y + rd, z + h), (x + rw, y - rd, z + h), (x + hw, y - hd, z), (x + hw, y + hd, z)], 0.93),
        ([(x + rw, y - rd, z + h), (x - rw, y - rd, z + h), (x - hw, y - hd, z), (x + hw, y - hd, z)], 0.86),
        ([(x - rw, y - rd, z + h), (x - rw, y + rd, z + h), (x - hw, y + hd, z), (x - hw, y - hd, z)], 0.95),
    ]
    for pts, shade in sides:
        if pts[0] == pts[1]:
            m.face([pts[3], pts[0], pts[2]], tiles, TRI, tint=shade)
        else:
            m.face(pts, tiles, UV, tint=shade)
    if ridge_w > 0 and ridge_d > 0:
        m.face([(x - rw, y + rd, z + h), (x + rw, y + rd, z + h),
                (x + rw, y - rd, z + h), (x - rw, y - rd, z + h)], tiles, UV, tint=1.08)
    if fascia:
        wood = surface('wood', '7c593c')
        m.block(x, y, z - 1.3, w + 0.4, d + 0.4, 1.4, wood)


def add_dome(m, x, y, z, rx, ry, h, texture, rings=6, sides=16, slit=False):
    """Hemispherical dome with optional open shutter slit along +X/+Y."""
    angles = np.arange(sides + 1) * math.tau / sides
    for r_idx in range(rings):
        phi0 = (r_idx / rings) * (math.pi / 2)
        phi1 = ((r_idx + 1) / rings) * (math.pi / 2)
        rad0, z0 = math.cos(phi0), z + h * math.sin(phi0)
        rad1, z1 = math.cos(phi1), z + h * math.sin(phi1)
        v0, v1 = 1 - r_idx / rings, 1 - (r_idx + 1) / rings
        for i in range(sides):
            a0, a1 = angles[i], angles[i + 1]
            # Slit opens along angle ~ 0 (+X side) for observatory telescope
            is_slit = slit and (i == 0 or i == sides - 1) and r_idx >= 1
            tex = surface('plain', '2f3638') if is_slit else texture
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            shade = 0.84 + 0.19 * (s0 * 0.65 - c0 * 0.45 + 0.35 * math.sin(phi0))
            u0, u1 = (i * 2 % sides) / sides, ((i * 2 % sides) + 2) / sides
            if r_idx == rings - 1:
                m.face([(x, y, z + h), (x + rx * rad0 * c0, y + ry * rad0 * s0, z0),
                        (x + rx * rad0 * c1, y + ry * rad0 * s1, z0)], tex,
                       ((0.5, 0), (u0, v0), (u1, v0)), shade)
            else:
                m.face([(x + rx * rad1 * c0, y + ry * rad1 * s0, z1),
                        (x + rx * rad1 * c1, y + ry * rad1 * s1, z1),
                        (x + rx * rad0 * c1, y + ry * rad0 * s1, z0),
                        (x + rx * rad0 * c0, y + ry * rad0 * s0, z0)],
                       tex, ((u0, v1), (u1, v1), (u1, v0), (u0, v0)), shade)


def add_spire(m, x, y, z, r, h, tiles, sides=8, finial=True, gold_ring=False):
    """Steep flared conical/octagonal turret roof with gold finial."""
    gold = surface('plain', 'dfa949')
    if gold_ring:
        m.drum(x, y, z - 1.5, r * 0.85, r * 0.88, 2.2, gold, sides)
    m.drum(x, y, z, r * 1.08, r * 0.45, h * 0.55, tiles, sides)
    m.drum(x, y, z + h * 0.55, r * 0.45, 0.7, h * 0.45, tiles, sides)
    if finial:
        m.drum(x, y, z + h - 0.5, 1.3, 0.6, 3.2, gold, 8)
        m.drum(x, y, z + h + 2.7, 1.7, 0.3, 2.4, gold, 8)


def add_flag(m, x, y, z, color, height=16, w=11, h=6.5, motif='chevron'):
    """Gold-tipped flagpole with double-sided heraldic flag."""
    pole = surface('wood', '8a623d')
    gold = surface('plain', 'e4b857')
    m.drum(x, y, z, 0.85, 0.7, height, pole, 6)
    m.drum(x, y, z + height, 1.5, 0.4, 2.2, gold, 6)
    cloth = banner_tex(color, motif)
    top = z + height - 1
    pts = [(x + 0.5, y, top), (x + w, y - 1.2, top - 0.6),
           (x + w, y - 1.2, top - h - 0.6), (x + 0.5, y, top - h)]
    m.face(pts, cloth)
    m.face(list(reversed(pts)), cloth, tint=0.92)


def add_flower_bed(m, x, y, r=6, z=0, palette=('e892a4', 'f5d77c', 'c99ad8', 'e6787e')):
    brush = flower_bush_tex(palette)
    for dx, dy in [(r, r * 0.28), (-r * 0.32, r)]:
        m.face([(x - dx, y - dy, z + r * 1.25), (x + dx, y + dy, z + r * 1.25),
                (x + dx, y + dy, z), (x - dx, y - dy, z)], brush)


def add_steam(m, x, y, z, height=16, width=7, tint='ffffff', alpha=0.68):
    tex = steam_tex(tint, alpha)
    for dx, dy in [(width * 0.5, 0), (0, width * 0.5)]:
        m.face([(x - dx, y - dy, z + height), (x + dx, y + dy, z + height),
                (x + dx, y + dy, z), (x - dx, y - dy, z)], tex)


def add_steps(m, x, y, w, count=2, stone=None, direction=1):
    stone = stone or surface('stone', 'cab898')
    top = surface('plain', 'e4d5b7')
    for i in range(count):
        m.block(x, y + direction * (i * 2.2), i * 1.2, w - i * 1.4, 3.2, 1.5, stone, top=top)


def add_chimney(m, x, y, z, w=7, d=7, h=18, kind='stone', color='b9a686', smoke=False):
    tex = surface(kind, color)
    cap = surface('stone', '8c8578')
    m.block(x, y, z, w, d, h, tex)
    m.block(x, y, z + h, w + 1.8, d + 1.8, 2.6, cap, top=surface('plain', '49423c'))
    if smoke:
        add_steam(m, x, y, z + h + 2.5, height=15, width=7, tint='ece5d6', alpha=0.58)


def add_awning(m, x, y, z, w, depth, drop, col_a, col_b, posts=True):
    tex = awning_tex(col_a, col_b)
    m.face([(x - w / 2, y, z), (x + w / 2, y, z),
            (x + w / 2, y + depth, z - drop), (x - w / 2, y + depth, z - drop)], tex)
    m.face([(x + w / 2, y, z), (x - w / 2, y, z),
            (x - w / 2, y + depth, z - drop), (x + w / 2, y + depth, z - drop)], tex, tint=0.85)
    if posts:
        wood = surface('wood', '7e5939')
        for px in (x - w / 2 + 1, x + w / 2 - 1):
            m.block(px, y + depth - 1, 0, 1.5, 1.5, z - drop + 0.5, wood)


def add_lantern(m, x, y, z):
    gold = surface('plain', 'd6a74e')
    glow = surface('plain', 'ffea9e')
    m.block(x, y, z + 3.2, 1.0, 1.0, 2.5, gold)
    m.drum(x, y, z, 1.8, 1.5, 3.2, glow, 6)
    m.drum(x, y, z + 3.0, 2.2, 0.5, 1.4, gold, 6)


def add_pool(m, x, y, z, rx, ry):
    """Mossy stone-rimmed outdoor hot spring pool with turquoise water & steam."""
    stone = surface('stone', '9a9c8e')
    water = surface('water', '62bab2')
    m.drum(x, y, z, max(rx, ry), max(rx, ry) * 0.96, 4.5, stone, 14, cap=stone)
    # Elliptical rim stones & luminous water surface
    angles = np.arange(15) * math.tau / 14
    for i in range(14):
        a0, a1 = angles[i], angles[i + 1]
        p0 = (x + rx * 0.84 * math.cos(a0), y + ry * 0.84 * math.sin(a0), z + 4.8)
        p1 = (x + rx * 0.84 * math.cos(a1), y + ry * 0.84 * math.sin(a1), z + 4.8)
        m.face([(x, y, z + 4.8), p0, p1], water, ((0.5, 0.5), (0.5 + 0.4 * math.cos(a0), 0.5 + 0.4 * math.sin(a0)),
                                                  (0.5 + 0.4 * math.cos(a1), 0.5 + 0.4 * math.sin(a1))))
    # Natural mossy boulders on rim
    rock = surface('stone', '7f877d')
    for bx, by, br in [(-rx * 0.72, -ry * 0.45, 3.4), (rx * 0.68, -ry * 0.35, 2.8), (-rx * 0.5, ry * 0.55, 2.4)]:
        m.drum(x + bx, y + by, z + 3.5, br, br * 0.65, 4.2, rock, 7, cap=rock)
    add_steam(m, x - 2, y, z + 5.5, height=16, width=8, tint='ffffff', alpha=0.66)
    add_steam(m, x + 4, y - 2, z + 6.5, height=13, width=6, tint='f6fbfa', alpha=0.58)


def add_cylinder_rod(m, p1, p2, r1, r2, tex, sides=8):
    """Build a 3D cylindrical beam/tube from p1 to p2 (e.g., observatory telescope, ballista)."""
    p1 = np.asarray(p1, float)
    p2 = np.asarray(p2, float)
    axis = p2 - p1
    length = np.linalg.norm(axis)
    if length < 1e-4:
        return
    u = axis / length
    ref = np.array([0.0, 0.0, 1.0]) if abs(u[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    v = np.cross(u, ref)
    v /= np.linalg.norm(v)
    w = np.cross(u, v)
    angles = np.arange(sides + 1) * math.tau / sides
    ring1 = [p1 + r1 * (math.cos(a) * v + math.sin(a) * w) for a in angles]
    ring2 = [p2 + r2 * (math.cos(a) * v + math.sin(a) * w) for a in angles]
    for i in range(sides):
        shade = 0.84 + 0.18 * math.sin(angles[i])
        m.face([ring2[i], ring2[i + 1], ring1[i + 1], ring1[i]], tex, UV, shade)
        m.face([p2, ring2[i], ring2[i + 1]], tex, TRI, 1.05)


# ===========================================================================
# GROUP 1: UPGRADED 8 HILL LANDMARKS
# ===========================================================================

def build_castle():
    m = Model()
    stone = surface('stone', 'c7bb9f')
    keep_stone = surface('stone', 'beb399')
    slate = surface('roof', '56747e')
    gold = surface('plain', 'e0b453')
    plinth = surface('stone', 'aba38d')

    # Stepped fortress plinth
    m.block(0, 0, 0, 62, 46, 4, plinth, top=stone)
    # Central keep body
    front = facade('stone', 'c9bca0', stories=2, door='portcullis', win_style='lancet', win_count=2, seed=101)
    side = facade('stone', 'c2b599', stories=2, door=None, win_style='lancet', win_count=2, seed=102)
    m.block(0, 0, 4, 46, 32, 34, front, side, side)
    # Projecting gatehouse center
    gate_f = facade('stone', 'd2c6aa', stories=2, door='portcullis', win_style='lancet', win_count=1, seed=103)
    m.block(0, 17, 4, 20, 6, 36, gate_f, stone)
    # Crenellations along keep & gatehouse parapet
    for cx in range(-18, 19, 6):
        m.block(cx, 19.5, 40, 3.2, 2.2, 3.4, stone)
        m.block(cx, -15.5, 38, 3.2, 2.2, 3.2, stone)
    # Steep hipped slate roof on keep
    add_hip_roof(m, 0, -1, 38, 42, 28, 17, slate, ridge_w=20, ridge_d=2)
    # 4 Corner octagonal turrets with conical spires
    for tx in (-22, 22):
        for ty in (-15, 15):
            m.drum(tx, ty, 4, 8.2, 7.6, 40, keep_stone, 8)
            m.drum(tx, ty, 42, 8.0, 9.0, 4, stone, 8, cap=stone)
            for k in range(8):
                ang = k * math.tau / 8
                m.block(tx + 8.1 * math.cos(ang), ty + 8.1 * math.sin(ang), 45.5, 2.5, 2.5, 2.6, stone)
            add_spire(m, tx, ty, 47, 9.2, 21, slate, sides=8, finial=True)
    # Steps & heraldic banners
    add_steps(m, 0, 21, 16, 3, stone)
    banner = banner_tex('a14346', 'crown')
    for bx in (-11, 11):
        m.face([(bx - 2.5, 20.4, 30), (bx + 2.5, 20.4, 30),
                (bx + 2.5, 20.4, 18), (bx - 2.5, 20.4, 18)], banner)
    add_flag(m, 0, -1, 55, 'a14346', height=16, w=13, h=7, motif='crown')
    for gx, gy in [(-24, 21), (24, 21), (-25, -20)]:
        garden(m, gx, gy, 5.5)
    return m


def build_cathedral():
    m = Model()
    marble = surface('marble', 'ede0c2')
    stone = surface('stone', 'd5c6a6')
    violet = surface('roof', '7a6594')
    gold = surface('plain', 'e4b756')

    # Stepped sanctuary terrace
    m.block(0, 0, 0, 64, 48, 4, stone, top=marble)
    # Cruciform nave & transept
    front = facade('marble', 'f0e3c7', stories=2, door='double', win_style='stained',
                   win_count=2, crest='rose', seed=201)
    side = facade('marble', 'e9daba', stories=2, door=None, win_style='stained',
                  win_count=3, seed=202)
    m.block(0, -1, 4, 42, 38, 36, front, side, side)
    # Projecting transepts left/right
    m.block(0, -3, 4, 54, 18, 30, side, side, side)
    # Buttresses along nave flanks
    for bx in (-22, 22):
        for by in (-13, 6):
            m.block(bx, by, 4, 4, 4, 26, stone)
            m.block(bx, by, 30, 3, 3, 4, marble)
    # Steep nave & transept roofs
    m.roof(0, -1, 40, 45, 41, 22, violet, gable('ede0c2', '9d8b6f', 'arched'),
           gable('ede0c2', '9d8b6f', 'arched'))
    m.roof(0, -3, 34, 22, 57, 15, violet, gable('ede0c2', '9d8b6f', 'round'),
           gable('ede0c2', '9d8b6f', 'round'), across=True)
    # Twin front bell towers with spires
    belfry = facade('marble', 'ebe0c4', stories=1, door=None, win_style='arched', win_count=2, seed=203)
    for tx in (-20, 20):
        m.drum(tx, 14, 4, 8.2, 7.8, 46, marble, 8)
        m.drum(tx, 14, 34, 8.4, 8.6, 2.2, stone, 8)
        m.block(tx, 14, 37, 12.5, 12.5, 12, belfry, belfry)
        add_spire(m, tx, 14, 49, 9.6, 27, violet, sides=8, finial=True, gold_ring=True)
    # Golden ridge cross crowning the cathedral
    m.block(0, 6, 61, 2.6, 2.6, 15, gold)
    m.block(0, 6, 69.5, 10.5, 2.6, 2.4, gold)
    add_steps(m, 0, 20, 20, 3, marble)
    for gx, gy in [(-27, 20), (27, 20), (-26, -18), (26, -18)]:
        add_flower_bed(m, gx, gy, 5.2, palette=('f4e8cc', 'c7a0d9', 'e9b0bc'))
    return m


def build_academy():
    m = Model()
    stone = surface('stone', 'cfbf9e')
    plaster = surface('plaster', 'efe0be')
    terra = surface('roof', 'be704c')
    violet = surface('roof', '786391')
    teal = surface('roof', '4b807a')
    wood = surface('wood', '7e593b')

    m.block(0, 0, 0, 64, 46, 4, stone, top=surface('plain', 'e4d6b7'))
    # Main two-story scholarly hall with cloister arcade & book crest
    front = facade('stone', 'e7d8b8', stories=2, door=None, win_style='arched',
                   win_count=3, arcade=True, crest='book', seed=301)
    side = facade('timber', 'ece0c0', stories=2, door=None, win_style='arched',
                  win_count=2, ivy=True, seed=302)
    m.block(-2, 0, 4, 50, 34, 34, front, side, side)
    # Steep terracotta hall roof with dormers
    m.roof(-2, 0, 38, 38, 54, 18, terra, gable('efe0be', '735237', 'arched'),
           gable('efe0be', '735237', 'round'), across=True)
    # Center entrance pediment projection
    ped_f = facade('marble', 'f2e5c9', stories=2, door='double', win_style='arched',
                   win_count=1, crest='book', seed=303)
    m.block(-2, 17, 4, 18, 5, 34, ped_f, stone)
    m.roof(-2, 17, 38, 21, 12, 11, terra, gable('f2e5c9', '7a593c', 'round', crest='clock'))
    # Dormers flanking the pediment
    for dx in (-17, 13):
        dorm = facade('timber', 'f0e2c2', stories=1, door=None, win_style='arched', win_count=1, seed=304)
        m.block(dx, 9, 41, 9, 9, 7, dorm, wood)
        m.roof(dx, 9, 48, 12, 11, 7, terra, wood)
    # Tall scholar's octagonal astronomy/library tower on right wing
    m.drum(21, -8, 4, 9.5, 9.0, 46, plaster, 8)
    for lv in (22, 38, 48):
        m.drum(21, -8, lv, 9.8, 10.0, 2.0, stone, 8)
    add_spire(m, 21, -8, 50, 10.8, 25, violet, sides=8, finial=True, gold_ring=True)
    # Secondary bell turret on back-left
    m.drum(-23, -11, 4, 6.8, 6.5, 38, stone, 8)
    add_spire(m, -23, -11, 42, 8.2, 16, teal, sides=8, finial=True)
    add_flag(m, -23, -11, 59, '467e78', height=11, w=9, h=5.5, motif='star')
    add_steps(m, -2, 21, 16, 3, stone)
    for gx, gy in [(-27, 19), (25, 19), (26, -18)]:
        garden(m, gx, gy, 5.5)
    return m


def build_observatory():
    m = Model()
    stone = surface('stone', 'c7b79a')
    pale = surface('marble', 'dfd1b3')
    copper = surface('copper', '4c8b82')
    gold = surface('plain', 'dfb152')
    brass = surface('plain', 'c89844')
    wood = surface('wood', '7d5738')
    crystal = surface('plain', '7ce0e4')

    # Broad octagonal stepped observatory terrace
    m.drum(0, 0, 0, 31, 30, 4, stone, 8, cap=pale)
    # Main ashlar rotunda with arched study windows
    rot_wall = facade('stone', 'cfc0a3', stories=1, door=None, win_style='arched', win_count=3, seed=401)
    m.drum(0, 0, 4, 23, 22, 30, rot_wall, 12)
    # Stone pilasters around the rotunda
    for i in range(6):
        ang = i * math.tau / 6 + math.pi / 6
        m.block(22.5 * math.cos(ang), 22.5 * math.sin(ang), 4, 3.2, 3.2, 30, pale)
    # Entrance portico facing +Y
    port_f = facade('stone', 'd9cbb0', stories=1, door='arched', win_style='arched', win_count=1, seed=402)
    m.block(0, 22, 4, 15, 8, 22, port_f, stone)
    m.roof(0, 22, 26, 18, 11, 8, copper, gable('dfd1b3', '7a5b3b', 'round', crest='compass'))
    add_steps(m, 0, 27, 13, 3, stone)
    # Ornate golden equatorial cornice & balcony railing
    m.drum(0, 0, 33, 23, 25.5, 3, pale, 16, cap=pale)
    m.drum(0, 0, 35.5, 25.8, 25.8, 2.2, gold, 16)
    for i in range(16):
        ang = i * math.tau / 16
        m.block(24.8 * math.cos(ang), 24.8 * math.sin(ang), 37, 1.3, 1.3, 3.6, gold)
    # Ribbed verdigris-copper hemispherical dome with shutter slit
    add_dome(m, 0, 0, 37, 22.5, 22.5, 22, copper, rings=6, sides=16, slit=True)
    # Giant brass-and-oak refracting telescope emerging from the dome slit
    add_cylinder_rod(m, (-2, 0, 47), (16, 0, 62), 4.4, 3.6, wood, 10)
    add_cylinder_rod(m, (14, 0, 60.5), (25, 0, 69.5), 3.8, 4.3, brass, 10)
    # Gleaming crystal objective lens at the tip
    add_cylinder_rod(m, (24.5, 0, 69), (27.2, 0, 71.2), 3.6, 2.2, crystal, 10)
    for gx, gy in [(-22, 18), (22, 18), (-23, -17)]:
        garden(m, gx, gy, 5.5)
    return m


def build_manufactory():
    m = Model()
    stone = surface('stone', 'b6a992')
    brick = surface('brick', 'b4664a')
    slate = surface('roof', '5d6c7a')
    wood = surface('wood', '785538')
    iron = surface('plain', '5c6066')
    fire = surface('plain', 'f5a644')
    glow = surface('plain', 'ffe694')

    # Heavy masonry foundation
    m.block(0, 0, 0, 62, 46, 4, stone, top=surface('stone', 'c4b79e'))
    # Grand industrial craft hall
    front = facade('brick', 'ba7558', stories=2, door='double', win_style='mullion', win_count=3, seed=501)
    side = facade('stone', 'c2b399', stories=2, door=None, win_style='mullion', win_count=3, seed=502)
    m.block(0, 1, 4, 52, 34, 28, front, side, side)
    # Main slate roof + raised clerestory skylight monitor
    m.roof(0, 1, 32, 38, 56, 17, slate, gable('dfd0b0', '6c4c31', 'round'),
           gable('dfd0b0', '6c4c31', 'round'), across=True)
    clerestory = facade('timber', 'ead9b5', stories=1, door=None, win_style='mullion', win_count=3, seed=503)
    m.block(0, 1, 44, 34, 10, 7, clerestory, wood)
    m.roof(0, 1, 51, 13, 38, 6, slate, wood, across=True)
    # Three towering brick & iron smokestacks with steam plumes
    for i, (cx, ch) in enumerate([(-19, 34), (-5, 40), (9, 36)]):
        m.drum(cx, -16, 20, 4.6, 3.8, ch, brick, 8)
        for band in (32, 42, 20 + ch - 4):
            m.drum(cx, -16, band, 4.5, 4.5, 1.5, iron, 8)
        m.drum(cx, -16, 20 + ch, 4.8, 5.2, 3, stone, 8, cap=surface('plain', '443e3a'))
        add_steam(m, cx, -16, 20 + ch + 3, height=15 + i * 2, width=7, tint='eee7d9', alpha=0.58)
    # Covered front hearth forge & anvil porch
    add_awning(m, -12, 18, 22, 22, 9, 4, '5d6c7a', '4a5865', posts=True)
    # Glowing brick furnace mouth
    m.block(-16, 21, 4, 10, 8, 12, brick)
    m.block(-16, 25.2, 6, 5.5, 1.4, 5.5, fire)
    m.block(-16, 25.6, 7, 3.2, 1.2, 3.2, glow)
    # Heavy anvil & cargo crates
    m.block(-5, 22, 4, 5, 5, 4, wood)
    m.block(-5, 22, 8, 9, 4, 3, iron)
    cr = crate_tex()
    for cx, cy in [(14, 21), (21, 20), (17, 22)]:
        m.block(cx, cy, 4, 6, 6, 6, cr)
    barrel(m, 23, 13, 4, 3.5, 7.5)
    # Timber hoisting jib crane from right gable
    m.block(28, 1, 30, 8, 2.2, 2.2, wood)
    return m


def build_memorial():
    m = Model()
    marble = surface('marble', 'f1e6cd')
    stone = surface('stone', 'd5c7a8')
    azure = surface('roof', '567887')
    gold = surface('plain', 'e6ba56')
    glow = surface('plain', 'ffeaa2')

    # Monumental 3-tier stepped podium
    m.block(0, 0, 0, 62, 46, 3.5, stone, top=marble)
    m.block(0, 0, 3.5, 55, 40, 3.5, marble, top=marble)
    m.block(0, 0, 7, 48, 34, 3.0, marble, top=marble)
    add_steps(m, 0, 19, 22, 4, marble)
    # Inner sanctuary cella with golden doorway & warm eternal flame glow
    cella_f = facade('marble', 'efe2c5', stories=1, door='double', win_style='arched', win_count=2, seed=601)
    cella_s = facade('marble', 'e8dac0', stories=1, door=None, win_style='arched', win_count=2, seed=602)
    m.block(0, 0, 10, 30, 18, 24, cella_f, cella_s, cella_s)
    # Peristyle colonnade of fluted marble pillars on all 4 sides
    for px in (-21, -7, 7, 21):
        for py in (-14, 14):
            m.drum(px, py, 10, 2.8, 2.5, 25, marble, 10)
            m.drum(px, py, 10, 3.5, 3.0, 2.2, stone, 8)
            m.drum(px, py, 33.5, 2.8, 3.8, 2.2, marble, 8)
    for py in (-4.5, 4.5):
        for px in (-21, 21):
            m.drum(px, py, 10, 2.8, 2.5, 25, marble, 10)
            m.drum(px, py, 33.5, 2.8, 3.8, 2.2, marble, 8)
    # Carved entablature & triangular pediments
    m.block(0, 0, 35.5, 48, 34, 4.2, marble, top=stone)
    m.block(0, 0, 37.2, 49, 35, 1.3, gold)
    ped = gable('f1e6cd', 'b49b6c', 'round', crest='compass')
    m.roof(0, 0, 39.7, 36, 52, 14, azure, ped, ped, across=True)
    # Central golden monumental obelisk/eternal-flame spire
    m.drum(0, 0, 52, 4.6, 3.4, 5, marble, 8)
    m.drum(0, 0, 57, 3.6, 0.5, 15, gold, 4)
    # Warm ceremonial brazier at front portico
    m.drum(0, 14, 10, 3.0, 3.8, 4.5, gold, 8)
    m.drum(0, 14, 14.5, 2.2, 0.4, 4.2, glow, 6)
    for gx, gy in [(-24, 19), (24, 19), (-24, -18), (24, -18)]:
        add_flower_bed(m, gx, gy, 5.2, palette=('f6ecd0', 'e8b2bc', 'e5c36c'))
    return m


def build_baths():
    m = Model()
    stone = surface('stone', 'c4b599')
    cedar = surface('wood', '8a603e')
    terra = surface('roof', 'be6d49')
    slate = surface('roof', '596a7e')

    # Broad garden stone terrace
    m.block(0, 0, 0, 66, 48, 3.5, stone, top=surface('stone', 'd4c6ab'))
    # Main bathhouse pavilion tucked toward back to showcase outdoor hot springs
    front = facade('cedar', 'efe0be', stories=1, door='noren', win_style='shoji', win_count=2, seed=701)
    side = facade('cedar', 'e8d8b5', stories=1, door=None, win_style='shoji', win_count=2, seed=702)
    m.block(0, -7, 3.5, 48, 26, 23, front, side, side)
    # Wide gabled bathhouse roof + raised steam-vent ridge cupola (越屋根)
    m.roof(0, -7, 26.5, 32, 54, 16, terra, gable('efe0be', '714e31', 'round'),
           gable('efe0be', '714e31', 'round'), across=True)
    vent = facade('cedar', 'f6e4bc', stories=1, door=None, win_style='shoji', win_count=3, seed=703)
    m.block(0, -7, 39, 26, 9, 6.5, vent, cedar)
    m.roof(0, -7, 45.5, 13, 31, 6, slate, cedar, across=True)
    add_steam(m, 0, -7, 51, height=13, width=8, tint='ffffff', alpha=0.58)
    # Entrance eaves + glowing paper lanterns
    add_awning(m, 0, 6, 19, 18, 6, 3, '48587a', '3b4866', posts=True)
    for lx in (-8, 8):
        add_lantern(m, lx, 11, 13)
    # Two natural mossy outdoor hot spring pools (露天風呂) in front!
    add_pool(m, -17, 14, 3.5, 12.5, 8.5)
    add_pool(m, 17, 14, 3.5, 12.5, 8.5)
    # Low wooden bamboo privacy screen & stone garden lantern
    m.block(-30, 12, 3.5, 2, 16, 11, cedar)
    m.block(30, 12, 3.5, 2, 16, 11, cedar)
    m.drum(0, 19, 3.5, 2.2, 1.8, 7, stone, 6)
    m.drum(0, 19, 10.5, 2.0, 2.0, 3, surface('plain', 'ffe89c'), 4)
    m.drum(0, 19, 13.5, 3.6, 0.8, 2.8, stone, 4)
    for gx, gy in [(-27, -2), (27, -2), (-25, 22), (25, 22)]:
        add_flower_bed(m, gx, gy, 5.2, palette=('f4c2cc', 'fff0d0', '88a65a'))
    return m


def build_exchange():
    m = Model()
    stone = surface('stone', 'cebe9f')
    teal = surface('roof', '49827b')
    wood = surface('wood', '845e3c')
    cr = crate_tex()

    # Broad trading square base
    m.block(0, 0, 0, 64, 48, 4, stone, top=surface('plain', 'e4d5b6'))
    # Grand two-story merchant guildhall with arched ground arcade
    front = facade('stone', 'e5d6b7', stories=2, door=None, win_style='arched',
                   win_count=3, arcade=True, crest='clock', seed=801)
    side = facade('timber', 'ebdcc0', stories=2, door=None, win_style='mullion',
                  win_count=3, shutter='4b7f78', seed=802)
    m.block(0, -1, 4, 52, 34, 32, front, side, side)
    # Broad teal roof + central balance-scale gable pediment + dormers
    m.roof(0, -1, 36, 40, 56, 18, teal, gable('ebdcc0', '735235', 'round', crest='scales'),
           gable('ebdcc0', '735235', 'round'), across=True)
    m.roof(0, 11, 36, 22, 22, 13, teal, gable('efe0c2', '735235', 'round', crest='scales'))
    for dx in (-17, 17):
        dorm = facade('timber', 'f0e1c2', stories=1, door=None, win_style='mullion', win_count=1, seed=803)
        m.block(dx, 9, 40, 9, 8, 6.5, dorm, wood)
        m.roof(dx, 9, 46.5, 11.5, 10, 6, teal, wood)
    # Twin striped merchant canopies flanking entrance
    add_awning(m, -17, 16, 18, 16, 7, 3.5, '4b827a', 'f5ead0', posts=True)
    add_awning(m, 17, 16, 18, 16, 7, 3.5, 'd19c4b', 'f5ead0', posts=True)
    # Shipping crates, barrels & trade banners
    for cx, cy, s in [(-22, 21, 6.5), (-15, 22, 5.5), (16, 21, 6.5), (23, 20, 6.0), (27, 8, 6.0)]:
        m.block(cx, cy, 4, s, s, s, cr)
    barrel(m, -27, 11, 4, 3.6, 8)
    barrel(m, -27, 3, 4, 3.4, 7.5)
    add_flag(m, -18, -1, 54, '478079', height=14, w=11, h=6.5, motif='scales')
    add_flag(m, 18, -1, 54, 'c69242', height=14, w=11, h=6.5, motif='scales')
    return m


# ===========================================================================
# GROUP 2: UPGRADED DEFENSE FACILITIES (4) + TRAINING HALL (1)
# ===========================================================================

def build_school():
    """Training hall & fenced yard with covered weapon shelter, targets & dummy."""
    m = Model()
    soil = surface('soil', 'c4ab80')
    stone = surface('stone', 'b9aa8e')
    wood = surface('wood', '8a613d')
    dark = surface('wood', '68482c')
    terra = surface('roof', 'be6d48')
    iron = surface('plain', '9ea6ad')
    straw = surface('plain', 'dfb96a')

    # Courtyard base
    m.block(0, 0, 0, 52, 46, 2.2, stone, top=soil)
    # Perimeter timber post-and-rail fence (open front gate in middle)
    for x in (-24, -12, 12, 24):
        m.block(x, 21, 2, 2.6, 2.6, 10, dark)
    for y in (-21, -7, 7, 21):
        for x in (-24, 24):
            m.block(x, y, 2, 2.6, 2.6, 10, dark)
    for z in (5.5, 9.5):
        m.block(-18, 21, z, 13, 1.5, 1.6, wood)
        m.block(18, 21, z, 13, 1.5, 1.6, wood)
        m.block(-24, 0, z, 1.5, 43, 1.6, wood)
        m.block(24, 0, z, 1.5, 43, 1.6, wood)
    # Covered weapon pavilion along the rear half of the yard
    back_w = facade('timber', 'ebdcc0', stories=1, door='arched', win_style='mullion', win_count=2, seed=901)
    m.block(0, -17, 2.2, 40, 4, 17, back_w, wood)
    for px in (-19, -6, 6, 19):
        m.block(px, -6, 2.2, 2.5, 2.5, 16, dark)
    m.roof(0, -11.5, 18.5, 18, 46, 11, terra, gable('ebdcc0', '6f4d31', 'round'),
           gable('ebdcc0', '6f4d31', 'round'), across=True)
    # Weapon rack under the pavilion eaves
    m.block(-11, -11, 2.2, 14, 3, 2, dark)
    m.block(-11, -11, 10, 14, 2, 1.5, wood)
    for sx in (-16, -13, -10, -7):
        m.block(sx, -11, 3.5, 1.1, 1.1, 12, iron)
        m.block(sx, -11, 6, 3.2, 1.2, 1.0, surface('plain', 'd7aa50'))
    # Two crisp archery targets on wooden tripods
    tgt = target_tex()
    for tx in (-11, 7):
        m.block(tx, 6, 2.2, 2.0, 2.0, 16, wood)
        add_cylinder_rod(m, (tx, 2, 2.2), (tx, 6, 15), 1.0, 0.9, dark, 6)
        m.face([(tx - 6.5, 7.4, 22), (tx + 6.5, 7.4, 22),
                (tx + 6.5, 7.4, 9), (tx - 6.5, 7.4, 9)], tgt)
        m.face([(tx + 6.5, 5.2, 22), (tx - 6.5, 5.2, 22),
                (tx - 6.5, 5.2, 9), (tx + 6.5, 5.2, 9)], wood)
    # Straw sparring dummy on the right
    m.drum(16, 11, 2.2, 1.4, 1.2, 14, dark, 6)
    m.drum(16, 11, 9, 3.2, 2.8, 7, straw, 8, cap=straw)
    m.block(16, 11, 14, 11, 1.8, 1.8, straw)
    m.drum(16, 11, 16.5, 2.6, 2.2, 3.5, straw, 8, cap=straw)
    # Green training pennant flag
    add_flag(m, 21, -4, 17, '5e884d', height=16, w=11, h=6.5, motif='chevron')
    return m


def build_bow():
    """Crisp stone ballista tower with mounted timber-and-iron ballista on deck."""
    m = Model()
    stone = surface('stone', 'c7b89c')
    dark_stone = surface('stone', 'a89b82')
    pale = surface('marble', 'ded1b5')
    wood = surface('wood', '7e5838')
    iron = surface('plain', '5c6268')
    wall_tex = facade('stone', 'cabba0', stories=2, door=None, win_style='slit', win_count=3, seed=911)

    # Stepped octagonal/round stone plinth & tower shaft
    m.drum(0, 0, 0, 19.5, 18.5, 5, dark_stone, 12, cap=stone)
    m.drum(0, 0, 5, 16.5, 14.5, 31, wall_tex, 12)
    # Stone buttresses around base
    for i in range(4):
        ang = i * math.tau / 4 + math.pi / 4
        m.block(16 * math.cos(ang), 16 * math.sin(ang), 4, 5, 5, 12, dark_stone)
    # Arched iron-studded oak entrance door
    door_f = facade('stone', 'd0c2a7', stories=1, door='arched', win_style='slit', win_count=2, seed=912)
    m.block(0, 15.5, 2, 10, 4, 14, door_f, stone)
    # Corbeled stone parapet & battlements
    m.drum(0, 0, 35, 14.5, 18.2, 5, stone, 12)
    m.drum(0, 0, 40, 18.2, 18.2, 4.5, pale, 12, cap=pale)
    for i in range(12):
        ang = i * math.tau / 12
        m.block(16.2 * math.cos(ang), 16.2 * math.sin(ang), 44.5, 4.2, 4.2, 4.6, stone, top=pale)
    # Mounted heavy Ballista (バリスタ) on the top battlement deck!
    m.drum(0, 0, 44.5, 4.2, 3.2, 5.5, wood, 8, cap=iron)
    # Slanted main stock
    add_cylinder_rod(m, (-7, -5, 49.5), (10, 7, 54.5), 1.8, 1.5, wood, 6)
    # Wide curved bow arms perpendicular to stock
    add_cylinder_rod(m, (4, 3, 53), (-5, 14, 54.5), 1.6, 0.9, wood, 6)
    add_cylinder_rod(m, (4, 3, 53), (14, -6, 54.5), 1.6, 0.9, wood, 6)
    # Bowstring & heavy iron bolt
    add_cylinder_rod(m, (-5, 14, 54.5), (-3, -2, 51), 0.45, 0.45, pale, 4)
    add_cylinder_rod(m, (14, -6, 54.5), (-3, -2, 51), 0.45, 0.45, pale, 4)
    add_cylinder_rod(m, (-3, -2, 51.8), (12, 8.5, 56), 0.85, 0.55, iron, 6)
    # Pennant flag on rear corner of deck
    add_flag(m, -10, -8, 44.5, '6f8a4b', height=17, w=11, h=6, motif='chevron')
    for gx, gy in [(12, 13), (-13, 12), (12, -13)]:
        garden(m, gx, gy, 5.5)
    return m


def build_watch():
    """High-detail timber watchtower with diagonal bracing, ladder, beacon & hipped tile roof."""
    m = Model()
    stone = surface('stone', 'c7b99b')
    wood = surface('wood', 'a3784e')
    dark = surface('wood', '765436')
    tiles = surface('roof', 'be6d48')
    gold = surface('plain', 'e3b655')

    # Stone base pad & corner stone footings
    m.block(0, 0, 0, 34, 34, 2.2, stone, top=surface('stone', 'd5c8ad'))
    for x in (-13, 13):
        for y in (-13, 13):
            m.block(x, y, 2, 6, 6, 4, stone)
            m.block(x, y, 5, 3.2, 3.2, 42, dark)
    # Diagonal X cross-braces on all 4 sides
    for y in (-13, 13):
        add_cylinder_rod(m, (-12, y, 7), (12, y, 29), 1.1, 1.1, wood, 6)
        add_cylinder_rod(m, (12, y, 7), (-12, y, 29), 1.1, 1.1, wood, 6)
    for x in (-13, 13):
        add_cylinder_rod(m, (x, -12, 7), (x, 12, 29), 1.1, 1.1, wood, 6)
        add_cylinder_rod(m, (x, 12, 7), (x, -12, 29), 1.1, 1.1, wood, 6)
    # Timber lookout deck & enclosed half-walls + railings
    m.block(0, 0, 31, 35, 35, 3.2, dark, top=wood)
    for sign in (-1, 1):
        m.block(0, sign * 15, 34.2, 32, 2.2, 6.5, wood)
        m.block(sign * 15, 0, 34.2, 2.2, 32, 6.5, wood)
        m.block(0, sign * 15, 42.5, 33, 2.4, 1.8, dark)
        m.block(sign * 15, 0, 42.5, 2.4, 33, 1.8, dark)
    # Front timber ladder
    for lx in (-4, 4):
        m.block(lx, 17, 1, 1.5, 1.8, 32, wood)
    for z in range(4, 32, 4):
        m.block(0, 17, z, 9, 1.5, 1.2, wood)
    # Guard chevron banner & hanging warm lookout lantern
    banner = banner_tex('6a8748', 'chevron')
    for sign in (-1, 1):
        m.face([(sign * 16.6, -4, 31), (sign * 16.6, 4, 31),
                (sign * 16.6, 4, 17), (sign * 16.6, -4, 17)], banner)
    add_lantern(m, 0, 17.5, 40)
    # Crisp hipped terracotta tile roof with gold finial
    add_hip_roof(m, 0, 0, 46, 42, 42, 18, tiles, ridge_w=2, ridge_d=2)
    m.drum(0, 0, 63.5, 2.2, 0.5, 4.5, gold, 8)
    for gx, gy in [(-13, -13), (13, -13), (-13, 13)]:
        garden(m, gx, gy, 4.5)
    return m


def build_magic():
    """High-detail arcane tower with carved masonry, balcony, twin spirelets & floating crystal."""
    m = Model()
    marble = surface('marble', 'e4d8bd')
    stone = surface('stone', 'c7baa0')
    violet = surface('roof', '826498')
    gold = surface('plain', 'e3b654')
    gem = surface('plain', '6ad3d8')
    gem_hi = surface('plain', 'b6f5f7')

    # Stepped carved stone plinth & glowing arcane wall shaft
    m.drum(0, 0, 0, 19, 18, 4.5, stone, 12, cap=marble)
    shaft = facade('marble', 'e4d7bc', stories=2, door=None, win_style='stained', win_count=3, seed=921)
    m.drum(0, 0, 4.5, 16, 13.5, 34, shaft, 12)
    # Arched oak-and-gold doorway
    door_f = facade('marble', 'e7dac0', stories=1, door='arched', win_style='arched', win_count=2, seed=922)
    m.block(0, 15, 2, 10.5, 4.5, 14, door_f, marble)
    # Corbeled stone balcony ring & golden balustrade
    m.drum(0, 0, 36, 13.5, 18, 4.5, stone, 12, cap=marble)
    m.drum(0, 0, 40.5, 18, 18, 3.5, marble, 12, cap=marble)
    m.drum(0, 0, 43.2, 18.4, 18.4, 1.3, gold, 12)
    # Twin slender side turrets flanking the balcony
    for tx, ty in [(-12, 6), (11, -7)]:
        m.drum(tx, ty, 35, 4.5, 4.3, 12, marble, 8)
        add_spire(m, tx, ty, 47, 5.4, 11, violet, sides=8, finial=True)
    # Steep conical violet-slate spire with gold bands
    m.drum(0, 0, 44, 19.5, 9, 15, violet, 12)
    m.drum(0, 0, 58.5, 9.4, 9.4, 1.2, gold, 12)
    m.drum(0, 0, 59.5, 9, 2.2, 13, violet, 12)
    # Golden cradle + gleaming faceted cyan mana crystal
    m.drum(0, 0, 72, 3.6, 2.4, 3.5, gold, 8)
    m.drum(0, 0, 75.5, 1.2, 4.6, 5.5, gem, 6)
    m.drum(0, 0, 81, 4.6, 0.3, 8.0, gem_hi, 6)
    # Blooming wisteria/lavender foliage around the base
    for gx, gy in [(12, 11), (-12, 10), (11, -11), (-10, -11)]:
        add_flower_bed(m, gx, gy, 5.8, palette=('be93d6', 'd4b2e6', 'f2d9e8', '87a25a'))
    return m


def build_wall():
    """Fortified stone-and-timber barricade with twin guard bastions, gate & stakes."""
    m = Model()
    stone = surface('stone', 'c4b698')
    dark = surface('stone', '969a90')
    pale = surface('marble', 'd8cbb0')
    wood = surface('wood', '7e5838')

    # Main crenellated curtain wall with central arched iron gate
    curtain = facade('stone', 'c8ba9d', stories=1, door='portcullis', win_style='slit', win_count=2, seed=931)
    back = facade('stone', 'bdb095', stories=1, door=None, win_style='slit', win_count=2, seed=932)
    m.block(0, 0, 0, 42, 12, 22, curtain, stone, back, top=pale)
    for cx in range(-15, 16, 6):
        m.block(cx, 4.6, 22, 3.8, 2.8, 4.5, stone, top=pale)
        m.block(cx, -4.6, 22, 3.8, 2.8, 4.5, stone, top=pale)
    # Twin stout octagonal end bastions
    for bx in (-22, 22):
        m.drum(bx, 0, 0, 9.5, 9.0, 27, dark, 8)
        m.drum(bx, 0, 26, 9.4, 10.6, 3.2, stone, 8, cap=pale)
        for k in range(8):
            ang = k * math.tau / 8
            m.block(bx + 8.8 * math.cos(ang), 8.8 * math.sin(ang), 29.2, 2.8, 2.8, 3.2, pale)
    # Sharpened angled defensive timber stakes (逆茂木) along front base
    for sx in range(-15, 16, 5):
        if abs(sx) < 4:
            continue
        add_cylinder_rod(m, (sx, 6.2, 1.5), (sx, 12.5, 8.5), 1.2, 0.3, wood, 6)
    for gx, gy in [(-18, 9), (18, 9), (-19, -9), (19, -9)]:
        add_flower_bed(m, gx, gy, 4.6, palette=('f4e8ca', 'e7a2b0', '7b954e'))
    return m


# ===========================================================================
# GROUP 3: 8 DEDICATED COMMERCIAL FACILITY MODELS
# ===========================================================================

def build_florist():
    """Timber flower shop with glass conservatory wing, rose awning & overflowing blooms."""
    m = Model()
    stone = surface('stone', 'ccbba0')
    terra = surface('roof', 'c4795d')
    glass = surface('glass', 'b9e4de')
    white = surface('plain', 'efe8d8')
    wood = surface('wood', '845e3d')

    m.block(0, 0, 0, 56, 38, 3, stone)
    # Main cottage body (shifted slightly left to make room for greenhouse wing)
    front = facade('timber', 'f2e5ca', stories=1, door='arched', win_style='mullion',
                   win_count=2, shutter='6d8d59', flowers=True, ivy=True, seed=1001)
    side = facade('timber', 'ebdcc0', stories=1, door=None, win_style='mullion',
                  win_count=2, shutter='6d8d59', flowers=True, seed=1002)
    m.block(-7, 0, 3, 38, 34, 24, front, side, side)
    m.roof(-7, 0, 27, 42, 39, 18, terra, gable('f2e5ca', '78563a', 'round'),
           gable('f2e5ca', '78563a', 'round'))
    # Attached sunlit glass conservatory wing on right (+X)
    m.block(19, 0, 3, 15, 26, 4.5, stone)
    m.block(19, 0, 7.5, 14, 24, 13, glass, glass, glass, top=glass)
    for gx in (12, 19, 26):
        m.block(gx, 12, 7, 1.1, 1.1, 14, white)
        m.block(gx, -12, 7, 1.1, 1.1, 14, white)
    m.roof(19, 0, 20.5, 16, 26, 7.5, glass, white, white)
    # Rose-and-cream striped scalloped front awning
    add_awning(m, -7, 17, 19, 32, 8.5, 4, 'd17b89', 'faf0da', posts=True)
    # Exterior tiered flower stalls & overflowing flower clusters
    goods = stall_goods_tex('flowers')
    m.block(-17, 21, 3, 12, 6, 6, wood, top=goods)
    m.block(3, 21, 3, 12, 6, 6, wood, top=goods)
    for fx, fy, r in [(-23, 20, 6.2), (10, 20, 6.2), (24, 15, 6.5), (-25, 4, 5.5), (25, -10, 5.5)]:
        add_flower_bed(m, fx, fy, r, z=3, palette=('e8889e', 'f6d772', 'c692d8', 'e67070'))
    # Hanging flower shop sign
    sign = sign_tex('flower', '5b7b56', 'f7df92')
    m.block(-24, 21, 21, 1.2, 9, 1.4, wood)
    m.block(-24, 23, 12, 1.2, 7, 8, wood, sign)
    return m


def build_cafe():
    """Sunlit European-style café with sage awning, outdoor bistro tables & teacup sign."""
    m = Model()
    stone = surface('stone', 'd0c1a3')
    mocha = surface('roof', '8b6248')
    wood = surface('wood', '785438')
    cream = surface('plain', 'f6ecd4')
    sage = surface('roof', '6e8b62')

    # Extended stone café patio base
    m.block(0, 3, 0, 54, 44, 3, stone, top=surface('marble', 'e2d5b8'))
    # Two-story warm cream stucco café
    front = facade('timber', 'f5e9ce', stories=2, door='arched', win_style='arched',
                   win_count=2, shutter='6d885e', flowers=True, seed=1011)
    side = facade('timber', 'eee0c2', stories=2, door=None, win_style='arched',
                  win_count=2, shutter='6d885e', ivy=True, seed=1012)
    m.block(0, -3, 3, 46, 32, 30, front, side, side)
    m.roof(0, -3, 33, 37, 51, 17, mocha, gable('f5e9ce', '735136', 'round'),
           gable('f5e9ce', '735136', 'round'), across=True)
    # Dormer & warm brick chimney
    dorm = facade('timber', 'f5e9ce', stories=1, door=None, win_style='arched', win_count=1, seed=1013)
    m.block(0, 7, 36, 11, 8, 7, dorm, wood)
    m.roof(0, 7, 43, 13.5, 10, 6.5, mocha, wood)
    add_chimney(m, 16, -12, 35, 6.5, 6.5, 16, 'brick', 'b46d52', smoke=True)
    # Scalloped sage-and-cream terrace awning
    add_awning(m, 0, 13, 19.5, 42, 9.5, 4, '6b8a5e', 'f7eed7', posts=True)
    # Outdoor café patio bistro tables with tiny parasols!
    for tx, ty, col in [(-14, 19, 'c97358'), (14, 19, '6b8a5e')]:
        m.drum(tx, ty, 3, 1.0, 1.0, 5.5, wood, 6)
        m.drum(tx, ty, 8.2, 4.4, 4.4, 1.1, cream, 10, cap=cream)
        m.drum(tx, ty, 9.2, 0.55, 0.55, 8.5, wood, 6)
        m.drum(tx, ty, 16.5, 6.8, 0.6, 3.2, surface('roof', col), 8)
    # Hanging golden teacup sign
    sign = sign_tex('cup', '654732', 'f8e29c')
    m.block(-23, 17, 24, 1.2, 9, 1.5, wood)
    m.block(-23, 20, 14, 1.2, 7.5, 9, wood, sign)
    for gx, gy in [(-24, 14), (24, 14), (-23, -17)]:
        add_flower_bed(m, gx, gy, 4.8, z=3, palette=('f4d284', 'e89aa6', '789452'))
    return m


def build_boutique():
    """Elegant dressmaker salon with dusty-rose mansard roof & bow display window."""
    m = Model()
    marble = surface('marble', 'ede0c6')
    stone = surface('stone', 'ccbba0')
    rose = surface('roof', 'a05b6b')
    gold = surface('plain', 'e2b960')
    wood = surface('wood', '765239')

    m.block(0, 0, 0, 52, 40, 3, stone, top=marble)
    # Two-story refined salon with display windows
    front = facade('marble', 'f4e8d2', stories=2, door='arched', win_style='display',
                   win_count=2, shutter='9a5968', flowers=True, seed=1021)
    side = facade('marble', 'ede0c8', stories=2, door=None, win_style='arched',
                  win_count=2, shutter='9a5968', flowers=True, seed=1022)
    m.block(0, 0, 3, 46, 34, 30, front, side, side)
    # Elegant dusty-rose mansard hip roof with delicate golden cresting rails
    add_hip_roof(m, 0, 0, 33, 50, 38, 17, rose, ridge_w=24, ridge_d=12)
    for dy in (-5.6, 5.6):
        m.block(0, dy, 50, 24, 1.1, 1.6, gold)
    for dx in (-11.6, 11.6):
        m.block(dx, 0, 50, 1.1, 12, 1.6, gold)
    # Ornate arched front dormer
    dorm = facade('marble', 'f6ebd6', stories=1, door=None, win_style='arched', win_count=1, seed=1023)
    m.block(0, 12, 36, 12, 9, 8.5, dorm, marble)
    m.roof(0, 12, 44.5, 15, 11, 7, rose, marble)
    # Rose-and-cream scalloped awning + projecting display bow window boxes
    add_awning(m, 0, 17, 19.5, 40, 7.5, 3.8, 'a55c6d', 'faf1dc', posts=True)
    # Hanging dress emblem sign & ornate lanterns
    sign = sign_tex('dress', '8c4b5c', 'f8e2a0')
    m.block(23, 19, 24, 1.2, 8.5, 1.5, wood)
    m.block(23, 21, 14, 1.2, 7.5, 9, wood, sign)
    for lx in (-9, 9):
        add_lantern(m, lx, 18.5, 14.5)
    for gx, gy in [(-23, 18), (23, 18), (-23, -17)]:
        add_flower_bed(m, gx, gy, 5.2, z=3, palette=('e89bb0', 'f4e8d2', 'c696d0'))
    return m


def build_souvenir():
    """Festive honey-ochre gift shop with colorful bunting, curiosity shelves & lanterns."""
    m = Model()
    stone = surface('stone', 'cbb99b')
    ochre = surface('roof', 'c58b43')
    wood = surface('wood', '845d3b')

    m.block(0, 0, 0, 52, 40, 3, stone)
    front = facade('timber', 'f3e4c3', stories=1, door='arched', win_style='display',
                   win_count=2, shutter='c2853e', flowers=True, seed=1031)
    side = facade('timber', 'ecdbb8', stories=1, door=None, win_style='mullion',
                  win_count=2, shutter='c2853e', seed=1032)
    m.block(0, 0, 3, 46, 34, 25, front, side, side)
    m.roof(0, 0, 28, 51, 39, 19, ochre, gable('f3e4c3', '785436', 'round'),
           gable('f3e4c3', '785436', 'round'))
    # Honey-and-cream striped awning
    add_awning(m, 0, 17, 19, 38, 8, 3.8, 'c98a3f', 'faf1da', posts=True)
    # Festive triangular bunting strung across the front awning
    bunt = bunting_tex()
    m.face([(-20, 24.8, 16.5), (20, 24.8, 16.5), (20, 24.8, 11.5), (-20, 24.8, 11.5)], bunt)
    m.face([(20, 24.8, 16.5), (-20, 24.8, 16.5), (-20, 24.8, 11.5), (20, 24.8, 11.5)], bunt)
    # Exterior wooden souvenir display stalls
    wares = stall_goods_tex('souvenir')
    m.block(-14, 21, 3, 13, 6, 6.5, wood, top=wares)
    m.block(14, 21, 3, 13, 6, 6.5, wood, top=wares)
    # Gift signboard & hanging porch lanterns
    sign = sign_tex('gift', '527e78', 'f8e29c')
    m.block(-23, 20, 22, 1.2, 8.5, 1.4, wood)
    m.block(-23, 22, 12.5, 1.2, 7.5, 8.5, wood, sign)
    for lx in (-18, 18):
        add_lantern(m, lx, 24, 12)
    add_steps(m, 0, 19, 11, 2, stone)
    for gx, gy in [(-24, 14), (24, 14)]:
        garden(m, gx, gy, 4.8)
    return m


def build_guide():
    """Welcoming teal-roofed visitor pavilion with compass gable & town-map bulletin board."""
    m = Model()
    stone = surface('stone', 'cbba9d')
    teal = surface('roof', '4c8680')
    wood = surface('wood', '825c3b')
    dark = surface('wood', '62432a')

    m.block(0, 0, 0, 54, 42, 3, stone, top=surface('stone', 'dcd0b4'))
    front = facade('timber', 'f0e3c6', stories=1, door='double', win_style='arched',
                   win_count=2, shutter='4b8079', flowers=True, seed=1041)
    side = facade('timber', 'e9daba', stories=1, door=None, win_style='mullion',
                  win_count=2, shutter='4b8079', seed=1042)
    m.block(-3, -2, 3, 44, 32, 24, front, side, side)
    m.roof(-3, -2, 27, 38, 49, 16, teal, gable('f0e3c6', '725034', 'round'),
           gable('f0e3c6', '725034', 'round'), across=True)
    # Projecting entrance porch gable with painted compass emblem
    m.roof(-3, 13, 26, 20, 14, 11, teal, gable('f3e6ca', '725034', 'round', crest='compass'))
    for px in (-11, 5):
        m.block(px, 19, 3, 2.2, 2.2, 23, dark)
    add_steps(m, -3, 17, 14, 2, stone)
    # Large covered wooden town-map bulletin board in front-right!
    board = map_board_tex()
    for px in (11, 23):
        m.block(px, 19, 3, 1.8, 1.8, 15, dark)
    m.block(17, 19, 7, 14, 1.8, 9, wood, wood, board)
    m.face([(10.2, 20.1, 15.8), (23.8, 20.1, 15.8), (23.8, 20.1, 7.2), (10.2, 20.1, 7.2)], board)
    m.roof(17, 19, 16.5, 16, 7, 3.8, teal, wood)
    # Directional wooden signpost on left-front
    m.drum(-22, 18, 3, 1.1, 1.0, 16, dark, 6)
    m.block(-19, 18, 16, 7.5, 1.2, 2.2, wood)
    m.block(-24, 18, 13, 6.5, 1.2, 2.2, wood)
    add_lantern(m, -3, 19.5, 20)
    add_flag(m, -18, -2, 43, '4b827b', height=13, w=10, h=6, motif='star')
    for gx, gy in [(-24, 11), (22, 10), (-22, -17)]:
        garden(m, gx, gy, 5.0)
    return m


def build_market():
    """Open-sided bustling timber market hall with twin striped awnings & produce stalls."""
    m = Model()
    stone = surface('stone', 'ccbba0')
    terra = surface('roof', 'c4754a')
    wood = surface('wood', '845c3a')
    dark = surface('wood', '64452b')
    produce = stall_goods_tex('produce')
    wares = stall_goods_tex('souvenir')
    cr = crate_tex()

    # Broad market paving plaza
    m.block(0, 0, 0, 56, 44, 3, stone, top=surface('stone', 'ded1b5'))
    # Open timber-truss market hall columns
    for px in (-20, -7, 7, 20):
        for py in (-14, 14):
            m.block(px, py, 3, 2.8, 2.8, 22, dark)
    # Timber tie-beams & rear half-wall
    m.block(0, -14, 3, 42, 2.5, 11, wood)
    m.block(0, 0, 23, 42, 30, 2.2, dark)
    # Broad gabled terracotta roof with ventilated ridge lantern
    m.roof(0, 0, 25, 35, 50, 16, terra, gable('efe0c0', '6f4c30', 'round'),
           gable('efe0c0', '6f4c30', 'round'), across=True)
    m.block(0, 0, 38, 28, 7, 5, surface('wood', '9c724c'))
    m.roof(0, 0, 43, 10, 31, 4.5, surface('roof', '4b807a'), wood, across=True)
    # Twin contrasting striped bazaar awnings along the front & sides!
    add_awning(m, -11, 14, 19, 20, 8, 4, 'c7644b', 'faf0d8', posts=True)
    add_awning(m, 11, 14, 19, 20, 8, 4, '4a847c', 'faf0d8', posts=True)
    # Bustling market stalls brimming with colorful goods
    m.block(-12, 16, 3, 18, 8, 6.5, wood, top=produce)
    m.block(12, 16, 3, 18, 8, 6.5, wood, top=wares)
    m.block(0, -5, 3, 30, 9, 6.5, wood, top=produce)
    # Crates & barrels around perimeter
    for cx, cy in [(-24, 11), (-24, 3), (24, 11)]:
        m.block(cx, cy, 3, 5.5, 5.5, 5.5, cr)
    barrel(m, 24, 2, 3, 3.4, 7.5)
    add_flag(m, 0, 0, 47.5, 'c97349', height=12, w=9.5, h=5.5, motif='scales')
    return m


def build_spaInn():
    """Cozy hot-spring ryokan inn with indigo roof, noren doorway, lanterns & steaming outdoor bath."""
    m = Model()
    stone = surface('stone', 'c7b89c')
    indigo = surface('roof', '4e5c82')
    cedar = surface('wood', '7d5637')

    m.block(0, 0, 0, 58, 44, 3, stone, top=surface('stone', 'dad0b8'))
    # Two-story cedar-and-plaster hot-spring inn (shifted slightly left to frame the outdoor tub)
    front = facade('cedar', 'f1e3c4', stories=2, door='noren', win_style='shoji',
                   win_count=2, seed=1051)
    side = facade('cedar', 'eadbb9', stories=2, door=None, win_style='shoji',
                  win_count=2, seed=1052)
    m.block(-6, -2, 3, 42, 34, 32, front, side, side)
    # Deep indigo tiled gable roof + raised steam-vent cupola
    m.roof(-6, -2, 35, 38, 47, 17, indigo, gable('f1e3c4', '6d4b30', 'round'),
           gable('f1e3c4', '6d4b30', 'round'), across=True)
    vent = facade('cedar', 'f6e8c8', stories=1, door=None, win_style='shoji', win_count=2, seed=1053)
    m.block(-6, -2, 48, 20, 8, 5.5, vent, cedar)
    m.roof(-6, -2, 53.5, 11, 24, 5, indigo, cedar, across=True)
    # Entrance overhang & glowing paper lanterns + onsen sign
    add_awning(m, -6, 15, 19, 18, 6.5, 3, '48597d', '3c4a69', posts=True)
    for lx in (-13, 1):
        add_lantern(m, lx, 20.5, 13)
    sign = sign_tex('onsen', '48597d', 'f8e3a0')
    m.block(-26, 18, 24, 1.2, 8, 1.4, cedar)
    m.block(-26, 20, 14, 1.2, 7.5, 8.5, cedar, sign)
    # Attached mossy stone outdoor hot-spring tub (露天風呂) on right side!
    add_pool(m, 18, 8, 3, 10.5, 10.5)
    # Wooden bamboo privacy screen framing the bath
    m.block(27, 4, 3, 1.8, 18, 12, cedar)
    m.block(19, -5, 3, 16, 1.8, 12, cedar)
    for gx, gy in [(-25, 12), (24, 19), (-24, -17)]:
        add_flower_bed(m, gx, gy, 5.0, z=3, palette=('f4bcc8', 'fff0d4', '7b9652'))
    return m


def build_theater():
    """Grand crimson-and-plum playhouse with domed cupola, columned marquee & lyre crest."""
    m = Model()
    marble = surface('marble', 'eee1c6')
    stone = surface('stone', 'cabba0')
    crimson = surface('roof', '8e4252')
    plum = surface('roof', '6e4d7a')
    gold = surface('plain', 'e4b856')

    m.block(0, 0, 0, 56, 44, 3.5, stone, top=marble)
    # Main grand theater auditorium
    front = facade('marble', 'f2e5cb', stories=2, door='marquee', win_style='arched',
                   win_count=2, crest='lyre', seed=1061)
    side = facade('marble', 'eadbc0', stories=2, door=None, win_style='arched',
                  win_count=3, seed=1062)
    m.block(0, -1, 3.5, 48, 34, 32, front, side, side)
    # Rich crimson hipped roof crowned by plum-and-gold domed stage cupola!
    add_hip_roof(m, 0, -1, 35.5, 52, 38, 15, crimson, ridge_w=28, ridge_d=14)
    m.drum(0, -1, 49, 11.5, 11.0, 7, marble, 12)
    m.drum(0, -1, 55.5, 12.0, 12.0, 1.6, gold, 12)
    add_dome(m, 0, -1, 57, 11.5, 11.5, 11, plum, rings=5, sides=12)
    m.drum(0, -1, 67.5, 1.6, 0.4, 4.5, gold, 8)
    # Projecting classical columned marquee portico in front (+Y)
    m.block(0, 19.5, 3.5, 26, 7, 2.5, marble)
    for px in (-11, -5, 5, 11):
        m.drum(px, 21, 6, 1.6, 1.5, 17, marble, 8)
    m.block(0, 19.5, 23, 28, 8, 3.2, crimson, top=gold)
    m.roof(0, 19.5, 26.2, 28, 9, 8.5, crimson, gable('f4e7cd', '9d7c46', 'round', crest='lyre'))
    # Warm marquee lights & playbill posters
    for lx in (-12, 0, 12):
        add_lantern(m, lx, 23.5, 19)
    banner = banner_tex('963d4d', 'star')
    for bx in (-17, 17):
        m.face([(bx - 3, 16.5, 24), (bx + 3, 16.5, 24),
                (bx + 3, 16.5, 11), (bx - 3, 16.5, 11)], banner)
    add_steps(m, 0, 23.5, 18, 2, marble)
    for gx, gy in [(-24, 18), (24, 18)]:
        add_flower_bed(m, gx, gy, 5.0, z=3.5, palette=('e28296', 'f5d97e', '7b954e'))
    return m


# ===========================================================================
# GROUP 4: 3 RESIDENCE PATTERNS (住居) + 4 CORE FACILITY VARIANTS
# ===========================================================================

def build_house_cottage():
    """Small cozy stone-and-plaster cottage (小住宅・切妻コテージ)."""
    m = Model()
    stone = surface('stone', 'cabaa0')
    terra = surface('roof', 'c5724c')
    wood = surface('wood', '845e3d')

    m.block(0, 0, 0, 42, 34, 2.5, stone)
    front = facade('timber', 'f0e1c2', stories=1, door='arched', win_style='mullion',
                   win_count=2, shutter='6d8858', flowers=True, seed=1101)
    side = facade('timber', 'e9d9b8', stories=1, door=None, win_style='mullion',
                  win_count=1, shutter='6d8858', ivy=True, seed=1102)
    m.block(0, 0, 2.5, 36, 28, 20, front, side, side)
    m.roof(0, 0, 22.5, 33, 41, 16, terra, gable('f0e1c2', '735135', 'round'),
           gable('f0e1c2', '735135', 'round'), across=True)
    add_chimney(m, 12, -8, 25, 5.5, 5.5, 14, 'stone', 'bfb095', smoke=True)
    add_steps(m, 0, 15.5, 10, 2, stone)
    # Charming low wooden front garden fence
    for fx in (-18, -11, 11, 18):
        m.block(fx, 19, 2.5, 1.5, 1.5, 5.5, wood)
    m.block(-14.5, 19, 5.5, 8.5, 1.1, 1.3, wood)
    m.block(14.5, 19, 5.5, 8.5, 1.1, 1.3, wood)
    for gx, gy in [(-16, 17), (16, 17), (-18, -12)]:
        add_flower_bed(m, gx, gy, 4.6, z=2.5, palette=('e896a4', 'f5d97e', '799450'))
    return m


def build_house_townhouse():
    """Tall narrow two-story jettied half-timbered townhouse (中住宅・二階建て町家)."""
    m = Model()
    stone = surface('stone', 'c7b79a')
    sage = surface('roof', '698261')
    wood = surface('wood', '7a5637')

    m.block(0, 0, 0, 42, 36, 3, stone)
    # Ground floor (stone & timber)
    g_front = facade('stone', 'dcd0b4', stories=1, door='arched', win_style='mullion',
                     win_count=2, shutter='5b7755', seed=1111)
    g_side = facade('stone', 'd4c6a8', stories=1, door=None, win_style='mullion',
                    win_count=2, seed=1112)
    m.block(0, 0, 3, 36, 30, 16, g_front, g_side, g_side)
    # Slightly jettied (overhanging) half-timbered 2nd story
    u_front = facade('timber', 'f2e4c6', stories=1, door=None, win_style='mullion',
                     win_count=2, shutter='5b7755', flowers=True, seed=1113)
    u_side = facade('timber', 'ebdcc0', stories=1, door=None, win_style='mullion',
                    win_count=2, shutter='5b7755', seed=1114)
    m.block(0, 0, 19, 39, 33, 16, u_front, u_side, u_side)
    # Steep gabled sage-green roof + dormer + brick chimney
    m.roof(0, 0, 35, 44, 38, 20, sage, gable('f2e4c6', '725034', 'arched'),
           gable('f2e4c6', '725034', 'round'))
    add_chimney(m, -14, -9, 37, 5.5, 5.5, 16, 'brick', 'b46c50', smoke=True)
    add_steps(m, 0, 17, 11, 2, stone)
    add_lantern(m, 8, 16.5, 14)
    for gx, gy in [(-18, 16), (18, 16)]:
        garden(m, gx, gy, 4.8)
    return m


def build_house_manor():
    """Large L-shaped stone-and-timber manor house (大住宅・L字屋敷)."""
    m = Model()
    stone = surface('stone', 'ccbba0')
    amber = surface('roof', 'be8446')
    wood = surface('wood', '7c5738')

    m.block(0, 0, 0, 56, 44, 3.5, stone, top=surface('stone', 'ddd0b4'))
    # Main broad two-story wing
    front = facade('timber', 'f2e4c5', stories=2, door='double', win_style='arched',
                   win_count=3, shutter='5a7284', flowers=True, seed=1121)
    side = facade('timber', 'eadbb9', stories=2, door=None, win_style='arched',
                  win_count=2, shutter='5a7284', ivy=True, seed=1122)
    m.block(0, -5, 3.5, 50, 28, 30, front, side, side)
    m.roof(0, -5, 33.5, 33, 55, 17, amber, gable('f2e4c5', '725034', 'round'),
           gable('f2e4c5', '725034', 'round'), across=True)
    # Projecting front-left cross-gabled wing (forming classic L-plan)
    wing_f = facade('timber', 'f5e8cc', stories=2, door=None, win_style='arched',
                    win_count=1, shutter='5a7284', flowers=True, seed=1123)
    m.block(-14, 10, 3.5, 22, 18, 28, wing_f, side, side)
    m.roof(-14, 10, 31.5, 25, 22, 15, amber, gable('f5e8cc', '725034', 'arched'),
           gable('f5e8cc', '725034', 'round'))
    # Covered entrance porch nestled in the L-angle
    add_awning(m, 9, 9, 17, 16, 7.5, 3.5, '5c7487', 'f4ead2', posts=True)
    add_steps(m, 9, 12, 12, 2, stone)
    add_chimney(m, 18, -14, 34, 6.5, 6.5, 18, 'stone', 'c4b598', smoke=True)
    for gx, gy in [(21, 16), (-23, 19), (24, -17)]:
        add_flower_bed(m, gx, gy, 5.4, z=3.5, palette=('e796a8', 'f4d77a', '8ba85c'))
    return m


def build_shop_corner():
    """Two-story corner merchant shop with wrap-around awning & attic hoist (角店・二階建て商店)."""
    m = Model()
    stone = surface('stone', 'ccbba0')
    olive = surface('roof', '6c8258')
    wood = surface('wood', '825b3a')
    cr = crate_tex()
    wares = stall_goods_tex('produce')

    m.block(0, 0, 0, 52, 42, 3, stone)
    front = facade('timber', 'f0e1c2', stories=2, door='arched', win_style='display',
                   win_count=2, shutter='657c52', flowers=True, seed=1131)
    side = facade('timber', 'e9d9b8', stories=2, door='arched', win_style='mullion',
                  win_count=2, shutter='657c52', seed=1132)
    m.block(0, 0, 3, 44, 34, 32, front, side, side)
    m.roof(0, 0, 35, 49, 39, 19, olive, gable('f0e1c2', '704e32', 'arched'),
           gable('f0e1c2', '704e32', 'round'))
    # Attic hoist beam protruding from gable
    m.block(0, 21, 45, 2.2, 8, 2.2, wood)
    # Front awning + side stall awning
    add_awning(m, 0, 17, 18.5, 42, 7.5, 3.8, '728b5a', 'f7eed7', posts=True)
    # Side display counter & cargo crates
    m.block(-13, 21, 3, 14, 6, 6, wood, top=wares)
    m.block(16, 21, 3, 6.5, 6.5, 6.5, cr)
    barrel(m, 25, 9, 3, 3.6, 8)
    barrel(m, 25, 1, 3, 3.4, 7.5)
    add_steps(m, 2, 18.5, 10, 2, stone)
    return m


def build_inn_lodge():
    """Broad timber-and-stone roadside lodge inn with upper balcony & warm lanterns (ロッジ宿屋)."""
    m = Model()
    stone = surface('stone', 'c7b79a')
    red = surface('roof', 'b35a4b')
    wood = surface('wood', '845b3a')
    dark = surface('wood', '66452b')

    m.block(0, 0, 0, 58, 44, 3.5, stone)
    front = facade('timber', 'f2e3c4', stories=2, door='double', win_style='mullion',
                   win_count=3, shutter='a6564a', flowers=True, seed=1141)
    side = facade('timber', 'eadab9', stories=2, door=None, win_style='mullion',
                  win_count=2, shutter='a6564a', ivy=True, seed=1142)
    m.block(0, -1, 3.5, 52, 36, 33, front, side, side)
    m.roof(0, -1, 36.5, 42, 58, 19, red, gable('f2e3c4', '704d31', 'round'),
           gable('f2e3c4', '704d31', 'round'), across=True)
    # Second-floor timber veranda balcony along the front
    m.block(0, 19.5, 19, 44, 6.5, 2.2, dark)
    m.block(0, 22.2, 21.2, 44, 1.4, 4.5, wood)
    for px in (-20, -7, 7, 20):
        m.block(px, 22, 3.5, 2.2, 2.2, 26, dark)
    # Twin dormers & big stone hearth chimney
    for dx in (-13, 13):
        dorm = facade('timber', 'f2e3c4', stories=1, door=None, win_style='mullion', win_count=1, seed=1143)
        m.block(dx, 9, 41, 10, 8, 6.5, dorm, wood)
        m.roof(dx, 9, 47.5, 13, 10, 6.5, red, wood)
    add_chimney(m, 21, -12, 37, 7.5, 7.5, 18, 'stone', 'bcb097', smoke=True)
    # Hanging lodge sign & porch lanterns
    sign = sign_tex('lodge', '8d483e', 'f7df94')
    m.block(-26, 20, 24, 1.2, 9, 1.5, wood)
    m.block(-26, 22, 13.5, 1.2, 7.5, 9, wood, sign)
    for lx in (-12, 12):
        add_lantern(m, lx, 22.8, 15.5)
    add_steps(m, 0, 19, 14, 2, stone)
    for gx, gy in [(-25, 15), (25, 15)]:
        garden(m, gx, gy, 5.2)
    return m


def build_forge_workshop():
    """Sunlit craft & timber/stone workshop with clerestory roof, kiln & lumber yard (木工・石工工房)."""
    m = Model()
    stone = surface('stone', 'c2b49a')
    slate = surface('roof', '607282')
    wood = surface('wood', '946a44')
    dark = surface('wood', '6e4d30')
    cr = crate_tex()

    m.block(0, 0, 0, 56, 42, 3, stone)
    front = facade('stone', 'd5c7ab', stories=1, door='double', win_style='mullion',
                   win_count=2, seed=1151)
    side = facade('timber', 'eadbc0', stories=1, door=None, win_style='mullion',
                  win_count=2, seed=1152)
    m.block(-5, 0, 3, 42, 34, 25, front, side, side)
    m.roof(-5, 0, 28, 39, 47, 17, slate, gable('eadbc0', '6f4d31', 'round'),
           gable('eadbc0', '6f4d31', 'round'), across=True)
    # Clerestory skylight ridge for sunlit crafting
    sky = facade('timber', 'f5e7c9', stories=1, door=None, win_style='mullion', win_count=2, seed=1153)
    m.block(-5, 0, 41, 24, 8, 5.5, sky, dark)
    m.roof(-5, 0, 46.5, 11, 28, 4.5, slate, dark, across=True)
    # Brick kiln chimney with smoke
    add_chimney(m, -19, -11, 30, 7, 7, 22, 'brick', 'b4694c', smoke=True)
    # Open covered timber workbench & stacked lumber/stone blocks on right (+X)
    for py in (-11, 11):
        m.block(24, py, 3, 2.2, 2.2, 16, dark)
    m.face([(16, -13, 21), (16, 13, 21), (26, 13, 17), (26, -13, 17)], slate)
    # Stacked timber planks & carved stone blocks under shed
    for lz in (3, 5.5, 8):
        m.block(21, -4, lz, 7, 12, 2.0, wood)
    m.block(21, 8, 3, 7, 7, 6, surface('marble', 'ded2b7'))
    # Front workbench & crates
    m.block(-16, 20, 3, 11, 5.5, 5.5, wood)
    m.block(9, 20, 3, 6, 6, 6, cr)
    add_steps(m, -5, 18.5, 12, 2, stone)
    return m


def build_tavern_hall():
    """Lively two-story L-wing tavern hall with beer-garden awning, barrels & mug sign (大酒場)."""
    m = Model()
    stone = surface('stone', 'c7b79a')
    wine = surface('roof', '9a4e54')
    wood = surface('wood', '7e5838')
    dark = surface('wood', '5f4128')

    m.block(0, 0, 0, 56, 44, 3.5, stone)
    front = facade('timber', 'f0e0bf', stories=2, door='double', win_style='mullion',
                   win_count=3, shutter='94494f', seed=1161)
    side = facade('timber', 'e9d8b6', stories=2, door=None, win_style='mullion',
                  win_count=2, shutter='94494f', ivy=True, seed=1162)
    m.block(-3, -3, 3.5, 48, 32, 31, front, side, side)
    m.roof(-3, -3, 34.5, 37, 53, 18, wine, gable('f0e0bf', '6d4b2f', 'round'),
           gable('f0e0bf', '6d4b2f', 'round'), across=True)
    # Projecting side taproom wing on right
    wing_f = facade('timber', 'f2e3c3', stories=1, door=None, win_style='mullion',
                    win_count=1, shutter='94494f', seed=1163)
    m.block(17, 10, 3.5, 16, 16, 20, wing_f, side, side)
    m.roof(17, 10, 23.5, 19, 19, 11, wine, gable('f2e3c3', '6d4b2f', 'round'))
    # Covered outdoor beer-terrace awning & wooden tables/barrels
    add_awning(m, -10, 13, 18.5, 28, 9, 4, '9c4c52', 'f5ead0', posts=True)
    m.block(-13, 18, 3.5, 13, 5, 5.5, wood)
    m.block(-13, 21.5, 3.5, 12, 2.2, 3.2, dark)
    for bx, by in [(-23, 16), (-23, 9), (7, 19), (25, 14)]:
        barrel(m, bx, by, 3.5, 3.6, 8)
    # Hanging golden tankard sign & chimney
    sign = sign_tex('mug', '7d3840', 'f8e298')
    m.block(-26, 18, 25, 1.2, 9, 1.5, wood)
    m.block(-26, 20, 14.5, 1.2, 7.5, 9, wood, sign)
    add_chimney(m, -18, -14, 35, 6.5, 6.5, 17, 'brick', 'ae6449', smoke=True)
    add_lantern(m, 2, 18, 14)
    return m


# Registry of all procedural high-res models managed by this module
BUILDERS = {
    # Upgraded 8 landmarks
    'castle': build_castle,
    'cathedral': build_cathedral,
    'academy': build_academy,
    'observatory': build_observatory,
    'manufactory': build_manufactory,
    'memorial': build_memorial,
    'baths': build_baths,
    'exchange': build_exchange,
    # Upgraded defense (4) + training hall (1)
    'school': build_school,
    'bow': build_bow,
    'watch': build_watch,
    'magic': build_magic,
    'wall': build_wall,
    # New 8 commercial facilities
    'florist': build_florist,
    'cafe': build_cafe,
    'boutique': build_boutique,
    'souvenir': build_souvenir,
    'guide': build_guide,
    'market': build_market,
    'spaInn': build_spaInn,
    'theater': build_theater,
    # New 3 residences (住居) + 4 facility variants
    'house_cottage': build_house_cottage,
    'house_townhouse': build_house_townhouse,
    'house_manor': build_house_manor,
    'shop_corner': build_shop_corner,
    'inn_lodge': build_inn_lodge,
    'forge_workshop': build_forge_workshop,
    'tavern_hall': build_tavern_hall,
}

# New building types that also export watercolor scenery_<name>.webp stamps
WATERCOLOR_NEW = (
    'florist', 'cafe', 'boutique', 'souvenir', 'guide', 'market', 'spaInn', 'theater',
    'house_cottage', 'house_townhouse', 'house_manor',
    'shop_corner', 'inn_lodge', 'forge_workshop', 'tavern_hall',
)


def watercolor_stamp(model):
    """Render step-0 canonical 3/4 view with a gentle watercolor contact wash."""
    art = model.render(0)
    # Add a very soft warm sepia shadow halo under the base matching scenery_*.webp
    alpha = np.asarray(art.getchannel('A'), dtype=float)
    ys, xs = np.where(alpha > 40)
    if len(ys):
        shadow = Image.new('RGBA', art.size, (0, 0, 0, 0))
        pen = ImageDraw.Draw(shadow)
        cx = int(np.mean(xs))
        by = int(np.percentile(ys, 94))
        rx = max(24, int((xs.max() - xs.min()) * 0.44))
        ry = max(12, int(rx * 0.36))
        for scale, a in ((1.04, 24), (0.86, 26), (0.64, 22)):
            pen.ellipse((cx - rx * scale, by - ry * scale,
                         cx + rx * scale, by + ry * scale), fill=(76, 63, 46, a))
        s_arr = np.array(shadow, dtype=float)
        s_arr[:, :, 3] = gaussian_filter(s_arr[:, :, 3], 3.2)
        out = Image.fromarray(np.clip(s_arr, 0, 255).astype(np.uint8))
        out.alpha_composite(art)
        return out
    return art
