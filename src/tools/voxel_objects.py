"""High-resolution procedural watercolor voxel objects for Komorebi Guild.

Provides reusable 16-angle turntable and watercolor stamp generators for:
  - Town upgrades: farm, bench, lamp (harmonized with building_models.py)
  - Trees (multiple species & sizes): oak_small, oak_large, pine, pine_tall, birch, autumn
  - Forests (multi-tree clusters): grove, broadleaf, dense, pine
  - Mountains (terraced watercolor voxel landforms): hill, peak, alpine, range
  - Rocks: small, boulder, crag
  - Caves (readable dungeon entrances): entrance, mine, ruin
  - Bridges, rivers, ponds & roadside landmarks: bridge_wood, bridge_stone,
    river_segment, river_bend, pond, ruin_arch, signpost, camp

All models share the exact ground pivot (0, 0, 0) -> (69, 116) and orthographic
projection of town_architecture.Model so every object rotates cleanly across
all 16 turntable views and harmonizes with the hand-painted watercolor world.
"""
from functools import lru_cache
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
from scipy.ndimage import gaussian_filter

from building_models import apply_watercolor, surface, watercolor_stamp
from town_architecture import GAME, Model, TRI, UV, barrel, garden, pigment


def _rgb(hex_color):
    return tuple(bytes.fromhex(hex_color.lstrip('#')))


@lru_cache(None)
def nat_surface(kind, color, seed=0):
    """Natural watercolor textures tuned to match town_terrain and scenery paintings."""
    if kind in ('roof', 'stone', 'wood', 'plain', 'brick', 'marble', 'water', 'soil', 'plaster'):
        return surface(kind, color)
    base = np.array(_rgb(color), dtype=float)
    hseed = (int(color.lstrip('#'), 16) ^ (seed * 2654435761)
             ^ sum(ord(c) * (i + 1) for i, c in enumerate(kind))) & 0xFFFFFFFF
    rng = np.random.default_rng(hseed)
    size = (168, 96)
    im = Image.new('RGB', size, tuple(base.astype(int)))
    pen = ImageDraw.Draw(im, 'RGBA')

    def wash(v, a=255, shift=(0, 0, 0)):
        c = np.clip(base * v + np.array(shift), 0, 255).astype(int)
        return (int(c[0]), int(c[1]), int(c[2]), a)

    if kind == 'rock':
        # Layered sedimentary/chiseled voxel strata with warm crevices
        for _ in range(42):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            rx, ry = rng.uniform(10, 32), rng.uniform(4, 13)
            v = rng.uniform(0.84, 1.14)
            pen.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=wash(v, 180))
        for y in range(6, size[1], 14):
            jitter = int(rng.integers(-2, 3))
            pen.line([(0, y + jitter), (size[0], y - jitter)], fill=wash(0.72, 160), width=2)
            pen.line([(0, y + jitter + 2), (size[0], y - jitter + 2)], fill=wash(1.13, 140), width=1)
        for _ in range(28):
            x0, y0 = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            pen.line([(x0, y0), (x0 + rng.uniform(-12, 12), y0 + rng.uniform(4, 14))],
                     fill=wash(0.66, 135), width=1)
    elif kind == 'grass':
        # Soft meadow wash with tiny blade flecks matching town_terrain_00.webp
        for _ in range(55):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            r = rng.uniform(8, 24)
            v = rng.uniform(0.90, 1.10)
            pen.ellipse((cx - r, cy - r * 0.7, cx + r, cy + r * 0.7), fill=wash(v, 120))
        for _ in range(95):
            x, y = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            v = rng.uniform(0.80, 1.16)
            pen.line([(x, y), (x + rng.uniform(-2, 2), y - rng.uniform(3, 7))], fill=wash(v, 180), width=1)
    elif kind == 'snow':
        # Warm cream-to-ice-blue watercolor snow with soft drift shadows
        for _ in range(36):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            rx, ry = rng.uniform(14, 34), rng.uniform(6, 16)
            v = rng.uniform(0.95, 1.04)
            shift = (-6, -2, 6) if rng.random() < 0.45 else (4, 3, -2)
            pen.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=wash(v, 140, shift))
    elif kind == 'bark':
        # Vertical fibrous wood bark ridges
        for x in range(0, size[0], 6):
            v = rng.uniform(0.80, 1.16)
            pen.rectangle((x, 0, x + 5, size[1]), fill=wash(v))
            pen.line([(x, 0), (x, size[1])], fill=wash(0.68, 170), width=1)
        for _ in range(25):
            x, y = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            pen.line([(x, y), (x + rng.uniform(-2, 2), y + rng.uniform(12, 32))], fill=wash(0.60, 160), width=2)
    elif kind == 'birch':
        # Pale birch bark with characteristic horizontal charcoal lenticels
        for _ in range(24):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            r = rng.uniform(10, 26)
            pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill=wash(rng.uniform(0.94, 1.04), 120))
        for _ in range(52):
            x, y = rng.uniform(0, size[0] - 18), rng.uniform(2, size[1] - 4)
            w = rng.uniform(8, 22)
            h = rng.uniform(1.5, 3.2)
            pen.line([(x, y), (x + w, y + rng.uniform(-1, 1))], fill=(88, 78, 68, 195), width=max(1, int(h)))
    elif kind == 'stream':
        # Clear watercolor stream matching the town river palette
        for _ in range(30):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            rx, ry = rng.uniform(16, 42), rng.uniform(5, 14)
            v = rng.uniform(0.88, 1.12)
            pen.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=wash(v, 150))
        for _ in range(22):
            x, y = rng.uniform(6, size[0] - 28), rng.uniform(6, size[1] - 6)
            w = rng.uniform(14, 34)
            pen.arc((x, y - 4, x + w, y + 6), 190, 350, fill=(238, 250, 248, 185), width=2)
    elif kind == 'cave_dark':
        # Deep warm-sepia shadow interior with top-to-bottom depth vignette
        for y in range(size[1]):
            t = y / max(1, size[1] - 1)
            f = 0.65 + 0.45 * t
            pen.line([(0, y), (size[0], y)], fill=wash(f))
        for _ in range(18):
            cx, cy = rng.uniform(0, size[0]), rng.uniform(0, size[1])
            r = rng.uniform(10, 26)
            pen.ellipse((cx - r, cy - r, cx + r, cy + r), fill=wash(rng.uniform(0.70, 1.05), 110))
    elif kind == 'canvas':
        # Woven tent cloth with subtle cream seams
        for x in range(0, size[0], 18):
            pen.line([(x, 0), (x, size[1])], fill=wash(0.84, 140), width=2)
            pen.line([(x + 2, 0), (x + 2, size[1])], fill=wash(1.08, 110), width=1)
    elif kind == 'crystal':
        # Faceted translucent glowing crystal mineral
        for i in range(0, size[0], 22):
            pen.polygon([(i, size[1]), (i + 11, 0), (i + 22, size[1])], fill=wash(1.12, 210))
            pen.line([(i + 11, 0), (i + 11, size[1])], fill=(235, 252, 255, 190), width=2)
    elif kind == 'fire':
        # Warm glowing embers & flame wash
        for y in range(size[1]):
            t = y / size[1]
            c = (255, int(232 - 110 * t), int(128 - 90 * t), 245)
            pen.line([(0, y), (size[0], y)], fill=c)
    return apply_watercolor(im, hseed, 0.05)


@lru_cache(None)
def foliage_brushes(palette='oak'):
    """Extract painted watercolor leaf sprays from scenery_tree/cypress and recolor gently."""
    cypress_src = palette in ('pine', 'pine_dark', 'cypress')
    src_path = GAME / 'assets' / ('scenery_cypress.webp' if cypress_src else 'scenery_tree.webp')
    source = Image.open(src_path).convert('RGBA')
    source = source.crop(source.getbbox()).resize((160, 180), Image.Resampling.LANCZOS)

    palettes = {
        'oak': None,
        'deep': ('#2e4427', '#c2ce7e', '#617a45'),
        'pine': ('#2b4336', '#b7cca1', '#53765a'),
        'pine_dark': ('#21362c', '#9eb88e', '#40614b'),
        'birch': ('#3b5422', '#e4ee92', '#8aad49'),
        'autumn': ('#6a3225', '#f7da8a', '#cf7b45'),
        'blossom': ('#7e5d61', '#ffefdc', '#daa5ac'),
        'moss': ('#3a4d26', '#cbd684', '#7a944a'),
    }
    stops = palettes.get(palette)
    if stops is not None:
        lo, hi, mid = stops
        tinted = ImageOps.colorize(ImageOps.grayscale(source), lo, hi, mid=mid)
        tinted.putalpha(source.getchannel('A'))
        source = tinted

    rng = np.random.default_rng(sum(ord(c) * (i + 7) for i, c in enumerate(palette)))
    brushes = []
    for i in range(6):
        if cypress_src:
            brush = source.crop((48 + i % 3 * 5, 3 + i % 2 * 6, 106 + i % 3 * 5, 94 + i % 2 * 6))
        else:
            x, y = [(8, 33), (45, 6), (87, 20), (83, 48), (29, 36), (43, 48)][i]
            brush = source.crop((x, y, x + 54, y + 46))
        w, h = brush.size
        yy, xx = np.mgrid[0:h, 0:w]
        u, v = (xx + 0.5 - w / 2) / (w / 2), (yy + 0.5 - h / 2) / (h / 2)
        theta = np.arctan2(v, u)
        edge = 0.92 + 0.055 * np.sin(theta * 9 + i * 2) + 0.045 * np.cos(theta * 14 - i)
        mask = np.uint8(np.clip((edge - np.hypot(u, v)) * 5 + rng.uniform(-0.22, 0.22, (h, w)), 0, 1) * 255)
        brush.putalpha(ImageChops.multiply(brush.getchannel('A'), Image.fromarray(mask)))
        brushes.append(brush)
    return tuple(brushes)


