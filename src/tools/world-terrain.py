"""Generate seamless expanded 3D terrain (16 angles) and watercolor world ground.

Extends Komorebi Village continuously into the surrounding wilds (forests,
mountains, rocky ridges, caves, river valleys, ponds and trails) while keeping
the inner town layout, parcels, roads and river intact.
"""
import json
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter

GAME = Path(__file__).resolve().parents[1]
ASSETS = GAME / 'assets'

# Expanded plan coordinates centered on the town origin (690, 390).
# One plan texel spans 2 reference pixels east and 2 reference pixels south,
# matching tools/town-terrain.py density across the full 4500x2300 world span.
LEFT, TOP = -1560, -760
W, H = 2250, 1150
Y, X = np.mgrid[0:H, 0:W] * 2
X += LEFT
Y += TOP

OX, OY = 690.0, 390.0
WORLD_W, WORLD_H = 2786, 1568
OFFSET_X, OFFSET_Y = 696, 392
# 3D terrain baked at 0.80x of logical world (2228x1254) for crisp detail + light size.
TERRAIN_OUT_W, TERRAIN_OUT_H = 2228, 1254

rng = np.random.default_rng(20261230)


def noise(radius, shape=(H, W), gen=rng):
    n = gaussian_filter(gen.normal(size=shape), radius)
    return n / (n.std() + 1e-8)


def coords(points):
    return [(round((x - LEFT) / 2), round((y - TOP) / 2)) for x, y in points]


def layout():
    script = """
    const fs=require('fs'), vm=require('vm'), c=vm.createContext({Guild:require('./engine.js'),
      document:{createElement:()=>({getContext:()=>({})})}});
    for(const file of ['voxel.js','voxel-maps.js']) vm.runInContext(fs.readFileSync(file,'utf8'),c);
    const raw=vm.runInContext(`({lots:[...GuildVoxelMaps.clearings.values()].map(l=>l.edge),
      outposts:[...Guild.outerPlots,...Guild.defenseSpots].map(p=>GuildVoxelMaps.territoryClearings.get(p.id).edge),
      cameras:Array.from({length:GuildVoxel.directions},(_,i)=>GuildVoxel.townCamera(i)),
      view:GuildVoxel.views.town,
      roads:Object.values(GuildVoxelMaps.get('town').routes).map(r=>r.points.map(p=>
        GuildVoxel.projectGround(...p,0,GuildVoxel.views.town))),
      raids:[...Object.values(Guild.raidRoads),...Object.values(Guild.territoryRoads)]})`,c);
    process.stdout.write(JSON.stringify(raw));
    """
    return json.loads(subprocess.check_output(['node', '-e', script], cwd=GAME))


# Curated outer expedition trails continuing seamlessly from the 5 territoryRoads rims.
OUTER_TRAILS = [
    # West road -> Mossy Forest Cave (moss)
    [(-380, 424), (-490, 418), (-625, 400), (-770, 376), (-920, 348), (-1060, 330)],
    # Southwest footpath -> Lily Hollow Pond (hollow)
    [(-490, 418), (-555, 488), (-615, 575), (-658, 668)],
    # North road -> Frost Peaks pass & northern stone bridge (spire)
    [(750, -156), (725, -245), (710, -340), (748, -420), (855, -430), (960, -455), (1080, -495)],
    # Northwest wilderness trail -> Eclipse Ridge (eclipse)
    [(710, -340), (540, -365), (340, -370), (110, -375), (-140, -385), (-380, -395)],
    # East road -> Amber Mine entrance (mine)
    [(1756, 452), (1885, 442), (2020, 412), (2155, 378), (2285, 346), (2395, 332)],
    # East-southeast ridge trail -> Caldera Crags (caldera)
    [(2020, 412), (2125, 495), (2210, 588), (2265, 675)],
    # Riverside road -> Silver Canal lower bridge & ruins (canal)
    [(1414, 794), (1490, 875), (1555, 965), (1600, 1055), (1665, 1130)],
    # South road -> Starlight Archive ruins (archive)
    [(685, 937), (665, 1025), (650, 1120), (662, 1210), (692, 1272)],
]

# Outer biome hills (x, y, rx, ry, height) surrounding the town beyond R = 1080.
OUTER_HILLS = [
    # Northern & northeastern alpine foothills (Frost Peaks / spire)
    (820, -560, 290, 145, 52),
    (1220, -490, 320, 160, 56),
    (1590, -340, 280, 140, 52),
    (360, -520, 270, 130, 48),
    (1860, -140, 260, 130, 46),
    # Northwest ancient ridge (Eclipse Ridge / eclipse)
    (-220, -430, 270, 130, 46),
    (-620, -360, 290, 145, 52),
    (-980, -150, 260, 130, 42),
    # Western mossy woodland swells (Mossy Woods / moss)
    (-1120, 180, 260, 140, 36),
    (-1240, 470, 250, 130, 34),
    (-890, 160, 210, 110, 28),
    (-850, 510, 220, 115, 24),
    # Eastern rocky foothills & crags (Amber Mine / mine & Caldera / caldera)
    (2160, 110, 270, 135, 48),
    (2480, 290, 290, 145, 52),
    (2340, 680, 290, 145, 50),
    (2040, 840, 240, 120, 38),
    # Southern rolling hills (Starlight Ruins / archive & Silver Canal / canal)
    (1180, 1190, 260, 130, 36),
    (710, 1290, 270, 130, 34),
    (210, 1210, 260, 130, 34),
    (-260, 1060, 250, 125, 32),
    (-980, 850, 240, 120, 28),
]


