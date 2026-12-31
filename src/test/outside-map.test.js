const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Guild = require("../engine.js");

const gameDir = path.join(__dirname, "..");
const assetsDir = path.join(gameDir, "assets");

function webpSize(filePath) {
  const data = fs.readFileSync(filePath);
  assert.equal(data.toString("ascii", 0, 4), "RIFF", filePath);
  assert.equal(data.toString("ascii", 8, 12), "WEBP", filePath);
  const chunk = data.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
  }
  if (chunk === "VP8L") {
    const bits = data.readUInt32LE(21);
    return [(bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1];
  }
  if (chunk === "VP8 ") {
    return [data.readUInt16LE(26) & 0x3FFF, data.readUInt16LE(28) & 0x3FFF];
  }
  throw new Error("Unsupported WebP chunk: " + chunk + " in " + filePath);
}

function loadWorldEnv() {
  const calls = [], requests = [], actors = [];
  const noop = () => {};
  const ctx = new Proxy({ drawImage: (...args) => calls.push(args) }, { get: (o, k) => o[k] ?? noop });
  let frame;
  class Picture {
    set src(name) {
      this.name = name;
      requests.push(name);
      const file = path.join(assetsDir, name + ".webp");
      assert.ok(fs.existsSync(file), "missing asset: " + name);
      if (name.startsWith("scenery_") || name.startsWith("turn_")) {
        const [w, h] = webpSize(file);
        this.naturalWidth = w;
        this.naturalHeight = h;
      }
      queueMicrotask(() => this.onload());
    }
  }
  const box = vm.createContext({
    Guild,
    Image: Picture,
    document: { createElement: () => ({ getContext: () => ctx }) },
    requestAnimationFrame: cb => (frame = cb, 1),
    cancelAnimationFrame: noop,
    window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  });
  for (const file of ["icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js"]) {
    vm.runInContext(fs.readFileSync(path.join(gameDir, file), "utf8"), box);
  }
  const api = vm.runInContext("({voxel:GuildVoxel, maps:GuildVoxelMaps, scenery:GuildScenery, stacks:GuildStacks})", box);
  api.stacks.draw = (_ctx, id, _url, x, y, size, angle) => actors.push({ id, x, y, size, angle });
  return { ...api, calls, requests, actors, ctx, frame: now => frame(now) };
}

test("拡張マップの背景アセット（16方位立体地形・水彩地図）と外周オブジェクト配置が揃い、ダンジョン方角と対応する", () => {
  const { voxel, maps } = loadWorldEnv();
  const worldView = voxel.views.world;
  const townView = voxel.views.town;

  assert.ok(worldView.width > townView.width);
  assert.ok(worldView.height > townView.height);
  assert.equal(worldView.width, 2786);
  assert.equal(worldView.height, 1568);
  assert.equal(worldView.offsetX, 696);
  assert.equal(worldView.offsetY, 392);

  // Watercolor world ground and all 16 angles of expanded 3D terrain exist and are valid WebP images.
  const wcGround = path.join(assetsDir, "ground_world.webp");
  assert.ok(fs.existsSync(wcGround), wcGround);
  const [wcW, wcH] = webpSize(wcGround);
  assert.equal(wcW, 2786);
  assert.equal(wcH, 1568);

  for (let step = 0; step < voxel.directions; step++) {
    const p = path.join(assetsDir, `world_terrain_${String(step).padStart(2, "0")}.webp`);
    assert.ok(fs.existsSync(p), p);
    const [w, h] = webpSize(p);
    assert.ok(w >= 1393 && h >= 784, p);
  }

  // All 8 dungeons correspond to an outside region with appropriate voxel objects.
  const entries = maps.outsideEntries();
  assert.ok(entries.length >= 150, "rich natural density");
  assert.ok(entries.length <= 260, "kept lightweight for smooth rendering");

  for (const dungeonId of Object.keys(Guild.dungeons)) {
    const region = Object.values(maps.outsideRegions).find(r => r.dungeon === dungeonId);
    assert.ok(region, "outside region for dungeon: " + dungeonId);
    const inRegion = entries.filter(e => e.region === region.id);
    assert.ok(inRegion.length >= 10, "populated region: " + region.id);
  }

  // Required natural & dungeon categories from Phase 1 are placed outside the town.
  const usedTypes = new Set(entries.map(e => e.type));
  for (const kind of ["tree", "forest", "mountain", "rock", "cave", "bridge", "river", "pond", "ruin_arch", "signpost", "camp"]) {
    assert.ok(usedTypes.has(kind), "outside world uses Phase 1 object type: " + kind);
  }

  // Every outside object lies strictly outside the playable town & outer territory rim
  // and projects cleanly inside the expanded world canvas at all 16 angles.
  for (const entry of entries) {
    const rim = Math.hypot((entry.x - 690) / 1080, (entry.y - 390) / 550);
    assert.ok(rim > 1.02, `outside object too close to town: ${entry.type} (${entry.x},${entry.y})`);
    for (let step = 0; step < voxel.directions; step++) {
      const [sx, sy] = voxel.worldCamera(step).project(entry.x, entry.y, entry.z);
      assert.ok(sx > 20 && sx < worldView.width - 20 && sy > 40 && sy < worldView.height - 20,
        `out of bounds at step ${step}: ${entry.type}`);
    }
  }

  // All curated hero landmarks appear in watercolor mode too, strictly outside the painted town frame.
  const wcProps = maps.outsideProps(null);
  const heroEntries = entries.filter(e => e.hero);
  assert.ok(wcProps.filter(p => p.hero).length === heroEntries.length, "all curated landmarks visible in watercolor mode");
  for (const p of wcProps) {
    const insidePaint =
      p.x > worldView.offsetX + 20 && p.x < worldView.offsetX + townView.width - 20 &&
      p.y > worldView.offsetY + 20 && p.y < worldView.offsetY + townView.height - 20;
    assert.ok(!insidePaint, "outside watercolor prop does not cover inner painted town");
  }
});