@lru_cache(None)
def _lily_pad_tex():
    im = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.pieslice((4, 4, 44, 44), 25, 345, fill=(96, 136, 72, 245), outline=(66, 96, 48, 255), width=2)
    d.line([(24, 24), (10, 18)], fill=(124, 162, 92, 200), width=1)
    d.line([(24, 24), (20, 38)], fill=(124, 162, 92, 200), width=1)
    # Tiny pink lotus blossom
    for a in range(6):
        ang = a * math.tau / 6
        px, py = 24 + 5 * math.cos(ang), 24 + 5 * math.sin(ang)
        d.ellipse((px - 3, py - 3, px + 3, py + 3), fill=(244, 202, 212, 245))
    d.ellipse((21, 21, 27, 27), fill=(248, 224, 130, 255))
    return im


@lru_cache(None)
def _crop_tuft_tex(kind='greens'):
    im = Image.new('RGBA', (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if kind == 'greens':
        leaves = [(-12, -4, '#6d9444'), (12, -4, '#79a14c'), (-7, -11, '#8eb456'),
                  (7, -11, '#84aa50'), (0, -14, '#a2c462'), (0, -5, '#61883c')]
        for dx, dy, col in leaves:
            d.ellipse((24 + dx - 8, 34 + dy - 6, 24 + dx + 8, 34 + dy + 6), fill=col, outline='#4c6b2d', width=1)
    elif kind == 'wheat':
        for dx, h, tilt in [(-10, 22, -4), (-5, 27, -2), (0, 29, 0), (5, 26, 2), (10, 21, 4)]:
            d.line([(24 + dx, 42), (24 + dx + tilt, 42 - h)], fill='#9aa252', width=2)
            d.ellipse((24 + dx + tilt - 3, 42 - h - 7, 24 + dx + tilt + 3, 42 - h + 2),
                      fill='#e2c168', outline='#b69142', width=1)
    else:  # root / carrot / turnip
        d.ellipse((15, 28, 33, 42), fill='#df8a44', outline='#a65f2b', width=1)
        for dx, dy in [(-9, -12), (-3, -16), (3, -16), (9, -12)]:
            d.line([(24, 30), (24 + dx, 30 + dy)], fill='#6e9644', width=3)
            d.ellipse((24 + dx - 4, 30 + dy - 4, 24 + dx + 4, 30 + dy + 4), fill='#89b252')
    return im


class VoxelModel(Model):
    """Extended Model with organic voxel strata, 3D tubes, and depth-tested watercolor sprays."""

    def __init__(self):
        super().__init__()
        self.sprays = []  # (x, y, z, Image, z_radius, depth_bias)

    def add_spray(self, x, y, z, img, z_radius=4.0, depth_bias=0.0):
        self.sprays.append((float(x), float(y), float(z), img, float(z_radius), float(depth_bias)))

    def voxel_box(self, x, y, z, w, d, h, front, side=None, back=None, top=None, angle=0.0):
        """Axis-aligned or yaw-rotated rectangular voxel prism."""
        side = front if side is None else side
        back = side if back is None else back
        top = side if top is None else top
        ca, sa = math.cos(angle), math.sin(angle)
        local = [(-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2)]
        edge = [(x + ca * lx - sa * ly, y + sa * lx + ca * ly) for lx, ly in local]
        for i, tex in enumerate((front, side, back, side)):
            a, b = edge[i], edge[(i + 1) % 4]
            ex, ey = b[0] - a[0], b[1] - a[1]
            length = max(1e-6, math.hypot(ex, ey))
            nx, ny = ey / length, -ex / length
            shade = 0.87 + 0.14 * (ny * 0.72 - nx * 0.58)
            self.face([(*a, z + h), (*b, z + h), (*b, z), (*a, z)], tex, tint=shade)
        self.face([(*p, z + h) for p in edge], top, tint=1.03)

    def voxel_prism(self, x, y, z, rx, ry, h, side_tex, top_tex=None, n=8,
                    taper=0.92, twist=0.0, seed=0, irreg=0.14, flat_top=True):
        """Irregular organic polygonal voxel layer for boulders, cliffs, hills and peaks."""
        top_tex = side_tex if top_tex is None else top_tex
        rng = np.random.default_rng(seed)
        angles = np.arange(n) * math.tau / n + twist
        radii = 1.0 + rng.uniform(-irreg, irreg, n)
        bot = [(x + math.cos(a) * rx * r, y + math.sin(a) * ry * r) for a, r in zip(angles, radii)]
        top = [(x + math.cos(a) * rx * r * taper, y + math.sin(a) * ry * r * taper) for a, r in zip(angles, radii)]
        for i in range(n):
            a, b = bot[i], bot[(i + 1) % n]
            ta, tb = top[i], top[(i + 1) % n]
            ex, ey = b[0] - a[0], b[1] - a[1]
            length = max(1e-6, math.hypot(ex, ey))
            nx, ny = ey / length, -ex / length
            shade = 0.84 + 0.17 * (ny * 0.70 - nx * 0.60)
            u0 = (i * 2 % n) / n
            u1 = u0 + 2 / n
            self.face([(*ta, z + h), (*tb, z + h), (*b, z), (*a, z)],
                      side_tex, ((u0, 0), (u1, 0), (u1, 1), (u0, 1)), tint=shade)
        if flat_top and taper > 0.05:
            cx = sum(p[0] for p in top) / n
            cy = sum(p[1] for p in top) / n
            for i in range(n):
                ta, tb = top[i], top[(i + 1) % n]
                uv_a = (0.5 + 0.45 * math.cos(angles[i]), 0.5 + 0.45 * math.sin(angles[i]))
                uv_b = (0.5 + 0.45 * math.cos(angles[(i + 1) % n]), 0.5 + 0.45 * math.sin(angles[(i + 1) % n]))
                self.face([(cx, cy, z + h), (*ta, z + h), (*tb, z + h)],
                          top_tex, ((0.5, 0.5), uv_a, uv_b), tint=1.04)

    def terraced_mound(self, x, y, z, rx, ry, h, layers, side_tex, top_tex,
                       cap_tex=None, cap_start=0.68, seed=0, irreg=0.15, n=10,
                       power=0.82, peak_dx=0.0, peak_dy=0.0):
        """Stack stepped watercolor voxel strata to form hills, crags, and alpine mountains."""
        dz = h / layers
        for i in range(layers):
            t0 = i / layers
            t1 = (i + 1) / layers
            f0 = max(0.08, (1.0 - t0 * 0.92) ** power)
            f1 = max(0.05, (1.0 - t1 * 0.92) ** power)
            taper = min(0.96, f1 / f0 * 1.04) if i < layers - 1 else 0.42
            cx = x + peak_dx * t0
            cy = y + peak_dy * t0
            is_cap = cap_tex is not None and t0 >= cap_start
            st = cap_tex if is_cap else side_tex
            tt = cap_tex if (cap_tex is not None and t1 >= cap_start) else top_tex
            self.voxel_prism(
                cx, cy, z + i * dz,
                rx * f0, ry * f0, dz + 0.4,
                st, tt, n=n, taper=taper,
                twist=i * 0.24 + (seed % 7) * 0.3,
                seed=seed + i * 31, irreg=irreg,
            )

    def tube(self, p0, p1, r0, r1, tex, sides=7, cap=False):
        """Tapered 3D polygonal tube between two arbitrary 3D points (trunks, branches, roots)."""
        p0 = np.asarray(p0, float)
        p1 = np.asarray(p1, float)
        axis = p1 - p0
        length = float(np.linalg.norm(axis))
        if length < 1e-4:
            return
        w = axis / length
        ref = np.array([1.0, 0.0, 0.0]) if abs(w[2]) > 0.92 else np.array([0.0, 0.0, 1.0])
        u = np.cross(ref, w)
        u /= np.linalg.norm(u)
        v = np.cross(w, u)
        angles = np.arange(sides + 1) * math.tau / sides
        ring0 = [p0 + r0 * (math.cos(a) * u + math.sin(a) * v) for a in angles]
        ring1 = [p1 + r1 * (math.cos(a) * u + math.sin(a) * v) for a in angles]
        for i in range(sides):
            nrm = math.cos(angles[i]) * u + math.sin(angles[i]) * v
            shade = 0.84 + 0.17 * (nrm[1] * 0.65 - nrm[0] * 0.55 + nrm[2] * 0.35)
            u0 = i / sides
            u1 = (i + 1) / sides
            self.face([ring1[i], ring1[i + 1], ring0[i + 1], ring0[i]],
                      tex, ((u0, 0), (u1, 0), (u1, 1), (u0, 1)), tint=shade)
            if cap:
                self.face([p1, ring1[i], ring1[i + 1]], tex, ((0.5, 0.5), (0, 0), (1, 0)), tint=1.02)

    def add_tree(self, cx, cy, cz, height=40.0, crown_r=15.0, style='oak', seed=1):
        """Compose a full 3D branching tree with watercolor foliage sprays inside this model."""
        rng = np.random.default_rng(seed)
        if style == 'birch':
            bark_tex = nat_surface('birch', 'ddd4c4', seed)
            palette = 'birch'
        elif style in ('pine', 'pine_tall', 'pine_dark'):
            bark_tex = nat_surface('bark', '6a4c34', seed)
            palette = 'pine_dark' if style == 'pine_dark' else 'pine'
        elif style == 'autumn':
            bark_tex = nat_surface('bark', '6e4d34', seed)
            palette = 'autumn'
        elif style == 'blossom':
            bark_tex = nat_surface('bark', '72523a', seed)
            palette = 'blossom'
        elif style == 'deep':
            bark_tex = nat_surface('bark', '5f442e', seed)
            palette = 'deep'
        else:
            bark_tex = nat_surface('bark', '785638', seed)
            palette = 'oak'

        brushes = foliage_brushes(palette)

        if style in ('pine', 'pine_tall', 'pine_dark'):
            # Straight tapered conifer trunk + tiered radiating bough sprays
            r_base = max(1.8, crown_r * 0.21)
            self.tube((cx, cy, cz), (cx, cy, cz + height * 0.88), r_base, r_base * 0.25, bark_tex, sides=6)
            for i in range(4):
                a = i * math.tau / 4 + rng.uniform(-0.3, 0.3)
                self.tube((cx, cy, cz + 2.5),
                          (cx + math.cos(a) * r_base * 2.1, cy + math.sin(a) * r_base * 2.1, cz),
                          r_base * 0.65, 0.4, bark_tex, sides=5)
            tiers = 8 if style == 'pine_tall' else 6
            for t in range(tiers):
                frac = t / max(1, tiers - 1)
                z = cz + height * (0.20 + 0.76 * frac)
                rad = crown_r * (1.0 - frac * 0.84) ** 0.85
                count = max(3, int(round(5 + (1.0 - frac) * 5)))
                for k in range(count):
                    a = k * math.tau / count + t * 0.72 + rng.uniform(-0.2, 0.2)
                    r = rad * rng.uniform(0.55, 1.0)
                    sx = cx + math.cos(a) * r
                    sy = cy + math.sin(a) * r
                    sz = z + rng.uniform(-1.5, 1.8)
                    br = brushes[(t * 3 + k) % len(brushes)]
                    shade = 0.86 + 0.16 * np.clip((frac - 0.35) * 1.4 - math.cos(a) * 0.28, -1, 1)
                    rgb = np.array(br, dtype=float)
                    rgb[:, :, :3] = np.clip(rgb[:, :, :3] * shade, 0, 255)
                    sz_px = max(14, round((rad * 0.72 + 4.0) * 4.4))
                    sp = Image.fromarray(rgb.astype(np.uint8)).resize(
                        (sz_px, round(sz_px * 1.08)), Image.Resampling.LANCZOS)
                    self.add_spray(sx, sy, sz, sp, z_radius=max(3.5, rad * 0.45))
            # Crisp needle spire tip
            tip = brushes[0]
            tip_px = max(14, round(crown_r * 1.7))
            self.add_spray(cx, cy, cz + height * 0.98,
                           tip.resize((tip_px, round(tip_px * 1.35)), Image.Resampling.LANCZOS),
                           z_radius=3.5)
            return

        # Broadleaf / birch / autumn / oak: flared roots + trunk + forked limbs + layered canopy
        r_base = max(1.6, crown_r * (0.14 if style == 'birch' else 0.20))
        lean_x = rng.uniform(-1.5, 1.5)
        lean_y = rng.uniform(-1.2, 1.2)
        trunk_top = (cx + lean_x, cy + lean_y, cz + height * 0.56)
        self.tube((cx, cy, cz), trunk_top, r_base, r_base * 0.52, bark_tex, sides=7)
        # Flared surface roots
        root_count = 4 if crown_r < 13 else 5
        for i in range(root_count):
            a = i * math.tau / root_count + rng.uniform(-0.35, 0.35)
            rr = r_base * rng.uniform(1.8, 2.7)
            self.tube((cx, cy, cz + height * 0.12),
                      (cx + math.cos(a) * rr, cy + math.sin(a) * rr, cz),
                      r_base * 0.58, 0.4, bark_tex, sides=5)

        boughs = 7 if crown_r < 13 else (14 if crown_r > 18 else 10)
        for i in range(boughs):
            a = i * 2.39996 + rng.uniform(-0.22, 0.22)
            r = crown_r * math.sqrt((i + 0.45) / boughs)
            bx = cx + lean_x + math.cos(a) * r
            by = cy + lean_y + math.sin(a) * r
            bz = cz + height * 0.88 - r * 0.36 + rng.uniform(-2.2, 2.4)
            elbow = (cx + lean_x + math.cos(a) * r * 0.48,
                     cy + lean_y + math.sin(a) * r * 0.48,
                     cz + height * 0.48 + (bz - cz - height * 0.48) * 0.55)
            self.tube((cx + lean_x * 0.6, cy + lean_y * 0.6, cz + height * (0.34 + 0.16 * (i % 3) / 2)),
                      elbow, r_base * 0.46, r_base * 0.26, bark_tex, sides=5)
            self.tube(elbow, (bx, by, bz), r_base * 0.26, max(0.45, r_base * 0.14), bark_tex, sides=5)
            lobes = 3 if crown_r < 13 else 4
            for k in range(lobes):
                lx = bx + rng.uniform(-3.6, 3.6) * (crown_r / 15.0)
                ly = by + rng.uniform(-3.6, 3.6) * (crown_r / 15.0)
                lz = bz + rng.uniform(-2.0, 3.2) * (height / 40.0)
                br = brushes[(i + k) % len(brushes)]
                shade = 0.88 + 0.15 * np.clip((lz - cz - height * 0.68) / 14.0 - (lx - cx) / 24.0, -1, 1)
                rgb = np.array(br, dtype=float)
                rgb[:, :, :3] = np.clip(rgb[:, :, :3] * shade, 0, 255)
                rad = rng.uniform(3.8, 6.2) * (crown_r / 15.0)
                px = max(14, round(rad * 7.6))
                sp = Image.fromarray(rgb.astype(np.uint8)).resize(
                    (px, round(px * 0.84)), Image.Resampling.LANCZOS)
                self.add_spray(lx, ly, lz, sp, z_radius=rad * 0.72)

    def add_tuft(self, x, y, z, radius=4.5, palette='moss', seed=0):
        """Small mossy bush or grass shrub integrated into the same Z-buffer."""
        rng = np.random.default_rng(seed)
        brushes = foliage_brushes(palette)
        for k in range(3):
            br = brushes[(seed + k) % len(brushes)]
            px = max(10, round(radius * 5.2))
            sp = br.resize((px, round(px * 0.72)), Image.Resampling.LANCZOS)
            self.add_spray(x + rng.uniform(-radius * 0.4, radius * 0.4),
                           y + rng.uniform(-radius * 0.4, radius * 0.4),
                           z + radius * 0.35 + k * 0.7, sp, z_radius=radius * 0.55)

    def render(self, step):
        """Render polygons and depth-tested watercolor foliage sprays together."""
        density = 3
        width, height = 138 * density, 153 * density
        canvas = np.zeros((height, width, 4), np.uint8)
        depth = np.full((height, width), -np.inf)
        a = step * math.tau / 16 - math.pi / 4
        c, s = math.cos(a), math.sin(a)

        # 1. Rasterize solid voxel polygons into canvas + Z-buffer
        for verts, tex, uv, tint in self.faces:
            x, y, z = verts.T
            forward = -s * x + c * y
            screen = np.array([(69 + c * x + s * y) * density, (116 + 0.52 * forward - z) * density]).T
            distance = forward + 0.52 * z
            for j in range(1, len(verts) - 1):
                idx = [0, j, j + 1]
                p, q, r = screen[idx]
                ab, ac = q - p, r - p
                det = ab[0] * ac[1] - ac[0] * ab[1]
                if abs(det) < 1e-5:
                    continue
                l, t = np.maximum(0, np.floor(np.min(screen[idx], axis=0)).astype(int))
                right, bottom = np.minimum((width, height), np.ceil(np.max(screen[idx], axis=0)).astype(int))
                if right <= l or bottom <= t:
                    continue
                yy, xx = np.ogrid[t:bottom, l:right]
                dx, dy = xx + 0.5 - p[0], yy + 0.5 - p[1]
                v = (dx * ac[1] - dy * ac[0]) / det
                w = (dy * ab[0] - dx * ab[1]) / det
                u = 1 - v - w
                dist = u * distance[0] + v * distance[j] + w * distance[j + 1]
                buf = depth[t:bottom, l:right]
                iy, ix = np.where((u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6) & (dist >= buf - 1e-6))
                if not len(iy):
                    continue
                coords = u[iy, ix, None] * uv[0] + v[iy, ix, None] * uv[j] + w[iy, ix, None] * uv[j + 1]
                tx, ty = np.rint(coords * (tex.shape[1] - 1, tex.shape[0] - 1)).astype(int).T
                px = tex[ty.clip(0, tex.shape[0] - 1), tx.clip(0, tex.shape[1] - 1)].copy()
                solid = px[:, 3] > 72
                iy, ix, px = iy[solid], ix[solid], px[solid]
                px[:, :3] = np.minimum(255, px[:, :3] * tint)
                canvas[t + iy, l + ix] = px
                buf[iy, ix] = dist[iy, ix]

        # 2. Composite depth-sorted watercolor sprays using spherical depth offsets against Z-buffer
        if self.sprays:
            ordered = []
            for x, y, z, img, z_rad, bias in self.sprays:
                fwd = -s * x + c * y
                sx = (69 + c * x + s * y) * density
                sy = (116 + 0.52 * fwd - z) * density
                d_center = fwd + 0.52 * z + bias
                ordered.append((d_center, sx, sy, img, z_rad))
            ordered.sort(key=lambda row: row[0])
            for d_center, sx, sy, img, z_rad in ordered:
                arr = np.asarray(img)
                sh, sw = arr.shape[:2]
                x0 = int(round(sx - sw / 2))
                y0 = int(round(sy - sh / 2))
                x1, y1 = x0 + sw, y0 + sh
                cx0, cy0 = max(0, x0), max(0, y0)
                cx1, cy1 = min(width, x1), min(height, y1)
                if cx1 <= cx0 or cy1 <= cy0:
                    continue
                sub = arr[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0]
                alpha = sub[:, :, 3].astype(float) / 255.0
                # Spherical front bulge so foliage clusters wrap cleanly around trunks/rocks
                ly = (np.arange(cy0 - y0, cy1 - y0)[:, None] + 0.5 - sh / 2) / max(1.0, sh / 2)
                lx = (np.arange(cx0 - x0, cx1 - x0)[None, :] + 0.5 - sw / 2) / max(1.0, sw / 2)
                bulge = np.sqrt(np.clip(1.0 - (lx * lx + ly * ly), 0.0, 1.0)) * z_rad
                s_depth = d_center + bulge
                buf = depth[cy0:cy1, cx0:cx1]
                vis = (alpha > 0.08) & (s_depth >= buf - 0.5)
                if not np.any(vis):
                    continue
                dst = canvas[cy0:cy1, cx0:cx1]
                da = dst[:, :, 3].astype(float) / 255.0
                sa = np.where(vis, alpha, 0.0)
                out_a = sa + da * (1.0 - sa)
                safe_a = np.where(out_a > 1e-5, out_a, 1.0)
                for ch in range(3):
                    dst[:, :, ch] = np.clip(
                        (sub[:, :, ch] * sa + dst[:, :, ch] * da * (1.0 - sa)) / safe_a, 0, 255
                    ).astype(np.uint8)
                dst[:, :, 3] = np.clip(out_a * 255.0, 0, 255).astype(np.uint8)
                solid_mask = vis & (alpha > 0.55)
                buf[solid_mask] = np.maximum(buf[solid_mask], s_depth[solid_mask])

        out = Image.fromarray(canvas).resize((276, 306), Image.Resampling.LANCZOS)
        # Subtle warm sepia rim line for storybook readability (gentle, never muddy)
        rgba = np.array(out)
        al = np.asarray(out.getchannel('A'), dtype=float)
        eroded = np.asarray(out.getchannel('A').filter(ImageFilter.MinFilter(3)), dtype=float)
        rim = np.clip((al - eroded) / 255.0, 0.0, 1.0)[:, :, None]
        rgb = rgba[:, :, :3].astype(float)
        rgba[:, :, :3] = np.clip(rgb - rim * np.array([18.0, 20.0, 22.0]), 0, 255).astype(np.uint8)
        return Image.fromarray(rgba)


# ---------------------------------------------------------------------------
# 1. Town Existing Object Upgrades (farm, bench, lamp -> high-res 1104x1224)
# ---------------------------------------------------------------------------

def build_farm():
    """High-res voxel farm plot matching the 63x63 tile footprint with lush beds & crops."""
    m = VoxelModel()
    soil = surface('soil', '9b744d')
    furrow = surface('soil', '7f5c3a')
    stone = surface('stone', 'c7b99a')
    wood = surface('wood', '8e6642')

    # Base tilled earth pad (62x62 so adjacent farm tiles interlock cleanly)
    m.block(0, 0, 0, 62, 62, 2.2, furrow, top=soil)
    # Four parallel raised soil ridges
    ridge_xs = (-20, -7, 7, 20)
    greens = _crop_tuft_tex('greens')
    wheat = _crop_tuft_tex('wheat')
    roots = _crop_tuft_tex('roots')
    for idx, rx in enumerate(ridge_xs):
        m.voxel_box(rx, 0, 2.0, 9.5, 52, 2.6, furrow, top=soil)
        tex = (greens, roots, greens, wheat)[idx]
        for ry in (-19, -6.5, 6.5, 19):
            sz = 34 if idx == 3 else 30
            m.add_spray(rx, ry, 7.0, tex.resize((sz, sz), Image.Resampling.LANCZOS), z_radius=3.5)
    # Corner border pebbles & tiny wildflowers along the rim
    for sx, sy in [(-27, -27), (27, -26), (-26, 27), (27, 26), (-28, 4), (28, -5)]:
        m.voxel_prism(sx, sy, 1.5, 2.6, 2.2, 1.8, stone, stone, n=6, seed=int(abs(sx * 7 + sy)))
    for gx, gy in [(-27, 19), (26, -18), (-16, 28), (16, -28)]:
        m.add_tuft(gx, gy, 1.5, radius=2.6, palette='moss', seed=int(abs(gx + gy * 3)))
    # Subtle low wooden corner stakes
    for cx, cy in [(-28, -28), (28, -28), (-28, 28), (28, 28)]:
        m.block(cx, cy, 2, 1.8, 1.8, 4.5, wood)
    return m


def build_bench():
    """High-res warm oak park bench with slatted backrest and armrests."""
    m = VoxelModel()
    oak = surface('wood', 'a87b4e')
    dark = surface('wood', '765336')
    iron = surface('plain', '5c5852')

    # Legs & cross stretchers
    for x in (-13, 13):
        m.block(x, -4, 0, 2.6, 2.6, 17, dark)
        m.block(x, 5, 0, 2.6, 2.6, 11.5, dark)
        m.block(x, 0.5, 3.2, 2.0, 10, 1.8, dark)
        m.block(x, 0.5, 11.2, 2.4, 11.5, 1.6, oak)
    # Seat planks
    for y in (-3.2, 0.6, 4.4):
        m.block(0, y, 7.2, 34, 3.0, 1.6, oak)
    # Backrest slats & iron straps
    for z in (11.6, 15.6):
        m.block(0, -4.4, z, 34, 1.8, 2.8, oak)
    for x in (-13, 13):
        m.block(x, -3.2, 11, 1.2, 1.2, 7.5, iron)
    m.add_tuft(-15, -5, 0, radius=2.4, palette='moss', seed=41)
    return m


def build_lamp():
    """High-res town street lantern with stone plinth, carved post and warm glowing glass."""
    m = VoxelModel()
    stone = surface('stone', 'c7b79a')
    dark = surface('wood', '6f5238')
    iron = surface('plain', '585652')
    gold = surface('plain', 'd8ab56')
    glow = surface('plain', 'ffe79c')
    teal = surface('roof', '4f7e78')

    m.drum(0, 0, 0, 6.2, 5.2, 3.5, stone, n=8, cap=stone)
    m.drum(0, 0, 3.5, 3.4, 2.4, 3.0, iron, n=8, cap=iron)
    m.drum(0, 0, 6.5, 1.9, 1.4, 22.5, dark, n=8)
    for z in (15, 25):
        m.drum(0, 0, z, 2.4, 2.4, 1.8, gold, n=8, cap=gold)
    # Lantern housing
    m.drum(0, 0, 29, 4.2, 5.2, 2.2, gold, n=4, cap=gold)
    m.drum(0, 0, 31.2, 3.9, 4.6, 7.8, glow, n=4)
    for i in range(4):
        ang = i * math.tau / 4 + math.pi / 4
        m.tube((math.cos(ang) * 4.0, math.sin(ang) * 4.0, 30.8),
               (math.cos(ang) * 4.8, math.sin(ang) * 4.8, 39.2), 0.55, 0.55, iron, sides=4)
    m.drum(0, 0, 39, 6.8, 0.8, 5.5, teal, n=4)
    m.drum(0, 0, 44.5, 1.2, 0.3, 2.4, gold, n=6)
    m.add_tuft(4, -3, 0, radius=2.2, palette='moss', seed=53)
    return m


# ---------------------------------------------------------------------------
# 2. Trees (multiple species & sizes)
# ---------------------------------------------------------------------------

def build_tree_oak_small():
    """Young broadleaf oak sapling (若木・小)."""
    m = VoxelModel()
    m.add_tree(0, 0, 0, height=33.0, crown_r=12.5, style='oak', seed=201)
    m.add_tuft(5, 3, 0, radius=3.2, palette='moss', seed=202)
    return m


def build_tree_oak_large():
    """Grand ancient broadleaf oak with wide roots and rich canopy (大樹・大)."""
    m = VoxelModel()
    stone = nat_surface('rock', 'a79d89', 210)
    m.add_tree(0, 0, 0, height=58.0, crown_r=24.0, style='oak', seed=211)
    m.voxel_prism(-9, 7, 0, 4.2, 3.4, 2.8, stone, nat_surface('grass', '93a55c', 212), n=6, seed=213)
    m.add_tuft(11, -5, 0, radius=4.2, palette='moss', seed=214)
    return m


def build_tree_pine():
    """Medium evergreen spruce/pine tree (針葉樹・中)."""
    m = VoxelModel()
    m.add_tree(0, 0, 0, height=44.0, crown_r=13.5, style='pine', seed=221)
    m.add_tuft(-5, 4, 0, radius=3.0, palette='moss', seed=222)
    return m


def build_tree_pine_tall():
    """Tall highland conifer spruce (大モミ・背高・大)."""
    m = VoxelModel()
    stone = nat_surface('rock', '9f9684', 230)
    m.add_tree(0, 0, 0, height=64.0, crown_r=16.5, style='pine_tall', seed=231)
    m.voxel_prism(7, 5, 0, 4.5, 3.6, 3.2, stone, stone, n=6, seed=232)
    m.add_tuft(-7, -4, 0, radius=3.6, palette='moss', seed=233)
    return m


def build_tree_birch():
    """Slender white-barked birch tree with sunlit fresh-green canopy (白樺・中)."""
    m = VoxelModel()
    m.add_tree(-3, 0, 0, height=48.0, crown_r=15.0, style='birch', seed=241)
    m.add_tree(6, -3, 0, height=35.0, crown_r=11.0, style='birch', seed=242)
    m.add_tuft(1, 6, 0, radius=3.6, palette='moss', seed=243)
    return m


def build_tree_autumn():
    """Warm amber-and-russet autumn broadleaf tree (紅葉樹・中)."""
    m = VoxelModel()
    m.add_tree(0, 0, 0, height=42.0, crown_r=16.5, style='autumn', seed=251)
    m.add_tuft(-6, 6, 0, radius=3.2, palette='autumn', seed=252)
    return m


# ---------------------------------------------------------------------------
# 3. Forests (reusable multi-tree cluster units for outside map expansion)
# ---------------------------------------------------------------------------

def build_forest_grove():
    """Small sunlit woodland grove of 3 trees, mossy stone and shrubs (雑木林・小)."""
    m = VoxelModel()
    moss = nat_surface('grass', '8ba054', 300)
    rock = nat_surface('rock', 'a89e8b', 301)
    m.add_tree(-10, -5, 0, height=40, crown_r=14.5, style='oak', seed=303)
    m.add_tree(11, -2, 0, height=34, crown_r=12.5, style='birch', seed=304)
    m.add_tree(1, 10, 0, height=30, crown_r=11.5, style='oak', seed=305)
    m.voxel_prism(-11, 9, 0, 5.4, 4.2, 4.0, rock, moss, n=7, seed=306)
    for tx, ty, r, s in [(12, 9, 4.6, 307), (-2, -11, 4.4, 308), (-15, 2, 4.0, 309), (6, -10, 3.8, 310)]:
        m.add_tuft(tx, ty, 0, radius=r, palette='moss', seed=s)
    return m


def build_forest_broadleaf():
    """Medium broadleaf forest cluster of 5 overlapping trees (広葉樹の森・中)."""
    m = VoxelModel()
    floor = nat_surface('grass', '7f944d', 310)
    rock = nat_surface('rock', '9d9381', 311)
    trees = [
        (-4, -5, 50, 18.0, 'oak', 313),
        (16, -8, 43, 15.0, 'deep', 314),
        (-18, 6, 41, 15.0, 'deep', 315),
        (12, 11, 38, 14.0, 'oak', 316),
        (-3, 16, 34, 12.5, 'birch', 317),
    ]
    for x, y, h, r, st, sd in trees:
        m.add_tree(x, y, 0, height=h, crown_r=r, style=st, seed=sd)
    m.voxel_prism(4, 3, 0, 6.0, 4.8, 4.4, rock, floor, n=7, seed=318)
    for tx, ty, r, s in [(-18, -10, 5.2, 319), (20, 4, 5.0, 320), (-12, 17, 4.8, 321),
                         (4, 16, 4.6, 322), (-10, -14, 4.5, 323)]:
        m.add_tuft(tx, ty, 0, radius=r, palette='moss', seed=s)
    return m


def build_forest_dense():
    """Large dense old-growth woodland cluster of 7 layered trees (深い森・大)."""
    m = VoxelModel()
    floor = nat_surface('grass', '728846', 330)
    rock = nat_surface('rock', '918878', 331)
    trees = [
        (0, -2, 56, 20.0, 'deep', 333),
        (-19, -11, 47, 16.5, 'oak', 334),
        (19, -12, 48, 16.5, 'deep', 335),
        (-24, 8, 42, 15.0, 'deep', 336),
        (23, 7, 44, 15.5, 'oak', 337),
        (-8, 19, 39, 14.0, 'oak', 338),
        (10, 19, 37, 13.5, 'deep', 339),
    ]
    for x, y, h, r, st, sd in trees:
        m.add_tree(x, y, 0, height=h, crown_r=r, style=st, seed=sd)
    m.voxel_prism(-14, 16, 0, 5.8, 4.6, 4.6, rock, floor, n=7, seed=340)
    for tx, ty, r, s in [(0, -20, 5.5, 341), (25, -2, 5.2, 342), (-24, -2, 5.2, 343),
                         (2, 22, 5.4, 344), (-16, 10, 5.0, 345), (15, 13, 5.0, 346)]:
        m.add_tuft(tx, ty, 0, radius=r, palette='moss', seed=s)
    return m


def build_forest_pine():
    """Highland conifer forest cluster of 6 spruces and mossy boulders (針葉樹林・大)."""
    m = VoxelModel()
    floor = nat_surface('grass', '798e50', 350)
    rock = nat_surface('rock', '968e7e', 351)
    pines = [
        (-2, -4, 60, 15.5, 'pine_tall', 353),
        (-18, -9, 50, 13.5, 'pine_dark', 354),
        (17, -9, 52, 14.0, 'pine', 355),
        (-20, 10, 44, 12.5, 'pine', 356),
        (16, 11, 46, 13.0, 'pine_dark', 357),
        (0, 17, 40, 12.0, 'pine', 358),
    ]
    for x, y, h, r, st, sd in pines:
        m.add_tree(x, y, 0, height=h, crown_r=r, style=st, seed=sd)
    m.voxel_prism(8, 1, 0, 7.2, 5.6, 5.8, rock, floor, n=7, seed=359)
    m.voxel_prism(-10, 14, 0, 5.4, 4.4, 4.2, rock, rock, n=6, seed=360)
    for tx, ty, s in [(-18, 2, 361), (18, 2, 362), (0, -16, 363)]:
        m.add_tuft(tx, ty, 0, radius=4.6, palette='moss', seed=s)
    return m


# ---------------------------------------------------------------------------
# 4. Mountains (terraced voxel landforms in watercolor tones)
# ---------------------------------------------------------------------------

def build_mountain_hill():
    """Gentle terraced grassy foothill with rocky outcrops and trees (草山・里山・小)."""
    m = VoxelModel()
    grass_s = nat_surface('grass', '8ea158', 400)
    grass_t = nat_surface('grass', 'a9b96c', 401)
    rock = nat_surface('rock', 'a79d8a', 402)
    m.terraced_mound(0, 0, 0, 43, 35, 36, layers=8,
                     side_tex=grass_s, top_tex=grass_t, seed=403, irreg=0.15, n=12, power=0.76)
    # Shoulder rock outcrops
    m.terraced_mound(-21, 10, 0, 15, 11, 18, layers=5,
                     side_tex=rock, top_tex=grass_t, seed=404, irreg=0.18, n=8)
    m.voxel_prism(22, -7, 0, 11, 9, 11, rock, grass_t, n=7, seed=405)
    # Hillside trees clearly visible on the slope
    m.add_tree(16, 13, 10, height=25, crown_r=8.5, style='oak', seed=406)
    m.add_tree(-11, -13, 14, height=27, crown_r=8.0, style='pine', seed=407)
    return m


def build_mountain_peak():
    """Steep terraced rocky mountain peak with pines on the lower slopes (岩山・険峰・中)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '99907f', 410)
    rock_t = nat_surface('rock', 'b2a894', 411)
    grass = nat_surface('grass', '8ea05a', 412)
    # Grassy skirt base
    m.terraced_mound(0, 0, 0, 46, 38, 12, layers=3,
                     side_tex=grass, top_tex=grass, seed=413, irreg=0.15, n=12, power=0.6)
    # Main rugged peak
    m.terraced_mound(-2, -2, 8, 38, 31, 56, layers=11,
                     side_tex=rock_s, top_tex=rock_t, seed=414, irreg=0.20, n=10,
                     power=0.92, peak_dx=4.0, peak_dy=-3.0)
    # Secondary crag shoulder
    m.terraced_mound(21, 9, 4, 19, 15, 31, layers=7,
                     side_tex=rock_s, top_tex=rock_t, seed=415, irreg=0.18, n=8, power=0.88)
    # Foothill pines
    for px, py, pz, h, s in [(-24, 15, 5, 22, 416), (-15, 21, 4, 18, 417), (26, -10, 5, 20, 418)]:
        m.add_tree(px, py, pz, height=h, crown_r=6.8, style='pine_dark', seed=s)
    return m


def build_mountain_alpine():
    """Majestic snow-capped alpine peak with layered rock ridges (雪峰・高山・大)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '8b857a', 420)
    rock_t = nat_surface('rock', 'a59e90', 421)
    snow = nat_surface('snow', 'f2eee1', 422)
    grass = nat_surface('grass', '849755', 423)

    # Foothill apron
    m.terraced_mound(0, 0, 0, 50, 41, 12, layers=3,
                     side_tex=grass, top_tex=grass, seed=424, irreg=0.14, n=12, power=0.55)
    # Main snow-capped summit
    m.terraced_mound(-3, -2, 8, 41, 34, 72, layers=14,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=snow, cap_start=0.58,
                     seed=425, irreg=0.20, n=10, power=0.95, peak_dx=4.0, peak_dy=-2.0)
    # Flanking ridge buttresses
    m.terraced_mound(24, 10, 4, 21, 17, 38, layers=8,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=snow, cap_start=0.72,
                     seed=426, irreg=0.18, n=8, power=0.90)
    m.terraced_mound(-25, 11, 4, 19, 15, 32, layers=7,
                     side_tex=rock_s, top_tex=rock_t, seed=427, irreg=0.18, n=8, power=0.88)
    for px, py, pz, h, s in [(-20, 22, 4, 19, 428), (12, 23, 4, 21, 429), (30, -8, 4, 18, 430)]:
        m.add_tree(px, py, pz, height=h, crown_r=6.4, style='pine_dark', seed=s)
    return m


def build_mountain_range():
    """Connected three-peak mountain ridge unit for outer horizons (連山・尾根・大)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '928a7c', 440)
    rock_t = nat_surface('rock', 'aba18f', 441)
    snow = nat_surface('snow', 'f0ece0', 442)
    grass = nat_surface('grass', '8b9d59', 443)

    # Broad elongated ridge base
    m.terraced_mound(0, 0, 0, 54, 34, 11, layers=3,
                     side_tex=grass, top_tex=grass, seed=444, irreg=0.13, n=12, power=0.55)
    # Three interlocking peaks along the ridge
    m.terraced_mound(-24, 2, 6, 26, 22, 46, layers=10,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=snow, cap_start=0.70,
                     seed=445, irreg=0.19, n=9, power=0.92)
    m.terraced_mound(2, -4, 7, 30, 25, 64, layers=13,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=snow, cap_start=0.62,
                     seed=446, irreg=0.20, n=10, power=0.94)
    m.terraced_mound(27, 4, 6, 24, 20, 42, layers=9,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=snow, cap_start=0.74,
                     seed=447, irreg=0.19, n=9, power=0.90)
    for px, py, pz, h, s in [(-32, 16, 4, 17, 448), (-8, 18, 5, 19, 449), (18, 18, 4, 18, 450)]:
        m.add_tree(px, py, pz, height=h, crown_r=6.0, style='pine', seed=s)
    return m


# ---------------------------------------------------------------------------
# 5. Rocks (small cluster, boulder, tall crag)
# ---------------------------------------------------------------------------

def build_rock_small():
    """Cluster of mossy meadow stones (小岩・苔石群・小)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', 'a99f8c', 500)
    rock_t = nat_surface('rock', 'beb49e', 501)
    moss = nat_surface('grass', '8fa359', 502)
    m.terraced_mound(-3, -1, 0, 10, 8, 9, layers=3, side_tex=rock_s, top_tex=rock_t, seed=503, n=7, irreg=0.18)
    m.terraced_mound(8, 3, 0, 7, 6, 6.5, layers=2, side_tex=rock_s, top_tex=moss, seed=504, n=7, irreg=0.20)
    m.voxel_prism(-9, 6, 0, 5.2, 4.4, 4.2, rock_s, rock_t, n=6, seed=505)
    m.add_tuft(4, -6, 0, radius=3.4, palette='moss', seed=506)
    return m


def build_rock_boulder():
    """Substantial layered mossy boulder with companion stones (大岩・巨石・中)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '9e9482', 510)
    rock_t = nat_surface('rock', 'b7ad98', 511)
    moss = nat_surface('grass', '8aa054', 512)
    m.terraced_mound(-2, -1, 0, 21, 17, 22, layers=6,
                     side_tex=rock_s, top_tex=rock_t, seed=513, n=9, irreg=0.18, power=0.78)
    m.terraced_mound(15, 7, 0, 11, 9, 11, layers=3,
                     side_tex=rock_s, top_tex=moss, seed=514, n=7, irreg=0.20)
    m.voxel_prism(-16, 10, 0, 8, 6.5, 6.5, rock_s, rock_t, n=7, seed=515)
    m.add_tuft(-12, -11, 0, radius=4.6, palette='moss', seed=516)
    m.add_tuft(11, -10, 0, radius=4.0, palette='moss', seed=517)
    return m


def build_rock_crag():
    """Jagged tiered cliff outcrop / standing crag (岩峰・露頭・大)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '918877', 520)
    rock_t = nat_surface('rock', 'aca28e', 521)
    moss = nat_surface('grass', '839850', 522)
    m.terraced_mound(-4, -2, 0, 27, 22, 46, layers=10,
                     side_tex=rock_s, top_tex=rock_t, seed=523, n=8, irreg=0.22,
                     power=0.88, peak_dx=5.0, peak_dy=-2.0)
    m.terraced_mound(17, 7, 0, 16, 13, 27, layers=6,
                     side_tex=rock_s, top_tex=rock_t, seed=524, n=7, irreg=0.22, power=0.82)
    m.terraced_mound(-19, 11, 0, 13, 10, 16, layers=4,
                     side_tex=rock_s, top_tex=moss, seed=525, n=7, irreg=0.20)
    m.add_tuft(6, 18, 0, radius=4.8, palette='moss', seed=526)
    return m