def build_height_and_terrain(plan):
    lots = Image.new('L', (W, H))
    outposts = Image.new('L', (W, H))
    for edge in plan['outposts']:
        ImageDraw.Draw(outposts).polygon(coords(edge), fill=255)
    outpost = np.asarray(outposts) > 0
    lots.paste(outposts)
    for edge in plan['lots']:
        ImageDraw.Draw(lots).polygon(coords(edge), fill=255)
    lot = np.asarray(lots) > 0

    road_lines = list(plan['roads']) + [
        [(161, 425), (160, 380), (165, 327), (178, 301), (210, 258), (246, 216), (295, 184), (354, 180)],
        [(404, 198), (455, 203), (501, 204), (529, 210), (546, 230), (568, 259), (592, 282), (620, 298), (657, 308)],
        [(272, 315), (230, 316), (180, 316)],
        [(361, 225), (385, 238), (431, 257)],
        [(418, 364), (374, 340), (366, 316), (374, 293), (402, 273), (437, 257), (491, 241), (543, 230)],
        [(391, 566), (373, 575), (342, 567), (302, 548), (259, 520), (214, 480), (181, 440), (175, 424)],
        [(379, 575), (432, 597), (489, 618), (557, 633), (610, 640), (646, 647), (667, 643)],
        [(658, 320), (651, 346), (655, 374), (669, 398), (712, 407), (756, 425), (786, 453), (783, 479), (782, 512)],
        [(782, 512), (748, 531), (701, 552), (678, 571), (667, 606), (666, 642)],
        [(970, 579), (1010, 567), (1043, 553), (1058, 530), (1051, 506), (1031, 486), (996, 466), (951, 451),
         (913, 447), (873, 449), (828, 456), (787, 462)],
        [(1241, 383), (1254, 408), (1250, 440), (1233, 463), (1210, 480)],
        [(332, 164), (361, 145), (410, 130), (464, 114), (501, 127), (527, 146), (510, 175), (501, 204)],
    ]
    roads = Image.new('L', (W, H))
    for road in road_lines:
        pts = np.array(road)
        curve = np.stack((0.75 * pts[:-1] + 0.25 * pts[1:], 0.25 * pts[:-1] + 0.75 * pts[1:]), axis=1)
        smooth = np.vstack((pts[0], curve.reshape(-1, 2), pts[-1]))
        ImageDraw.Draw(roads).line(coords(smooth), fill=255, width=1)
    for road in plan['raids']:
        ImageDraw.Draw(roads).line(coords([p[:2] for p in road]), fill=255, width=1)

    trails = Image.new('L', (W, H))
    for trail in OUTER_TRAILS:
        pts = np.array(trail)
        curve = np.stack((0.75 * pts[:-1] + 0.25 * pts[1:], 0.25 * pts[:-1] + 0.75 * pts[1:]), axis=1)
        smooth = np.vstack((pts[0], curve.reshape(-1, 2), pts[-1]))
        ImageDraw.Draw(trails).line(coords(smooth), fill=255, width=1)

    road_d = distance_transform_edt(np.asarray(roads) == 0, sampling=(2, 1))
    trail_d = distance_transform_edt(np.asarray(trails) == 0, sampling=(2, 1))
    any_road_d = np.minimum(road_d, trail_d)
    plaza_r = np.hypot(X - 635, (Y - 470) * 2)

    fleck, wash, bloom = noise(0.8), noise(9), noise(24)
    # Continuous world landmass out to ~2x town radius with organic shoreline.
    town_rim = np.hypot((X - OX) / 1080.0, (Y - OY) / 550.0)
    world_rim = np.hypot((X - OX) / 2140.0, (Y - OY) / 1070.0) + np.clip(0.014 * bloom + 0.006 * wash, -0.022, 0.022)
    island = world_rim < 1.0

    # Continuous river extending north into the alpine valley and southeast down the canal valley.
    river_y = [-820, -680, -540, -420, -300, -192, -115, -62, 0, 55, 124, 175, 235, 280, 330, 395, 465, 550, 660, 784, 988, 1120, 1260, 1410, 1600]
    river_x_pts = [965, 935, 900, 872, 882, 875, 850, 820, 764, 775, 675, 715, 806, 875, 910, 1028, 1128, 1258, 1330, 1392, 1490, 1575, 1670, 1775, 1890]
    river_x = PchipInterpolator(river_y, river_x_pts)(Y)
    river_width = 43 + 6 * np.sin(Y / 54) + 2.5 * wash + np.clip((Y - 880) * 0.018, 0, 14) - np.clip((-220 - Y) * 0.016, 0, 11)
    river_d = np.abs(X - river_x) - river_width

    # Southwest hidden woodland pond & brook (Lily Hollow / hollow).
    pond_d = (np.hypot((X + 695) / 108.0, (Y - 745) / 52.0) - 1.0) * 78.0 + 3.0 * wash
    brook_im = Image.new('L', (W, H))
    ImageDraw.Draw(brook_im).line(coords([(-535, 665), (-615, 712), (-695, 745), (-810, 795), (-945, 865)]), fill=255, width=1)
    brook_d = distance_transform_edt(np.asarray(brook_im) == 0, sampling=(2, 1)) - (12 + 2.2 * wash)
    hollow_water_d = np.minimum(pond_d, brook_d)
    water_d = np.minimum(river_d, hollow_water_d)

    near_lot = distance_transform_edt(~lot, sampling=(2, 1))
    water_d = np.maximum(water_d, 13 - near_lot)
    water = water_d < 0
    bank = np.clip((water_d + 3) / 22, 0, 1)

    # Town bridges (unchanged) + outer stone bridge on northern river crossing.
    bridge_y = 267 - (X - 865) * 0.064
    upper_bridge = (X >= 742) & (X <= 896) & (np.abs(Y + 62) < 8)
    north_outer_bridge = (X >= 808) & (X <= 936) & (np.abs(Y + 430) < 9)
    bridge = ((np.abs(Y - bridge_y) < 8) & (X > 775) & (X < 970)) | upper_bridge | north_outer_bridge
    bridge_y = np.where(upper_bridge, -62, np.where(north_outer_bridge, -430, bridge_y))

    # Elevation: exact original 17 town hills + outer biome hills.
    hill = np.zeros((H, W))
    town_hills = [
        (405, 103, 143, 66, 35), (1010, 150, 151, 85, 48), (263, 486, 102, 59, 20),
        (411, 623, 126, 70, 29), (986, 637, 114, 63, 37), (1158, 243, 124, 74, 29),
        (147, 327, 74, 91, 22), (580, 85, 84, 59, 34),
        (-209, 281, 152, 51, 44), (-184, 395, 101, 40, 40), (1495, 243, 140, 72, 48),
        (1545, 365, 101, 44, 45), (405, -67, 145, 70, 46), (321, 29, 76, 60, 38),
        (517, 872, 118, 62, 42), (770, 744, 130, 80, 38), (967, 769, 113, 57, 38),
    ]
    for x, y, a, b, h_val in town_hills + OUTER_HILLS:
        hill += h_val * np.maximum(0, 1 - ((X - x) / a) ** 2 - ((Y - y) / b) ** 2) ** 1.35

    hill = np.minimum(hill, 0.42 * np.minimum(near_lot, np.minimum(road_d, trail_d * 1.15 + 6)))
    hill *= np.clip((near_lot - 2) / 28, 0, 1) * np.clip((any_road_d - 12) / 24, 0, 1) * bank
    height = np.rint((hill - 16 * (1 - bank)) / 4).astype(int) * 4
    height[lot] = 0
    height = np.clip(height, -16, 56)

    # Biome weight maps (active outside the inner town so the town palette stays untouched).
    outer_blend = np.clip((town_rim - 0.92) / 0.35, 0, 1)
    ux = (X - OX) / 2140.0
    vy = (Y - OY) / 1070.0
    angle = np.arctan2(vy, ux)  # 0=E, pi/2=S, pi=W, -pi/2=N

    def sector_weight(center_deg, width_deg):
        d = np.abs(np.arctan2(np.sin(angle - math.radians(center_deg)), np.cos(angle - math.radians(center_deg))))
        return outer_blend * np.clip(1.0 - d / math.radians(width_deg), 0, 1) ** 1.5

    w_forest_west = sector_weight(185, 65)      # Mossy west woods + NW deep forest
    w_alpine_north = sector_weight(-72, 65)     # North-northeast alpine highlands
    w_rocky_east = sector_weight(10, 58)        # East Amber mine + SE caldera crags
    w_hollow_sw = sector_weight(138, 42)        # Southwest Lily Hollow meadow
    w_south_hills = sector_weight(82, 52)       # South Starlight ruins & canal valley

    # Natural washes, pigment granulation & gentle biome color shifts.
    tone = 0.99 + 0.026 * wash + 0.035 * bloom + 0.014 * fleck
    meadow = np.array([179.0, 192.0, 123.0]) * tone[:, :, None]
    meadow += np.clip(bloom, -2, 2)[:, :, None] * [4, 1, -4]
    meadow += np.clip(wash + bloom, -2, 2)[:, :, None] * [5, 1, -6]
    # Apply subtle watercolor biome shifts strictly in the outer world.
    meadow += w_forest_west[:, :, None] * [-19, -8, -11]
    meadow += w_alpine_north[:, :, None] * [-8, -1, 14]
    meadow += w_rocky_east[:, :, None] * [10, -5, -10]
    meadow += w_hollow_sw[:, :, None] * [6, 8, -2]
    meadow += w_south_hills[:, :, None] * [8, 3, -5]

    # Grazing light over the hills, with taller grass at parcel boundaries.
    dy, dx = np.gradient(hill)
    meadow += np.clip(-dx * 0.45 - dy * 0.28, -1, 1)[:, :, None] * [20, 16, 12]
    margin = distance_transform_edt(lot, sampling=(2, 1))
    hedge = lot & (margin < 4.0 + 1.5 * wash)
    meadow[hedge] *= 0.93
    meadow[outpost] = 0.55 * meadow[outpost] + 0.45 * np.array([207, 203, 143])
    meadow[hedge & outpost] *= 0.86
    meadow += (height / 56.0)[:, :, None] * [17, 10, 4]
    # Pale limestone/granite highlight on the tallest outer alpine & eastern hilltops.
    rock_crest = outer_blend * np.clip((height - 34) / 22.0, 0, 1) * (w_alpine_north + w_rocky_east + 0.25)
    meadow = meadow * (1 - 0.32 * rock_crest[:, :, None]) + np.array([194, 191, 174]) * (0.32 * rock_crest[:, :, None])

    stone = np.array([205.0, 183.0, 146.0]) * (1 + 0.03 * wash + 0.035 * fleck)[:, :, None]
    dirt = np.array([194.0, 174.0, 134.0]) * (1 + 0.035 * wash + 0.03 * fleck)[:, :, None]
    color = meadow.copy()
    path = (road_d < 6 + 0.7 * wash) & ~lot
    color[path] = stone[path]
    color[(road_d > 5) & path] *= 0.91
    trail_mask = (trail_d < 5.2 + 0.9 * wash) & ~lot & ~path & ~water
    color[trail_mask] = 0.82 * dirt[trail_mask] + 0.18 * meadow[trail_mask]

    plaza = (plaza_r < 130) & ~lot
    polar = np.arctan2((Y - 470) * 2, X - 635)
    ring = np.floor(plaza_r / 12)
    joint = (plaza_r % 12 < 1.7) | (((polar / math.tau * (6 + ring * 5) + ring * 0.39) % 1) < 0.055)
    color[plaza] = stone[plaza] * np.where(joint[plaza], 0.86, 1.04)[:, None]
    rose = plaza_r < 8 + 15 * (0.5 + 0.5 * np.cos(polar * 8)) ** 2
    color[rose] = [166, 148, 114]

    water_tone = 0.98 + 0.038 * wash + 0.030 * fleck + 0.06 * np.cos(Y / 21 + X / 37)
    stream = np.array([92.0, 156.0, 167.0]) * water_tone[:, :, None]
    stream += np.clip(1 + water_d / 32, 0, 1)[:, :, None] * [46, 33, 17]
    color[water] = stream[water]
    shore = (water_d >= 0) & (water_d < 13) & ~lot
    color[shore] = (np.array([168, 169, 133]) * tone[:, :, None])[shore]

    paint = Image.fromarray(np.uint8(np.clip(color, 0, 255)))
    ink = ImageDraw.Draw(paint)
    # Grass tufts, ripples, and wildflower clusters across the entire world.
    for _ in range(52000):
        x, y = rng.integers([0, 0], [W, H])
        if not island[y, x]:
            continue
        if water[y, x]:
            if rng.random() < 0.31:
                ink.arc((x - 3, y - 1, x + int(rng.integers(3, 10)), y + 2), 10, 155, fill=(158, 204, 200))
        elif not path[y, x] and not plaza[y, x] and not trail_mask[y, x]:
            col = [(158, 175, 111), (205, 203, 133), (218, 210, 151), (151, 170, 105)][int(rng.integers(4))]
            ink.point((x, y), fill=col)
            if bloom[y, x] > 0.85 and rng.random() < 0.52:
                ink.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(219, 204, 145))
                ink.point((x, y - 1), fill=(237, 224, 182))
    for _ in range(55000):
        x, y = rng.integers([2, 2], [W - 2, H - 2])
        if not island[y, x]:
            continue
        if -4 < water_d[y, x] < 7 and not bridge[y, x]:
            w_p = int(rng.integers(1, 4))
            ink.ellipse((x - w_p, y - 1, x + w_p, y + 1), fill=(147, 153, 132))
            ink.line((x - w_p, y - 1, x, y - 1), fill=(209, 201, 167))
        elif hedge[y, x] and bloom[y, x] + wash[y, x] > -0.3:
            for dx_p, dy_p in rng.integers(-3, 4, (5, 2)):
                ink.point((x + int(dx_p), y + int(dy_p)), fill=(231, 215, 168) if dx_p % 2 else (156, 172, 103))

    # Original hedged cropland strips around the town margins.
    for cx, cy, rx, ry in [(530, 130, 50, 20), (1063, 226, 79, 22), (428, 624, 65, 14), (1164, 299, 42, 14)]:
        for y in range((cy - ry - TOP) // 2, (cy + ry - TOP) // 2 + 1):
            for x in range((cx - rx - LEFT) // 2, (cx + rx - LEFT) // 2 + 1):
                if not (0 <= y < H and 0 <= x < W):
                    continue
                u, v = X[y, x] - cx, Y[y, x] - cy
                if abs(u + 0.60 * v) > rx or abs(v - 0.14 * u) > ry or lot[y, x] or path[y, x] or water[y, x]:
                    continue
                furrow = (u * 0.72 + v * 0.95 + 1.4 * math.sin(v / 12)) % 8
                base = (152, 137, 91) if furrow < 1.6 else (185, 170, 105) if furrow < 3 else (189, 181, 122)
                if 3 <= furrow < 5 and (x + y) % 3:
                    base = (207, 194, 133)
                ink.point((x, y), fill=tuple(int(k * tone[y, x]) for k in base))
    for edge in plan['outposts']:
        for x, y in coords(edge)[::2]:
            ink.ellipse((x - 2, y - 1, x + 2, y + 2), fill=(131, 125, 97))
            ink.line((x - 1, y - 1, x + 1, y - 1), fill=(228, 216, 178))

    color_arr = np.array(paint)
    return {
        'color': color_arr,
        'height': height,
        'island': island,
        'world_rim': world_rim,
        'town_rim': town_rim,
        'bridge': bridge,
        'bridge_y': bridge_y,
        'water': water,
        'water_d': water_d,
        'any_road_d': any_road_d,
        'near_lot': near_lot,
        'wash': wash,
        'fleck': fleck,
    }


def bake_3d_views(terrain, plan):
    """Build horizontal strata and composite 16 camera views of the expanded world."""
    height = terrain['height']
    island = terrain['island']
    world_rim = terrain['world_rim']
    bridge = terrain['bridge']
    bridge_y = terrain['bridge_y']
    color = terrain['color']
    wash = terrain['wash']
    fleck = terrain['fleck']

    z_levels = list(range(-36, 57, 4))
    layers = []
    for z in z_levels:
        footprint = island & (world_rim < 1.0 - max(0, -z - 4) * 0.0007 + 0.002 * np.sin(z / 8))
        solid = footprint & (height >= z)
        deck = bridge & (z in (-4, 0))
        pier = bridge & (((X - 785) % 48) < 9) & (z < 0) & (z >= -16)
        top = solid & (height == z)
        side_tone = 0.99 + 0.047 * wash + 0.038 * fleck + 0.06 * np.sin((X + Y) / 68 + z / 9)
        rock = [147, 137, 103] if z < -16 else [172, 157, 117]
        rgb = np.uint8(np.clip(np.array(rock) * side_tone[:, :, None], 0, 255))
        if z in (-32, -20, -8):
            rgb = np.uint8(rgb * 0.92)
        rgb[top] = color[top]
        rgb[pier] = [143, 134, 110]
        rgb[deck] = [145, 113, 78] if z == -4 else [193, 161, 112]
        if z == 0:
            seams = deck & (((X - 775) % 10 < 2) | (np.abs(Y - bridge_y) > 5.8))
            rgb[seams] = [143, 119, 86]
        hidden = distance_transform_edt(footprint & (height > z)) > 7
        visible = (solid & ~hidden) | deck | pier
        rgba = np.dstack((rgb, visible.astype('uint8') * 255))
        rgba[~visible] = 0
        layers.append((z, Image.fromarray(rgba)))

    # Warm parchment backdrop matching town_terrain_*.webp.
    sx = TERRAIN_OUT_W / WORLD_W
    sy = TERRAIN_OUT_H / WORLD_H
    yy, xx = np.mgrid[:TERRAIN_OUT_H, :TERRAIN_OUT_W]
    r = np.clip((np.hypot(xx - TERRAIN_OUT_W / 2, yy - TERRAIN_OUT_H * 0.52) - 180) / (TERRAIN_OUT_W * 0.54 - 180), 0, 1)
    paper = np.empty((TERRAIN_OUT_H, TERRAIN_OUT_W, 3), dtype='uint8')
    for ch, cols in enumerate(zip((230, 228, 206), (245, 240, 222), (250, 245, 232))):
        paper[:, :, ch] = np.interp(r, [0, 0.83, 1], cols)

    for camera in plan['cameras']:
        canvas = Image.fromarray(paper).convert('RGBA')
        a, b, c, d, ox_cam, oy_cam = camera['matrix']
        # Shift town camera into expanded world frame, then scale to output bitmap size.
        ox_w = (ox_cam + OFFSET_X) * sx
        oy_w = (oy_cam + OFFSET_Y) * sy
        a_s, b_s, c_s, d_s = a * sx, b * sy, c * sx, d * sy
        ox_p = ox_w + a_s * LEFT + c_s * TOP
        oy_p = oy_w + b_s * LEFT + d_s * TOP
        inv = np.linalg.inv([[2 * a_s, 2 * c_s], [2 * b_s, 2 * d_s]])
        for z, layer in layers:
            top = oy_p - z * camera['scale'] * sy
            offset = inv @ [-ox_p, -top]
            values = (inv[0, 0], inv[0, 1], offset[0], inv[1, 0], inv[1, 1], offset[1])
            plane = layer.transform((TERRAIN_OUT_W, TERRAIN_OUT_H), Image.Transform.AFFINE, values, Image.Resampling.BILINEAR)
            box = plane.getbbox()
            if box:
                crop = plane.crop(box)
                for thickness in (3, 2, 1, 0):
                    canvas.alpha_composite(crop, (box[0], box[1] + round(thickness * camera['scale'] * sy)))
        out = ASSETS / f'world_terrain_{camera["step"]:02}.webp'
        canvas.convert('RGB').save(out, quality=83, method=4)
        print(out, flush=True)


def smooth_polyline(points, samples=60):
    """Smooth a polyline with PCHIP/Catmull-Rom style interpolation for organic curves."""
    pts = np.asarray(points, dtype=float)
    if len(pts) < 3:
        return [(float(p[0]), float(p[1])) for p in pts]
    seg = np.hypot(np.diff(pts[:, 0]), np.diff(pts[:, 1]))
    t = np.concatenate([[0.0], np.cumsum(seg)])
    if t[-1] <= 0:
        return [(float(p[0]), float(p[1])) for p in pts]
    ts = np.linspace(0, t[-1], samples)
    xs = PchipInterpolator(t, pts[:, 0])(ts)
    ys = PchipInterpolator(t, pts[:, 1])(ts)
    return list(zip(xs.tolist(), ys.tolist()))


def bake_watercolor_world():
    """Create seamless 2786x1568 watercolor world ground around ground_town.webp."""
    wc_rng = np.random.default_rng(20261231)
    mw, mh = WORLD_W // 2, WORLD_H // 2  # 1393 x 784
    gy, gx = np.mgrid[0:mh, 0:mw].astype(float)
    wx = gx * 2.0
    wy = gy * 2.0

    fleck = noise(0.7, (mh, mw), wc_rng)
    mid = noise(3.2, (mh, mw), wc_rng)
    wash = noise(9.0, (mh, mw), wc_rng)
    bloom = noise(24.0, (mh, mw), wc_rng)

    cx, cy = WORLD_W / 2.0, WORLD_H / 2.0
    ux = (wx - cx) / 1393.0
    vy = (wy - cy) / 784.0
    angle = np.arctan2(vy, ux)
    dist = np.hypot(ux, vy)

    def sector(deg, span):
        d = np.abs(np.arctan2(np.sin(angle - math.radians(deg)), np.cos(angle - math.radians(deg))))
        return np.clip((dist - 0.34) / 0.30, 0, 1) * np.clip(1.0 - d / math.radians(span), 0, 1) ** 1.4

    s_west = sector(185, 65)
    s_north = sector(-72, 65)
    s_east = sector(10, 58)
    s_sw = sector(138, 44)
    s_south = sector(82, 54)

    # Rich sunlit watercolor meadow washes matching ground_town.webp's golden-olive foliage & grass.
    tone = 0.97 + 0.042 * wash + 0.055 * bloom + 0.028 * mid + 0.018 * fleck
    bg = np.array([176.0, 185.0, 118.0]) * tone[:, :, None]
    bg += np.clip(bloom, -2, 2)[:, :, None] * [9, 5, -7]
    bg += np.clip(mid, -2, 2)[:, :, None] * [-5, -3, -4]
    bg += s_west[:, :, None] * [-24, -11, -13]
    bg += s_north[:, :, None] * [-9, 1, 15]
    bg += s_east[:, :, None] * [14, -5, -12]
    bg += s_sw[:, :, None] * [7, 10, -2]
    bg += s_south[:, :, None] * [11, 4, -8]

    # Rolling watercolor hill shading + mottled tree-canopy ground shadows.
    hill_w = np.zeros((mh, mw))
    for px, py, rx, ry, h_val in [
        (1392.5 + 0.60 * (x - OX), 783.0 + 0.60 * (y - OY), a * 0.62, b * 0.62, h_val)
        for x, y, a, b, h_val in OUTER_HILLS
    ]:
        hill_w += h_val * np.maximum(0, 1 - ((wx - px) / rx) ** 2 - ((wy - py) / ry) ** 2) ** 1.35
    dy, dx = np.gradient(hill_w)
    bg += np.clip(-dx * 0.72 - dy * 0.50, -1, 1)[:, :, None] * [24, 20, 14]
    bg += np.clip(hill_w / 58.0, 0, 1)[:, :, None] * [15, 10, 4]
    # Soft sunlit golden meadow patches & cool shaded hollows for painterly depth.
    dapple = np.clip(wash * 0.7 + mid * 0.5, -1.5, 1.5)
    bg += np.maximum(0, dapple)[:, :, None] * [11, 10, 2]
    bg += np.minimum(0, dapple)[:, :, None] * [12, 8, 6]

    # Organic curved rivers connecting seamlessly to ground_town.webp's top & lower-right exits.
    river_im = Image.new('L', (mw, mh))
    rdraw = ImageDraw.Draw(river_im)
    upper_pts = smooth_polyline([(1428, 420), (1446, 368), (1488, 312), (1506, 255), (1522, 185), (1562, 105), (1592, 20), (1610, -20)], 80)
    rdraw.line([(x / 2, y / 2) for x, y in upper_pts], fill=255, width=1)
    lower_pts = smooth_polyline([(2045, 1035), (2125, 1088), (2215, 1152), (2320, 1218), (2425, 1295), (2545, 1388), (2680, 1480), (2810, 1565)], 90)
    rdraw.line([(x / 2, y / 2) for x, y in lower_pts], fill=255, width=1)
    # Slender curving Silver Canal stream flowing gently into the main river downstream.
    canal_im = Image.new('L', (mw, mh))
    canal_pts = smooth_polyline([(1810, 1345), (1880, 1280), (1955, 1235), (2060, 1205), (2165, 1185), (2260, 1180)], 60)
    ImageDraw.Draw(canal_im).line([(x / 2, y / 2) for x, y in canal_pts], fill=255, width=1)

    river_d = distance_transform_edt(np.asarray(river_im) == 0) * 2.0 - (32 + 5.5 * np.sin(wy / 34 + wx / 70) + 4.5 * wash)
    canal_d = distance_transform_edt(np.asarray(canal_im) == 0) * 2.0 - (14 + 2.5 * wash)

    # Southwest Lily Hollow pond & gently curving woodland brook centered at (561, 996).
    pond_d = (np.hypot((wx - 561) / 62.0, (wy - 996) / 30.0) - 1.0) * 48.0 + 4.5 * wash + 2.0 * mid
    brook_im = Image.new('L', (mw, mh))
    brook_pts = smooth_polyline([(675, 950), (625, 968), (561, 996), (485, 1028), (420, 1072), (355, 1125)], 50)
    ImageDraw.Draw(brook_im).line([(x / 2, y / 2) for x, y in brook_pts], fill=255, width=1)
    brook_d = distance_transform_edt(np.asarray(brook_im) == 0) * 2.0 - (9.5 + 2.2 * wash)
    water_d = np.minimum(np.minimum(river_d, canal_d), np.minimum(pond_d, brook_d))
    water = water_d < 0

    # Organic meandering roads continuing from ground_town.webp's exits.
    road_im = Image.new('L', (mw, mh))
    pdraw = ImageDraw.Draw(road_im)
    wc_roads = [
        # West road -> Mossy Forest Cave (310, 742) & fork to Lily Hollow (561, 996)
        [(720, 818), (645, 812), (555, 795), (465, 774), (382, 756), (322, 746)],
        [(615, 806), (602, 855), (586, 902), (576, 945)],
        # North road -> Northern bridge (1500, 291) & Alpine peaks / Eclipse ridge
        [(958, 416), (985, 355), (1055, 315), (1185, 298), (1345, 296), (1492, 292), (1625, 275)],
        [(1055, 315), (945, 304), (825, 312), (710, 322), (635, 325)],
        # East road -> Amber Mine (2440, 743) & Caldera crags (2352, 981)
        [(2065, 640), (2145, 658), (2230, 686), (2325, 718), (2408, 740)],
        [(2215, 682), (2265, 755), (2312, 835), (2342, 912)],
        # South road -> Starlight Archive ruins (1398, 1320)
        [(1241, 1158), (1256, 1218), (1298, 1268), (1350, 1298), (1394, 1318)],
        # Riverside path -> Silver Canal stone bridge (1935, 1233)
        [(1848, 1158), (1882, 1196), (1928, 1226), (1990, 1246)],
    ]
    for pts in wc_roads:
        curved = smooth_polyline(pts, 45)
        pdraw.line([(x / 2, y / 2) for x, y in curved], fill=255, width=1)
    road_d = distance_transform_edt(np.asarray(road_im) == 0) * 2.0

    # Paint shaded grassy road verges, warm stone paths, stony shores, and watercolor streams.
    verge = np.clip((20.0 - road_d) / 8.0, 0, 1) * np.clip((road_d - 9.0) / 5.0, 0, 1) * (~water)
    bg *= (1.0 - 0.09 * verge[:, :, None])
    stone = np.array([214.0, 196.0, 158.0]) * (1 + 0.035 * wash + 0.032 * fleck)[:, :, None]
    road_alpha = np.clip((11.5 + 1.8 * wash - road_d) / 4.5, 0, 1) * (~water)
    bg = bg * (1 - road_alpha[:, :, None]) + stone * road_alpha[:, :, None]

    shore_alpha = np.clip((17.0 - water_d) / 17.0, 0, 1) * (water_d >= 0)
    shore_col = np.array([186.0, 184.0, 146.0]) * tone[:, :, None]
    bg = bg * (1 - 0.72 * shore_alpha[:, :, None]) + shore_col * (0.72 * shore_alpha[:, :, None])

    w_tone = 0.98 + 0.048 * wash + 0.032 * fleck + 0.07 * np.cos(wy / 18 + wx / 32)
    stream = np.array([92.0, 160.0, 192.0]) * w_tone[:, :, None]
    stream += np.clip(1 + water_d / 28.0, 0, 1)[:, :, None] * [58, 44, 24]
    bg[water] = stream[water]

    # Painterly grass tufts, soft foliage dapples, river pebbles, ripples and wildflowers.
    outer_im = Image.fromarray(np.uint8(np.clip(bg, 0, 255)))
    pen = ImageDraw.Draw(outer_im, 'RGBA')
    # Soft olive/moss brush dabs to give organic painterly texture matching ground_town.webp.
    for _ in range(4200):
        x, y = int(wc_rng.integers(4, mw - 4)), int(wc_rng.integers(4, mh - 4))
        if water[y, x] or road_d[y, x] < 16:
            continue
        rx, ry = int(wc_rng.integers(4, 14)), int(wc_rng.integers(3, 9))
        shade = [(142, 164, 96, 32), (196, 198, 126, 30), (124, 148, 86, 26), (218, 210, 148, 28)][int(wc_rng.integers(4))]
        pen.ellipse((x - rx, y - ry, x + rx, y + ry), fill=shade)
    for _ in range(42000):
        x, y = int(wc_rng.integers(2, mw - 2)), int(wc_rng.integers(2, mh - 2))
        if water[y, x]:
            if wc_rng.random() < 0.36:
                pen.arc((x - 4, y - 1, x + int(wc_rng.integers(3, 11)), y + 2), 10, 155, fill=(210, 236, 242, 190))
        elif -3 < water_d[y, x] < 11:
            if wc_rng.random() < 0.32:
                w_p = int(wc_rng.integers(1, 4))
                pen.ellipse((x - w_p, y - 1, x + w_p, y + 1), fill=(154, 156, 134, 195))
        elif road_d[y, x] > 14:
            col = [(144, 165, 98, 185), (202, 200, 130, 175), (222, 214, 152, 175), (132, 154, 92, 185)][int(wc_rng.integers(4))]
            pen.point((x, y), fill=col)
            if bloom[y, x] > 0.72 and wc_rng.random() < 0.42:
                pen.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(238, 230, 186, 200))

    full = np.asarray(outer_im.resize((WORLD_W, WORLD_H), Image.Resampling.BICUBIC)).astype(float)
    grain = noise(1.2, (WORLD_H, WORLD_W), wc_rng) * 3.8
    full = np.clip(full + grain[:, :, None], 0, 255)

    # Seamlessly feather ground_town.webp into (OFFSET_X, OFFSET_Y) with organic rounded corners
    # so the rectangular transition disappears while keeping all 13 town plots 100% crisp.
    town_img = np.asarray(Image.open(ASSETS / 'ground_town.webp').convert('RGB')).astype(float)
    th, tw, _ = town_img.shape
    ty, tx = np.mgrid[0:th, 0:tw].astype(float)
    edge_noise = noise(22.0, (th, tw), wc_rng) * 26.0 + noise(7.0, (th, tw), wc_rng) * 8.0
    # Signed distance inside a softly rounded inset box (keeps x in [120..1275], y in [95..685] at 100%).
    hx, hy, rad = tw / 2.0 - 72.0, th / 2.0 - 48.0, 95.0
    qx = np.abs(tx - tw / 2.0) - (hx - rad)
    qy = np.abs(ty - th / 2.0) - (hy - rad)
    sdf = np.hypot(np.maximum(qx, 0.0), np.maximum(qy, 0.0)) + np.minimum(np.maximum(qx, qy), 0.0) - rad
    alpha = np.clip((-sdf + 48.0 + edge_noise) / 96.0, 0.0, 1.0)
    # Also ensure outer 18px pale edge of ground_town is always faded out.
    hard_x = np.minimum(np.clip((tx - 16.0) / 30.0, 0.0, 1.0), np.clip((tw - 1 - tx - 16.0) / 30.0, 0.0, 1.0))
    hard_y = np.minimum(np.clip((ty - 8.0) / 26.0, 0.0, 1.0), np.clip((th - 1 - ty - 8.0) / 26.0, 0.0, 1.0))
    alpha = alpha * hard_x * hard_y
    alpha = alpha * alpha * (3.0 - 2.0 * alpha)

    patch = full[OFFSET_Y:OFFSET_Y + th, OFFSET_X:OFFSET_X + tw]
    full[OFFSET_Y:OFFSET_Y + th, OFFSET_X:OFFSET_X + tw] = patch * (1.0 - alpha[:, :, None]) + town_img * alpha[:, :, None]

    # Soft warm watercolor paper vignette along the outer rim of the 2786x1568 world.
    fy, fx = np.mgrid[0:WORLD_H, 0:WORLD_W].astype(float)
    edge_d = np.minimum(np.minimum(fx, WORLD_W - 1 - fx) / 76.0, np.minimum(fy, WORLD_H - 1 - fy) / 52.0)
    vig = np.clip(edge_d + noise(18.0, (WORLD_H, WORLD_W), wc_rng) * 0.14, 0, 1)
    vig = vig * vig * (3.0 - 2.0 * vig)
    parchment = np.array([245.0, 240.0, 222.0])
    full = full * vig[:, :, None] + parchment * (1.0 - vig[:, :, None])

    out = ASSETS / 'ground_world.webp'
    Image.fromarray(np.uint8(np.clip(full, 0, 255))).save(out, quality=85, method=4)
    print(out, flush=True)


def sample_height(terrain, x, y):
    ix = int(np.clip(round((x - LEFT) / 2), 0, W - 1))
    iy = int(np.clip(round((y - TOP) / 2), 0, H - 1))
    return int(terrain['height'][iy, ix])


def generate_outside_objects(terrain):
    """Compose curated dungeon-aligned landmarks + natural organic filler outside the town."""
    # Curated hero landmarks aligned loosely with the 8 dungeons & 5 outer roads.
    # Every hero landmark lies strictly outside both the 3D outer territory (R > 1080)
    # AND the central watercolor town rectangle so it appears in both views.
    curated = [
        # --- 1. Mossy West Woods (moss: 苔むす森の洞) ---
        dict(type="cave", variant="entrance", size="large", x=-1115, y=322, scale=1.42, region="mossWoods", dungeon="moss"),
        dict(type="signpost", x=-575, y=424, scale=1.08, region="mossWoods", dungeon="moss"),
        dict(type="camp", x=-705, y=342, scale=1.18, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="dense", size="large", x=-1290, y=250, scale=1.75, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="dense", size="large", x=-1045, y=185, scale=1.65, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="broadleaf", size="medium", x=-1220, y=460, scale=1.62, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="broadleaf", size="medium", x=-880, y=235, scale=1.55, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="dense", size="large", x=-845, y=495, scale=1.52, region="mossWoods", dungeon="moss"),
        dict(type="forest", variant="grove", size="small", x=-650, y=245, scale=1.42, region="mossWoods", dungeon="moss"),
        dict(type="tree", variant="oak_large", size="large", x=-965, y=425, scale=1.35, region="mossWoods", dungeon="moss"),
        dict(type="rock", variant="boulder", size="medium", x=-1010, y=370, scale=1.15, region="mossWoods", dungeon="moss"),
        dict(type="rock", variant="small", size="small", x=-1180, y=372, scale=1.05, region="mossWoods", dungeon="moss"),

        # --- 2. Lily Hollow (hollow: 鈴蘭の隠れ沢) ---
        dict(type="pond", x=-695, y=745, scale=1.45, region="lilyHollow", dungeon="hollow"),
        dict(type="bridge", variant="wood", x=-580, y=694, scale=1.18, region="lilyHollow", dungeon="hollow"),
        dict(type="river", variant="bend", x=-845, y=805, scale=1.15, region="lilyHollow", dungeon="hollow"),
        dict(type="tree", variant="birch", x=-795, y=682, scale=1.22, region="lilyHollow", dungeon="hollow"),
        dict(type="tree", variant="birch", x=-560, y=812, scale=1.18, region="lilyHollow", dungeon="hollow"),
        dict(type="tree", variant="oak_small", size="small", x=-660, y=835, scale=1.12, region="lilyHollow", dungeon="hollow"),
        dict(type="forest", variant="grove", size="small", x=-990, y=715, scale=1.52, region="lilyHollow", dungeon="hollow"),
        dict(type="forest", variant="broadleaf", size="medium", x=-515, y=1015, scale=1.55, region="lilyHollow", dungeon="hollow"),
        dict(type="forest", variant="grove", size="small", x=-815, y=945, scale=1.48, region="lilyHollow", dungeon="hollow"),
        dict(type="rock", variant="small", size="small", x=-745, y=795, scale=1.06, region="lilyHollow", dungeon="hollow"),

        # --- 3. Amber East Mines (mine: 琥珀の廃鉱) ---
        dict(type="cave", variant="mine", size="medium", x=2435, y=324, scale=1.40, region="amberMines", dungeon="mine"),
        dict(type="signpost", x=1960, y=445, scale=1.08, region="amberMines", dungeon="mine"),
        dict(type="camp", x=2120, y=338, scale=1.18, region="amberMines", dungeon="mine"),
        dict(type="mountain", variant="peak", size="medium", x=2540, y=215, scale=1.95, region="amberMines", dungeon="mine"),
        dict(type="mountain", variant="hill", size="small", x=2200, y=185, scale=1.65, region="amberMines", dungeon="mine"),
        dict(type="rock", variant="crag", size="large", x=2325, y=235, scale=1.35, region="amberMines", dungeon="mine"),
        dict(type="rock", variant="boulder", size="medium", x=2295, y=405, scale=1.18, region="amberMines", dungeon="mine"),
        dict(type="tree", variant="autumn", x=2045, y=310, scale=1.24, region="amberMines", dungeon="mine"),
        dict(type="tree", variant="autumn", x=2185, y=458, scale=1.20, region="amberMines", dungeon="mine"),
        dict(type="forest", variant="grove", size="small", x=2050, y=145, scale=1.48, region="amberMines", dungeon="mine"),

        # --- 4. Caldera East-Southeast Crags (caldera: 紅蓮の鋳造殿) ---
        dict(type="cave", variant="entrance", size="medium", x=2290, y=720, scale=1.36, region="calderaCrags", dungeon="caldera"),
        dict(type="mountain", variant="range", size="large", x=2445, y=585, scale=2.05, region="calderaCrags", dungeon="caldera"),
        dict(type="mountain", variant="peak", size="medium", x=2160, y=830, scale=1.88, region="calderaCrags", dungeon="caldera"),
        dict(type="rock", variant="crag", size="large", x=2390, y=795, scale=1.38, region="calderaCrags", dungeon="caldera"),
        dict(type="rock", variant="boulder", size="medium", x=2145, y=672, scale=1.18, region="calderaCrags", dungeon="caldera"),
        dict(type="tree", variant="autumn", x=2065, y=588, scale=1.20, region="calderaCrags", dungeon="caldera"),
        dict(type="forest", variant="pine", size="large", x=1965, y=895, scale=1.58, region="calderaCrags", dungeon="caldera"),

        # --- 5. Silver Canal Lower Valley (canal: 銀泉の地下水路) ---
        dict(type="bridge", variant="stone", x=1595, y=1140, scale=1.22, region="silverCanal", dungeon="canal"),
        dict(type="cave", variant="ruin", size="large", x=1745, y=1115, scale=1.36, region="silverCanal", dungeon="canal"),
        dict(type="ruin_arch", x=1470, y=1185, scale=1.26, region="silverCanal", dungeon="canal"),
        dict(type="river", variant="straight", x=1690, y=1265, scale=1.18, region="silverCanal", dungeon="canal"),
        dict(type="forest", variant="grove", size="small", x=1315, y=1225, scale=1.55, region="silverCanal", dungeon="canal"),
        dict(type="tree", variant="birch", x=1455, y=1085, scale=1.18, region="silverCanal", dungeon="canal"),
        dict(type="rock", variant="boulder", size="medium", x=1815, y=1025, scale=1.18, region="silverCanal", dungeon="canal"),

        # --- 6. Starlight South Ruins (archive: 星灯りの大書庫) ---
        dict(type="cave", variant="ruin", size="large", x=700, y=1285, scale=1.40, region="starRuins", dungeon="archive"),
        dict(type="ruin_arch", x=565, y=1240, scale=1.30, region="starRuins", dungeon="archive"),
        dict(type="signpost", x=625, y=1115, scale=1.08, region="starRuins", dungeon="archive"),
        dict(type="mountain", variant="hill", size="small", x=945, y=1275, scale=1.68, region="starRuins", dungeon="archive"),
        dict(type="mountain", variant="hill", size="small", x=285, y=1215, scale=1.65, region="starRuins", dungeon="archive"),
        dict(type="forest", variant="grove", size="small", x=430, y=1175, scale=1.52, region="starRuins", dungeon="archive"),
        dict(type="forest", variant="broadleaf", size="medium", x=1095, y=1215, scale=1.60, region="starRuins", dungeon="archive"),
        dict(type="tree", variant="birch", x=795, y=1210, scale=1.22, region="starRuins", dungeon="archive"),
        dict(type="tree", variant="autumn", x=485, y=1295, scale=1.22, region="starRuins", dungeon="archive"),
        dict(type="rock", variant="boulder", size="medium", x=815, y=1320, scale=1.16, region="starRuins", dungeon="archive"),

        # --- 7. Frost North-Northeast Peaks (spire: 霜天の観星塔) ---
        dict(type="mountain", variant="alpine", size="large", x=1195, y=-505, scale=2.15, region="frostPeaks", dungeon="spire"),
        dict(type="mountain", variant="alpine", size="large", x=820, y=-555, scale=2.08, region="frostPeaks", dungeon="spire"),
        dict(type="mountain", variant="range", size="large", x=1530, y=-400, scale=2.10, region="frostPeaks", dungeon="spire"),
        dict(type="mountain", variant="peak", size="medium", x=1905, y=-275, scale=1.92, region="frostPeaks", dungeon="spire"),
        dict(type="mountain", variant="range", size="large", x=425, y=-545, scale=2.02, region="frostPeaks", dungeon="spire"),
        dict(type="bridge", variant="stone", x=872, y=-430, scale=1.20, region="frostPeaks", dungeon="spire"),
        dict(type="forest", variant="pine", size="large", x=1075, y=-375, scale=1.65, region="frostPeaks", dungeon="spire"),
        dict(type="forest", variant="pine", size="large", x=1380, y=-330, scale=1.62, region="frostPeaks", dungeon="spire"),
        dict(type="forest", variant="pine", size="large", x=615, y=-425, scale=1.58, region="frostPeaks", dungeon="spire"),
        dict(type="tree", variant="pine_tall", size="large", x=995, y=-455, scale=1.36, region="frostPeaks", dungeon="spire"),
        dict(type="tree", variant="pine", x=1665, y=-270, scale=1.26, region="frostPeaks", dungeon="spire"),
        dict(type="rock", variant="crag", size="large", x=1265, y=-435, scale=1.32, region="frostPeaks", dungeon="spire"),

        # --- 8. Eclipse Northwest Deep Ridge (eclipse: 無明の星喰宮) ---
        dict(type="cave", variant="ruin", size="large", x=-580, y=-390, scale=1.40, region="eclipseRidge", dungeon="eclipse"),
        dict(type="ruin_arch", x=-435, y=-365, scale=1.26, region="eclipseRidge", dungeon="eclipse"),
        dict(type="mountain", variant="alpine", size="large", x=-345, y=-490, scale=2.05, region="eclipseRidge", dungeon="eclipse"),
        dict(type="mountain", variant="range", size="large", x=-745, y=-310, scale=1.98, region="eclipseRidge", dungeon="eclipse"),
        dict(type="mountain", variant="peak", size="medium", x=35, y=-495, scale=1.92, region="eclipseRidge", dungeon="eclipse"),
        dict(type="forest", variant="dense", size="large", x=-975, y=-150, scale=1.72, region="eclipseRidge", dungeon="eclipse"),
        dict(type="forest", variant="pine", size="large", x=-145, y=-405, scale=1.62, region="eclipseRidge", dungeon="eclipse"),
        dict(type="forest", variant="pine", size="large", x=235, y=-435, scale=1.58, region="eclipseRidge", dungeon="eclipse"),
        dict(type="rock", variant="crag", size="large", x=-655, y=-450, scale=1.32, region="eclipseRidge", dungeon="eclipse"),
        dict(type="tree", variant="pine_tall", size="large", x=-835, y=-200, scale=1.35, region="eclipseRidge", dungeon="eclipse"),
    ]

    entries = []
    occupied = []  # (x, y, clearance)
    for item in curated:
        x, y = item['x'], item['y']
        z = 0 if item['type'] in ('bridge', 'river', 'pond') else sample_height(terrain, x, y)
        rec = {**item, 'z': z, 'hero': True}
        entries.append(rec)
        clear = 115 if item['type'] in ('mountain', 'cave', 'forest', 'pond') else 75
        occupied.append((x, y, clear))

    # Procedurally scatter natural forests, trees, hills and rocks in the remaining outer space
    # to create lush, natural density while staying strictly outside the town & roads/rivers.
    scatter_rng = np.random.default_rng(20261230)
    town_rim = terrain['town_rim']
    world_rim = terrain['world_rim']
    water_d = terrain['water_d']
    any_road_d = terrain['any_road_d']
    height = terrain['height']

    region_palettes = {
        'mossWoods': [
            ('forest', 'dense', 'large', 0.22),
            ('forest', 'broadleaf', 'medium', 0.24),
            ('tree', 'oak_large', 'large', 0.18),
            ('tree', 'oak_small', 'small', 0.14),
            ('tree', 'oak', 'medium', 0.12),
            ('rock', 'small', 'small', 0.10),
        ],
        'lilyHollow': [
            ('forest', 'grove', 'small', 0.20),
            ('forest', 'broadleaf', 'medium', 0.18),
            ('tree', 'birch', 'medium', 0.24),
            ('tree', 'oak_small', 'small', 0.16),
            ('tree', 'oak', 'medium', 0.12),
            ('rock', 'small', 'small', 0.10),
        ],
        'amberMines': [
            ('mountain', 'hill', 'small', 0.16),
            ('rock', 'crag', 'large', 0.16),
            ('rock', 'boulder', 'medium', 0.20),
            ('tree', 'autumn', 'medium', 0.22),
            ('tree', 'pine', 'medium', 0.14),
            ('forest', 'grove', 'small', 0.12),
        ],
        'calderaCrags': [
            ('mountain', 'peak', 'medium', 0.18),
            ('rock', 'crag', 'large', 0.22),
            ('rock', 'boulder', 'medium', 0.20),
            ('tree', 'autumn', 'medium', 0.20),
            ('forest', 'pine', 'large', 0.20),
        ],
        'silverCanal': [
            ('forest', 'grove', 'small', 0.26),
            ('tree', 'birch', 'medium', 0.22),
            ('tree', 'oak', 'medium', 0.22),
            ('tree', 'oak_small', 'small', 0.16),
            ('rock', 'small', 'small', 0.14),
        ],
        'starRuins': [
            ('forest', 'grove', 'small', 0.24),
            ('forest', 'broadleaf', 'medium', 0.20),
            ('tree', 'birch', 'medium', 0.18),
            ('tree', 'autumn', 'medium', 0.16),
            ('mountain', 'hill', 'small', 0.10),
            ('rock', 'boulder', 'medium', 0.12),
        ],
        'frostPeaks': [
            ('mountain', 'peak', 'medium', 0.18),
            ('mountain', 'hill', 'small', 0.14),
            ('forest', 'pine', 'large', 0.26),
            ('tree', 'pine_tall', 'large', 0.20),
            ('tree', 'pine', 'medium', 0.14),
            ('rock', 'boulder', 'medium', 0.08),
        ],
        'eclipseRidge': [
            ('forest', 'dense', 'large', 0.24),
            ('forest', 'pine', 'large', 0.24),
            ('tree', 'pine_tall', 'large', 0.18),
            ('mountain', 'hill', 'small', 0.14),
            ('rock', 'crag', 'large', 0.10),
            ('rock', 'boulder', 'medium', 0.10),
        ],
    }

    def region_for(x, y):
        deg = math.degrees(math.atan2((y - OY) / 1070.0, (x - OX) / 2140.0))
        if -120 <= deg < -25:
            return 'frostPeaks'
        if -25 <= deg < 20:
            return 'amberMines'
        if 20 <= deg < 55:
            return 'calderaCrags'
        if 55 <= deg < 85:
            return 'silverCanal'
        if 85 <= deg < 125:
            return 'starRuins'
        if 125 <= deg < 162:
            return 'lilyHollow'
        if deg >= 162 or deg < -152:
            return 'mossWoods'
        return 'eclipseRidge'

    dungeon_for = {
        'mossWoods': 'moss', 'lilyHollow': 'hollow', 'amberMines': 'mine',
        'calderaCrags': 'caldera', 'silverCanal': 'canal', 'starRuins': 'archive',
        'frostPeaks': 'spire', 'eclipseRidge': 'eclipse',
    }

    # Target ~135 natural filler objects (total ~215 outside objects: lush & fast!)
    target_filler = 135
    added = 0
    for _ in range(11000):
        ix = int(scatter_rng.integers(30, W - 30))
        iy = int(scatter_rng.integers(30, H - 30))
        # Strictly outside the town + outer territory (town_rim >= 1.06) and inside the world rim.
        if town_rim[iy, ix] < 1.06 or world_rim[iy, ix] > 0.92:
            continue
        if water_d[iy, ix] < 30 or any_road_d[iy, ix] < 34:
            continue
        px, py = int(X[iy, ix]), int(Y[iy, ix])
        region = region_for(px, py)
        palette = region_palettes[region]
        probs = [p[3] for p in palette]
        choice = palette[int(scatter_rng.choice(len(palette), p=probs))]
        kind, variant, size, _ = choice
        # Avoid putting huge mountains right against the town border; keep them farther out.
        if kind == 'mountain' and world_rim[iy, ix] < 0.74:
            continue
        min_clear = 124 if kind in ('mountain', 'forest') else 66
        if any(math.hypot(px - ox, 2.0 * (py - oy)) < max(min_clear, oc) for ox, oy, oc in occupied):
            continue
        if kind == 'mountain':
            scale = round(float(scatter_rng.uniform(1.48, 1.88)), 2)
        elif kind == 'forest':
            scale = round(float(scatter_rng.uniform(1.28, 1.62)), 2)
        elif kind == 'tree':
            scale = round(float(scatter_rng.uniform(1.02, 1.32)), 2)
        else:
            scale = round(float(scatter_rng.uniform(0.95, 1.24)), 2)
        entries.append({
            'type': kind,
            'variant': variant,
            'size': size,
            'x': px,
            'y': py,
            'z': int(height[iy, ix]),
            'scale': scale,
            'region': region,
            'dungeon': dungeon_for[region],
        })
        occupied.append((px, py, min_clear * 0.85))
        added += 1
        if added >= target_filler:
            break

    print(f'Generated {len(entries)} outside world objects ({len(curated)} curated + {added} natural filler).', flush=True)
    return entries


def splice_into_voxel_maps(entries):
    rows = [
        [e['type'], e.get('variant') or '', e.get('size') or '', e['x'], e['y'], e['z'], e['scale'], e['region'], e['dungeon'], 1 if e.get('hero') else 0]
        for e in entries
    ]
    maps = GAME / 'voxel-maps.js'
    text = maps.read_text()
    marker = '// Generated by tools/town-terrain.py'
    before, after = text.split(marker, 1)
    if '// Generated by tools/world-terrain.py' in before:
        before = before.split('// Generated by tools/world-terrain.py')[0].rstrip() + '\n\n'
    else:
        before = before.rstrip() + '\n\n'
    block = '// Generated by tools/world-terrain.py\nconst GuildOutsideWorld = ' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n\n'
    maps.write_text(before + block + marker + after)
    print(f'Spliced {len(rows)} entries into {maps}', flush=True)


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--watercolor-only', action='store_true', help='regenerate ground_world.webp only')
    parser.add_argument('--objects-only', action='store_true', help='regenerate outside world object placements only')
    opts = parser.parse_args()
    if opts.watercolor_only:
        bake_watercolor_world()
        return
    plan = layout()
    print('Building expanded world terrain...', flush=True)
    terrain = build_height_and_terrain(plan)
    if not opts.objects_only:
        bake_3d_views(terrain, plan)
        bake_watercolor_world()
    entries = generate_outside_objects(terrain)

    out_json = GAME / 'tools' / 'outside_world_data.json'
    out_json.write_text(json.dumps(entries, ensure_ascii=False, separators=(',', ':')))
    print(out_json, flush=True)
    splice_into_voxel_maps(entries)


if __name__ == '__main__':
    main()