test("拡張マップは立体地形・水彩地図の両方で描画でき、外の世界は建設・選択の対象にならない", async () => {
  const { voxel, maps, calls, requests, ctx } = loadWorldEnv();
  const saved = Guild.initial();
  saved.gold = 20000;
  Guild.build(saved, "west", "farm");
  Guild.build(saved, "east", "inn");
  Guild.build(saved, "square", "shop", "alchemy");
  Guild.build(saved, "westPass", "watch");
  const restored = Guild.restore(JSON.parse(JSON.stringify(saved)));
  const built = maps.townAppearances(restored.town);

  for (const camera of [null, voxel.worldCamera(0), voxel.worldCamera(5), voxel.worldCamera(11)]) {
    const draw = maps.get("town", built, camera, "castle", { expanded: true });
    assert.equal(draw.expanded, true);
    await draw.prepare(id => id);
    calls.length = 0;
    draw(ctx, []);

    const expectedGround = camera ? `world_terrain_${String(camera.step).padStart(2, "0")}` : "ground_world";
    assert.ok(requests.includes(expectedGround), expectedGround);

    const prefix = camera ? "turn_" : "scenery_";
    // Both existing town buildings and outside-world objects render in the active mode.
    for (const id of ["guild", "farm", "inn", "shop_alchemy", "forest_dense", "mountain_alpine", "cave_entrance", "cave_mine", "pond", "bridge_stone"]) {
      assert.ok(calls.some(([img]) => img.name === prefix + id), `${prefix}${id} rendered`);
    }

    // Outside-world landmarks & wilderness spots are strictly scenic (not pickable/buildable).
    for (const prop of maps.outsideProps(camera)) {
      assert.equal(draw.plotAtPixel(prop.x, prop.y), undefined, "outside object not a buildable plot");
      assert.equal(draw.targetAtPixel(prop.x, prop.y - 14 * prop.scale), undefined, "outside object not selectable");
    }

    // Inner town plots, hall, hill, and (in 3D mode) outer plots remain selectable at their exact coordinates.
    const { offsetX, offsetY } = voxel.views.world;
    const projectTown = (x, y) => camera ? camera.project(x, y) : [x + offsetX, y + offsetY];
    const [hx, hy] = projectTown(...maps.hallSite);
    assert.equal(draw.targetAtPixel(hx, hy - 20)?.id, "guild");
    const [hillX, hillY] = camera ? maps.hillPoint(camera) : maps.hillPoint(null).map((v, i) => v + (i ? offsetY : offsetX));
    assert.equal(draw.targetAtPixel(hillX, hillY - 10 * (camera?.scale ?? 1))?.id, "hill");

    for (const plot of Guild.plots) {
      const [px, py] = projectTown(...maps.farmTile(plot, 0, 0));
      assert.equal(draw.plotAtPixel(px, py)?.id, plot.id, plot.id);
    }
    if (camera) {
      for (const plot of Guild.outerPlots) {
        const [px, py] = projectTown(...maps.farmTile(plot, 0, 0));
        assert.equal(draw.plotAtPixel(px, py)?.id, plot.id, plot.id);
      }
    }

    // Viewport culling skips offscreen outside props when zoomed into the town to keep rendering light.
    const fullCount = calls.length;
    calls.length = 0;
    draw(ctx, [], null, null, [offsetX, offsetY, offsetX + 1393, offsetY + 784]);
    assert.ok(calls.length < fullCount, `culling reduces draw calls (${calls.length} < ${fullCount})`);
  }
});