# ---------------------------------------------------------------------------
# 6. Caves (readable dungeon entrances from all 16 directions)
# ---------------------------------------------------------------------------

def _add_cave_mound_and_mouth(m, rock_s, rock_t, grass, dark, path_tex, seed=600, scale=1.0):
    """Build a sculpted rocky hillside with a clear, deep arched dark cavern opening facing +Y."""
    sc = scale
    # Solid rock hill strictly behind y = +2 so it NEVER protrudes into the dark cavern mouth
    m.terraced_mound(0, -16 * sc, 0, 34 * sc, 15 * sc, 42 * sc, layers=9,
                     side_tex=rock_s, top_tex=rock_t, cap_tex=grass, cap_start=0.78,
                     seed=seed, n=10, irreg=0.14, power=0.78)
    # Left and right protruding cliff cheeks cleanly outside x = ±11.5
    m.terraced_mound(-24 * sc, 4 * sc, 0, 10.5 * sc, 13 * sc, 31 * sc, layers=7,
                     side_tex=rock_s, top_tex=rock_t, seed=seed + 1, n=8, irreg=0.12, power=0.70)
    m.terraced_mound(24 * sc, 4 * sc, 0, 10.5 * sc, 13 * sc, 31 * sc, layers=7,
                     side_tex=rock_s, top_tex=rock_t, seed=seed + 2, n=8, irreg=0.12, power=0.70)
    # Overhanging rocky brow / arch roof above z = 20.5 (leaving z = 0..20.5 completely open!)
    m.voxel_prism(0, 4.5 * sc, 20.5 * sc, 25 * sc, 13 * sc, 7.5 * sc, rock_s, rock_t, n=9, taper=0.86, seed=seed + 3)
    m.voxel_prism(0, 0.5 * sc, 27.5 * sc, 20 * sc, 11 * sc, 6.5 * sc, rock_s, grass, n=8, taper=0.80, seed=seed + 4)

    # Clear recessed dark cavern mouth: deep dark back wall, shadowed floor & dark inner cheeks
    mw = 24.0 * sc
    mh = 20.5 * sc
    m.block(0, 6.0 * sc, 0.4, mw, 6.0 * sc, mh, dark, dark, dark, dark)
    m.block(0, 11.0 * sc, 0.3, mw - 2.0 * sc, 9.0 * sc, 1.0, dark, dark, dark, dark)
    for sx in (-1, 1):
        m.block(sx * 11.0 * sc, 10.0 * sc, 0.4, 2.4 * sc, 9.0 * sc, mh - 1.5 * sc, dark, dark, dark, dark)
    # Rounded rock arch spandrels in the upper-left and upper-right corners of the mouth
    for sx in (-1, 1):
        m.voxel_box(sx * 9.2 * sc, 13.8 * sc, 16.5 * sc, 5.2 * sc, 5.0 * sc, 4.8 * sc, rock_s, rock_t)
    # Worn gravel/dirt footpath leading out from the cave threshold
    m.voxel_prism(0, 21 * sc, 0, 13 * sc, 9.5 * sc, 1.2, path_tex, path_tex, n=8, seed=seed + 5, irreg=0.14)


def build_cave_entrance():
    """Natural mossy cavern mouth with dark recessed arch, ferns & stepping stones (自然の洞窟入口)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '948a79', 600)
    rock_t = nat_surface('rock', 'afa48f', 601)
    grass = nat_surface('grass', '879c52', 602)
    dark = nat_surface('cave_dark', '241e1a', 603)
    dirt = surface('soil', 'a88e68')

    _add_cave_mound_and_mouth(m, rock_s, rock_t, grass, dark, dirt, seed=604, scale=1.0)
    # Mossy boulders & ferns flanking the footpath
    m.voxel_prism(-17, 21, 0, 5.5, 4.5, 4.5, rock_s, grass, n=6, seed=605)
    m.voxel_prism(16, 22, 0, 4.8, 4.0, 3.8, rock_s, rock_t, n=6, seed=606)
    for tx, ty, tz, r, s in [(-14, 17, 1, 4.8, 607), (14, 18, 1, 4.8, 608),
                             (-6, 13, 27, 4.5, 609), (9, 10, 28, 4.2, 610)]:
        m.add_tuft(tx, ty, tz, radius=r, palette='moss', seed=s)
    # Small pine growing atop the cave ridge
    m.add_tree(11, -13, 26, height=22, crown_r=7.0, style='pine', seed=611)
    return m


def build_cave_mine():
    """Timber-framed mine tunnel entrance with glowing lantern, ore crates & rail sleepers (坑道の入口)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '9a8d7a', 620)
    rock_t = nat_surface('rock', 'b2a38d', 621)
    grass = nat_surface('grass', '8f9e59', 622)
    dark = nat_surface('cave_dark', '231d19', 623)
    dirt = surface('soil', 'ad9067')
    timber = surface('wood', '7a5436')
    oak = surface('wood', '9e7349')
    iron = surface('plain', '5c5853')
    glow = surface('plain', 'ffe696')
    gold = surface('plain', 'd6a752')
    ore = nat_surface('crystal', '73b6bd', 624)

    _add_cave_mound_and_mouth(m, rock_s, rock_t, grass, dark, dirt, seed=625, scale=1.0)
    # Heavy timber portal frame (two upright posts + header lintel + diagonal knee braces)
    for sx in (-11.2, 11.2):
        m.block(sx, 14.5, 0.4, 3.6, 4.2, 21.5, timber)
        m.tube((sx, 14.5, 15.5), (sx * 0.58, 14.5, 20.5), 1.4, 1.4, oak, sides=5)
    m.block(0, 14.5, 20.5, 27.5, 5.0, 3.6, oak)
    # Wooden rail sleepers & iron mine rails leading out from inside the tunnel
    for ry in (8, 13, 18, 23, 27):
        m.block(0, ry, 1.0, 13.0, 2.1, 1.0, timber)
    for rx in (-4.4, 4.4):
        m.block(rx, 17.5, 1.9, 1.1, 22, 0.9, iron)
    # Hanging glowing explorer's lantern on right timber post
    m.block(12.8, 17.2, 16.5, 1.2, 4.2, 1.2, iron)
    m.drum(12.8, 18.8, 12.8, 1.8, 2.1, 3.6, glow, n=4, cap=gold)
    m.drum(12.8, 18.8, 16.4, 2.4, 0.5, 1.6, iron, n=4)
    # Mining crate, barrel & gleaming ore heap beside the entrance
    m.block(-17.5, 21, 0.4, 7.0, 7.0, 6.5, oak)
    barrel(m, 17.5, 22, 0.4, 3.4, 7.5)
    m.voxel_prism(-16, 27, 0.4, 4.0, 3.2, 4.2, ore, ore, n=6, taper=0.45, seed=626)
    return m