test("拡張マップでズーム・ドラッグによる外の世界の閲覧と表示モード切替が動作し、script 順を保つ", async () => {
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);

  const { voxel, maps, scenery, ctx, calls, frame } = loadWorldEnv();
  const { width, height, offsetX, offsetY } = voxel.views.world;
  const viewW = 1393, viewH = 784;
  const events = new Map(), clicks = new Map(), picked = [];
  let zoom = 1.5;
  const viewport = {
    clientWidth: viewW, clientHeight: viewH, scrollLeft: 0, scrollTop: 0,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    style: { setProperty: (k, v) => { if (k === "--town-zoom") zoom = Number(v); } },
    scrollTo(x, y) {
      this.scrollLeft = Math.max(0, Math.min(viewW * (zoom - 1), x));
      this.scrollTop = Math.max(0, Math.min(viewH * (zoom - 1), y));
    },
    querySelector: () => null,
    toggleAttribute() {},
    addEventListener: (k, fn) => events.set(k, fn),
    removeEventListener: k => events.delete(k)
  };
  const canvas = {
    dataset: { scene: "town" }, style: {},
    get clientWidth() { return viewW * zoom; },
    get clientHeight() { return viewH * zoom; },
    closest: () => viewport,
    getContext: () => ctx,
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: -viewport.scrollLeft, top: -viewport.scrollTop, width: viewW * zoom, height: viewH * zoom }),
    addEventListener: (k, fn) => clicks.set(k, fn),
    removeEventListener: k => clicks.delete(k)
  };

  let activeCam = voxel.townCamera(0);
  const stop = scenery.mount(canvas, {
    people: [{ id: "mina", sprite: "mina" }],
    built: { mill: "inn" },
    url: id => id,
    camera: activeCam,
    expanded: true,
    zoom,
    zoomChanged: v => assert.equal(v, zoom),
    turn: delta => { activeCam = voxel.townCamera(activeCam.step + delta); stop.setCamera(activeCam); },
    time: () => 0,
    selectPlot: id => picked.push(id),
    openHall: () => picked.push("hall")
  });

  await maps.get("town", { mill: "inn" }, voxel.worldCamera(0), undefined, { expanded: true }).prepare(id => id);
  frame(0);

  // Initially centered on the town while zoomed at 150%.
  assert.ok(Math.abs(viewport.scrollLeft - viewW * 0.25) < 1);
  assert.ok(Math.abs(viewport.scrollTop - viewH * 0.25) < 1);
  // Backing bitmap stays bounded to 2786x1568 for smooth performance.
  assert.ok(canvas.width <= width && canvas.height <= height);

  // Dragging pans all the way out to the western and eastern wilderness borders.
  const ptr = (name, x, y) => events.get(name)({ button: 0, buttons: 1, target: canvas, pointerId: 1, pointerType: "mouse", clientX: x, clientY: y });
  ptr("pointerdown", 500, 400);
  ptr("pointermove", 1200, 900);
  ptr("pointerup", 1200, 900);
  assert.equal(viewport.scrollLeft, 0);
  assert.equal(viewport.scrollTop, 0);

  ptr("pointerdown", 500, 400);
  ptr("pointermove", -1200, -900);
  ptr("pointerup", -1200, -900);
  assert.ok(Math.abs(viewport.scrollLeft - viewW * (zoom - 1)) < 1);
  assert.ok(Math.abs(viewport.scrollTop - viewH * (zoom - 1)) < 1);

  // Zoom supports full overview (100%) up to close-up (300%).
  stop.setZoom(1);
  assert.equal(zoom, 1);
  stop.setZoom(scenery.maxWorldZoom);
  assert.equal(zoom, 3);
  stop.setZoom(5);
  assert.equal(zoom, 3);

  // Switch between 3D Terrain and Watercolor Map while preserving expanded world rendering.
  stop.setCamera(null);
  await maps.get("town", { mill: "inn" }, null, undefined, { expanded: true }).prepare(id => id);
  stop.setZoom(1);
  calls.length = 0;
  frame(1);
  assert.ok(calls.some(([img]) => img.name === "scenery_cave_entrance"));

  // Clicking an outside cave does not trigger selectPlot; clicking a town plot does.
  function tap(cx, cy) {
    ptr("pointerdown", cx, cy);
    ptr("pointerup", cx, cy);
    clicks.get("click")({ detail: 1, clientX: cx, clientY: cy });
  }
  const cave = maps.outsideProps(null).find(p => p.object === "cave_entrance");
  tap(cave.x * viewW / width, cave.y * viewH / height);
  assert.deepEqual(picked, []);

  const orchard = Guild.plots.find(p => p.id === "orchard");
  const [ox, oy] = maps.farmTile(orchard, 0, 0);
  tap((ox + offsetX) * viewW / width, (oy + offsetY) * viewH / height);
  assert.deepEqual(picked, ["orchard"]);

  stop();
  assert.equal(events.size + clicks.size, 0);
});