def build_cave_ruin():
    """Ancient stone-pillared dungeon cavern with glowing arcane crystals (古代迷宮の洞門)."""
    m = VoxelModel()
    rock_s = nat_surface('rock', '8b8579', 640)
    rock_t = nat_surface('rock', 'a69f90', 641)
    grass = nat_surface('grass', '819552', 642)
    stone = surface('stone', 'c7bb9f')
    dark = nat_surface('cave_dark', '1e1b22', 643)
    paving = surface('stone', 'b9ae94')
    crystal = nat_surface('crystal', '69c9d2', 644)

    _add_cave_mound_and_mouth(m, rock_s, rock_t, grass, dark, paving, seed=645, scale=1.08)
    # Carved ancient stone gateway pillars & stepped cornice
    for sx in (-13.0, 13.0):
        m.block(sx, 16.0, 0.4, 6.2, 6.4, 3.2, stone)
        m.drum(sx, 16.0, 3.6, 2.6, 2.3, 19.5, stone, n=8, cap=stone)
        m.block(sx, 16.0, 23.1, 6.4, 6.4, 2.6, stone)
    # Broken sculpted lintel arch spanning the cave mouth
    m.block(-4, 16.0, 25.7, 23, 6.2, 3.6, stone)
    m.block(11.5, 16.0, 25.7, 9, 5.8, 2.6, stone)
    # Glowing arcane crystal clusters guarding the threshold
    for cx, cy, h, r, s in [(-19, 20, 12, 3.0, 646), (-15, 24, 8, 2.2, 647),
                            (19, 20, 13, 3.2, 648), (16, 25, 7.5, 2.0, 649)]:
        m.voxel_prism(cx, cy, 0.8, r, r, h, crystal, crystal, n=5, taper=0.18, seed=s)
    m.add_tuft(-10, 16, 29, radius=4.2, palette='moss', seed=650)
    m.add_tuft(16, 16, 28, radius=3.8, palette='moss', seed=651)
    return m


# ---------------------------------------------------------------------------
# 7. Bridges, Rivers, Ponds & Roadside Landmarks (for outside map expansion)
# ---------------------------------------------------------------------------

def build_bridge_wood():
    """Arched wooden plank bridge with timber posts and rope/wood railings (木造の橋)."""
    m = VoxelModel()
    oak = surface('wood', 'a87d50')
    dark = surface('wood', '765436')
    stone = surface('stone', 'bfb194')
    water = nat_surface('stream', '64a6bc', 700)

    # Subtle water strip underneath so it reads clearly as a bridge standalone or over a stream
    m.voxel_prism(0, 0, 0, 26, 20, 0.8, water, water, n=10, seed=701, irreg=0.10)
    # Stone abutments at both ends (X = -28, +28)
    for sx in (-26, 26):
        m.block(sx, 0, 0, 9, 24, 4.5, stone)
    # Arched wooden deck planks spanning X = -24..+24
    planks = 11
    for i in range(planks):
        t = (i + 0.5) / planks * 2 - 1  # -1..1
        px = t * 23
        pz = 3.2 + (1.0 - t * t) * 5.2
        m.block(px, 0, pz, 4.0, 20, 1.8, oak)
    # Side beams, railing posts & top handrails
    for sy in (-9.5, 9.5):
        for i in range(5):
            t = i / 4 * 2 - 1
            px = t * 22
            pz = 3.5 + (1.0 - t * t) * 5.2
            m.block(px, sy, pz, 2.2, 2.2, 9.5, dark)
        for i in range(4):
            t0 = i / 4 * 2 - 1
            t1 = (i + 1) / 4 * 2 - 1
            z0 = 12.2 + (1.0 - t0 * t0) * 5.2
            z1 = 12.2 + (1.0 - t1 * t1) * 5.2
            m.tube((t0 * 22, sy, z0), (t1 * 22, sy, z1), 1.0, 1.0, oak, sides=5)
            m.tube((t0 * 22, sy, z0 - 4.0), (t1 * 22, sy, z1 - 4.0), 0.75, 0.75, dark, sides=5)
    return m


def build_bridge_stone():
    """Humpback cut-stone arched highway bridge with parapets and corner lanterns (石造アーチ橋)."""
    m = VoxelModel()
    stone = surface('stone', 'c7b99d')
    trim = surface('stone', 'ddd0b4')
    pave = surface('stone', 'b5a78b')
    water = nat_surface('stream', '5fa2b8', 710)
    iron = surface('plain', '575450')
    glow = surface('plain', 'ffe699')

    m.voxel_prism(0, 0, 0, 30, 22, 0.8, water, water, n=10, seed=711, irreg=0.08)
    # Stone piers leaving a clear semicircular arch opening underneath
    for sx in (-26, 26):
        m.block(sx, 0, 0, 14, 24, 9, stone)
    # Stepped arch deck + low stone parapet walls
    segs = 11
    for i in range(segs):
        t = (i + 0.5) / segs * 2 - 1
        px = t * 27
        arch_z = (1.0 - t * t) * 7.5
        deck_h = 3.2 if abs(t) < 0.55 else 6.5
        m.block(px, 0, arch_z + 5.5 - deck_h, 5.4, 22, deck_h, stone, top=pave)
        for sy in (-10.2, 10.2):
            m.block(px, sy, arch_z + 5.5, 5.6, 2.4, 5.5, stone, top=trim)
    # Four corner stone bollards with warm lanterns
    for sx in (-27, 27):
        for sy in (-10.2, 10.2):
            m.block(sx, sy, 5.5, 3.8, 3.8, 8.2, trim)
            m.drum(sx, sy, 13.7, 1.4, 1.6, 2.8, glow, n=4)
            m.drum(sx, sy, 16.5, 2.0, 0.4, 1.4, iron, n=4)
    return m


def build_river_segment():
    """Straight stream segment with grassy terraced banks, pebbles and ripples (川のせせらぎ)."""
    m = VoxelModel()
    water = nat_surface('stream', '61a4ba', 720)
    sand = surface('soil', 'c5b48e')
    grass = nat_surface('grass', '9bb062', 721)
    rock = nat_surface('rock', 'a89e8c', 722)

    # Riverbed & flowing water ribbon along X
    m.block(0, 0, 0, 62, 26, 1.2, sand, top=water)
    # Grassy bank ledges on both sides (+Y and -Y)
    for sy in (-18, 18):
        m.voxel_box(0, sy, 0, 62, 14, 3.4, sand, top=grass)
        for bx in (-22, -6, 10, 24):
            m.voxel_prism(bx, sy * 0.72, 1.0, 3.6, 2.8, 2.6, rock, rock, n=6, seed=int(abs(bx * 5 + sy)))
    for tx, ty, s in [(-18, -19, 723), (14, -18, 724), (-10, 19, 725), (20, 18, 726)]:
        m.add_tuft(tx, ty, 3.0, radius=3.6, palette='moss', seed=s)
    return m


def build_river_bend():
    """Curved stream bend with cobble shoal and reeds (川の曲がり・淵)."""
    m = VoxelModel()
    water = nat_surface('stream', '5fa3b9', 730)
    sand = surface('soil', 'c4b28d')
    grass = nat_surface('grass', '99ae60', 731)
    rock = nat_surface('rock', 'a49a88', 732)

    # L-shaped curved water pool
    m.voxel_prism(0, 0, 0, 36, 30, 1.2, sand, water, n=12, seed=733, irreg=0.10)
    # Outer curved grassy embankment & inner cobble point bar
    for cx, cy, rx, ry, s in [(-20, -18, 18, 11, 734), (18, -18, 18, 11, 735),
                              (-22, 6, 12, 14, 736), (17, 16, 14, 10, 737)]:
        m.voxel_prism(cx, cy, 0, rx, ry, 3.4, sand, grass, n=8, seed=s, irreg=0.14)
    for rx, ry, s in [(10, 10, 738), (15, 7, 739), (-15, -10, 740), (-11, 14, 741)]:
        m.voxel_prism(rx, ry, 1.0, 4.2, 3.4, 3.2, rock, rock, n=6, seed=s)
    for tx, ty, s in [(-20, -18, 742), (20, -16, 743), (18, 16, 744)]:
        m.add_tuft(tx, ty, 3.0, radius=4.2, palette='moss', seed=s)
    return m


def build_pond():
    """Clear woodland spring pond ringed with mossy stones, lily pads & shrubs (森の池・泉)."""
    m = VoxelModel()
    water = nat_surface('stream', '64aab9', 750)
    grass = nat_surface('grass', '96ab5d', 751)
    rock = nat_surface('rock', 'a69d8a', 752)
    lily = _lily_pad_tex()

    m.voxel_prism(0, 0, 0, 34, 28, 2.2, grass, grass, n=12, seed=753, irreg=0.12)
    m.voxel_prism(0, 0, 1.2, 24, 19, 1.4, water, water, n=12, seed=754, irreg=0.10)
    # Stone ring around the pond bank
    for i in range(9):
        a = i * math.tau / 9 + 0.2
        rx, ry = math.cos(a) * 24, math.sin(a) * 19
        h = 3.2 + (i % 3) * 1.4
        m.voxel_prism(rx, ry, 1.6, 5.2, 4.2, h, rock, grass if i % 2 else rock, n=6, seed=755 + i)
    # Lily pads & lotus blossoms floating on the surface
    for lx, ly, sz in [(-7, -3, 24), (8, 4, 22), (-2, 7, 20)]:
        m.add_spray(lx, ly, 3.2, lily.resize((sz, sz), Image.Resampling.LANCZOS), z_radius=2.0, depth_bias=2.0)
    for tx, ty, s in [(-24, -10, 765), (23, 8, 766), (-6, -21, 767)]:
        m.add_tuft(tx, ty, 2.2, radius=4.2, palette='moss', seed=s)
    return m


def build_ruin_arch():
    """Weathered mossy stone ruin archway & broken columns for outer fields (草原の古遺跡)."""
    m = VoxelModel()
    stone = surface('stone', 'c4b79b')
    shale = nat_surface('rock', '99907f', 770)
    grass = nat_surface('grass', '93a65d', 771)

    # Broken ancient flagstone paving slabs instead of a flat meadow disc
    m.block(0, 0, 0, 42, 16, 2.2, shale, top=stone)
    # Two weathered masonry piers + spanning broken arch lintel
    for sx, h in [(-15, 29), (15, 25)]:
        m.block(sx, 0, 2.0, 9.5, 9.5, 3.5, shale)
        m.block(sx, 0, 5.5, 7.2, 7.2, h - 5.5, stone)
        m.block(sx, 0, h, 8.8, 8.8, 2.6, stone)
    m.block(-2, 0, 28, 34, 7.6, 4.2, stone, top=grass)
    m.block(-12, 0, 32.2, 13, 6.8, 3.6, stone, top=grass)
    # Fallen broken drum & rubble beside the arch
    m.voxel_box(19, 11, 0.5, 9.0, 5.2, 4.8, stone, stone, angle=0.55)
    m.voxel_prism(-19, -9, 0.5, 5.5, 4.5, 4.2, shale, grass, n=6, seed=773)
    for tx, ty, tz, s in [(-12, 4, 36, 774), (15, 2, 27, 775), (-20, 9, 0.5, 776), (8, -11, 0.5, 777)]:
        m.add_tuft(tx, ty, tz, radius=4.2, palette='moss', seed=s)
    return m


def build_signpost():
    """Wooden crossroads signpost with directional boards & hanging lantern (街道の道標)."""
    m = VoxelModel()
    stone = nat_surface('rock', 'aba08d', 780)
    wood = surface('wood', '8a623f')
    board = surface('wood', 'b78f5f')
    iron = surface('plain', '5a5650')
    glow = surface('plain', 'ffe79c')

    m.voxel_prism(0, 0, 0, 8.5, 7.2, 2.6, stone, stone, n=7, seed=781)
    m.block(0, 0, 2.2, 3.2, 3.2, 30, wood)
    m.block(0, 0, 32.2, 4.4, 4.4, 2.0, wood)
    # Two angled directional signboards
    m.voxel_box(7.2, 0, 24.5, 16, 1.8, 4.4, board, wood, angle=0.18)
    m.voxel_box(-6.8, 1.2, 18.5, 15, 1.8, 4.2, board, wood, angle=-0.26)
    # Small lantern hanging from an iron bracket
    m.block(0, 4.0, 28.8, 1.2, 7.2, 1.2, iron)
    m.drum(0, 6.8, 24.8, 1.5, 1.8, 3.2, glow, n=4)
    m.drum(0, 6.8, 28.0, 2.2, 0.4, 1.4, iron, n=4)
    m.add_tuft(-6, 5, 0, radius=3.0, palette='moss', seed=782)
    return m


def build_camp():
    """Traveler's roadside camp with canvas A-frame tent, stone campfire & log bench (旅人の野営地)."""
    m = VoxelModel()
    dirt = surface('soil', 'b29972')
    canvas = nat_surface('canvas', 'efe3c6', 791)
    trim = surface('roof', 'b3694e')
    wood = surface('wood', '7d5738')
    stone = nat_surface('rock', 'a29886', 792)
    fire = nat_surface('fire', 'f69b42', 793)

    # Compact worn dirt hearth patch around campfire only
    m.voxel_prism(11, 8, 0, 10, 9, 0.9, dirt, dirt, n=8, seed=794, irreg=0.15)
    # A-frame canvas tent on the back-left
    m.roof(-7, -4, 0.4, 20, 22, 16, canvas, trim, canvas)
    # Dark tent doorway opening facing +Y
    m.block(-7, 6.6, 0.4, 7.5, 1.4, 10.5, nat_surface('cave_dark', '3a2f27', 795))
    # Tent ridge pole tips
    for ty in (-15.5, 7.5):
        m.block(-7, ty, 0.4, 1.4, 1.4, 17.5, wood)
    # Stone-ringed campfire on front-right
    fx, fy = 12, 8
    for i in range(7):
        a = i * math.tau / 7
        m.voxel_prism(fx + math.cos(a) * 4.5, fy + math.sin(a) * 4.5, 0.6,
                      2.0, 1.8, 2.2, stone, stone, n=5, seed=796 + i)
    m.voxel_prism(fx, fy, 1.2, 2.6, 2.4, 6.8, fire, fire, n=5, taper=0.12, seed=799)
    # Log seat & supply barrel
    m.tube((4, 15, 2.2), (17, 17, 2.2), 2.1, 2.0, wood, sides=6, cap=True)
    barrel(m, 14, -6, 0.4, 3.0, 6.8)
    m.add_tuft(-19, 8, 0, radius=3.6, palette='moss', seed=800)
    return m


# ---------------------------------------------------------------------------
# Registries for town-stamps.py
# ---------------------------------------------------------------------------

# Existing town objects upgraded to high-resolution 16-angle turntables (keeping hand-painted scenery_*.webp)
UPGRADED_TOWN_OBJECTS = {
    'farm': build_farm,
    'bench': build_bench,
    'lamp': build_lamp,
}

# Brand-new reusable voxel objects (export both 1104x1224 turn_*.webp and 276x306 scenery_*.webp + masks)
NEW_VOXEL_OBJECTS = {
    # Trees
    'tree_oak_small': build_tree_oak_small,
    'tree_oak_large': build_tree_oak_large,
    'tree_pine': build_tree_pine,
    'tree_pine_tall': build_tree_pine_tall,
    'tree_birch': build_tree_birch,
    'tree_autumn': build_tree_autumn,
    # Forests
    'forest_grove': build_forest_grove,
    'forest_broadleaf': build_forest_broadleaf,
    'forest_dense': build_forest_dense,
    'forest_pine': build_forest_pine,
    # Mountains
    'mountain_hill': build_mountain_hill,
    'mountain_peak': build_mountain_peak,
    'mountain_alpine': build_mountain_alpine,
    'mountain_range': build_mountain_range,
    # Rocks
    'rock_small': build_rock_small,
    'rock_boulder': build_rock_boulder,
    'rock_crag': build_rock_crag,
    # Caves
    'cave_entrance': build_cave_entrance,
    'cave_mine': build_cave_mine,
    'cave_ruin': build_cave_ruin,
    # Bridges, Rivers, Ponds & Roadside features
    'bridge_wood': build_bridge_wood,
    'bridge_stone': build_bridge_stone,
    'river_segment': build_river_segment,
    'river_bend': build_river_bend,
    'pond': build_pond,
    'ruin_arch': build_ruin_arch,
    'signpost': build_signpost,
    'camp': build_camp,
}

ALL_VOXEL_OBJECT_BUILDERS = {**UPGRADED_TOWN_OBJECTS, **NEW_VOXEL_OBJECTS}
