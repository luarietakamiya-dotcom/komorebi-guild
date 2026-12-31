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
  assert.equal(data.toString("ascii", 12, 16), "VP8X", filePath);
  return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
}

function loadVoxelEnv() {
  const calls = [], requests = [];
  const noop = () => {};
  const ctx = new Proxy({ drawImage: (...args) => calls.push(args) }, { get: (o, k) => o[k] ?? noop });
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
    document: { createElement: () => ({ getContext: () => ctx }) }
  });
  for (const file of ["stacks.js", "voxel.js", "voxel-maps.js"]) {
    vm.runInContext(fs.readFileSync(path.join(gameDir, file), "utf8"), box);
  }
  return {
    ...vm.runInContext("({voxel:GuildVoxel, maps:GuildVoxelMaps, townMasks:GuildTownMasks, sceneryMasks:GuildSceneryMasks})", box),
    calls, requests, ctx
  };
}

test("全施設・住居・バリエーションが建物カタログに登録され、高解像度アセットと当たり判定マスクが揃う", () => {
  const { voxel, townMasks, sceneryMasks } = loadVoxelEnv();
  const catalog = voxel.buildings;

  // All implemented game facilities map to registered building components.
  for (const id of Object.keys(Guild.buildings)) assert.ok(catalog[id], "building: " + id);
  for (const id of Object.keys(Guild.landmarks)) assert.ok(catalog[id], "landmark: " + id);
  for (const [id, spec] of Object.entries(Guild.commercialBuildings)) {
    assert.equal(spec.appearance, id, "commercial dedicated appearance: " + id);
    assert.ok(catalog[spec.appearance], "commercial catalog entry: " + id);
  }
  for (const id of ["guild", "shop_armor", "shop_alchemy", "shop_magic"]) {
    assert.ok(catalog[id], "core building: " + id);
  }

  // Every registered building has valid metadata, masks, and high-res assets.
  const upgradedHighRes = [
    ...Object.keys(Guild.landmarks),
    ...Object.keys(Guild.commercialBuildings),
    "school", "bow", "watch", "magic", "wall",
    "house_cottage", "house_townhouse", "house_manor",
    "shop_corner", "inn_lodge", "forge_workshop", "tavern_hall"
  ];
  for (const spec of Object.values(catalog)) {
    assert.ok(spec.name && spec.category && spec.group && spec.size && spec.shape, spec.id);
    assert.ok(spec.footprint > 0, spec.id);
    assert.ok(Array.isArray(townMasks[spec.maskId]) && townMasks[spec.maskId].length === 16, "townMask: " + spec.id);
    const turnPath = path.join(assetsDir, `turn_${spec.id}.webp`);
    assert.ok(fs.existsSync(turnPath), turnPath);
    const [tw, th] = webpSize(turnPath);
    if (upgradedHighRes.includes(spec.id)) {
      assert.deepEqual([tw, th], [276 * 4, 306 * 4], "high-res turntable: " + spec.id);
    }
    if (spec.watercolor) {
      assert.ok(typeof sceneryMasks[spec.maskId] === "string" && sceneryMasks[spec.maskId].length > 0, "sceneryMask: " + spec.id);
      const sceneryPath = path.join(assetsDir, `scenery_${spec.id}.webp`);
      assert.ok(fs.existsSync(sceneryPath), sceneryPath);
      assert.deepEqual(webpSize(sceneryPath), [276, 306], "watercolor stamp: " + spec.id);
    }
  }
});

test("住居や主要施設に大きさ・形の異なる複数パターンがあり、種類指定で再利用配置できる", async () => {
  const { voxel, calls, ctx } = loadVoxelEnv();

  // Houses have small/medium/large distinct shapes
  const houses = voxel.buildingVariants("house");
  assert.equal(houses.length, 3);
  assert.equal(new Set(houses.map(h => h.size)).size, 3);
  assert.equal(new Set(houses.map(h => h.shape)).size, 3);

  // Core categories have multiple variations
  for (const group of ["shop", "inn", "tavern", "forge", "school", "defense", "landmark", "commercial"]) {
    assert.ok(voxel.buildingVariants(group).length >= 2, "variants for " + group);
  }

  // Resolution by exact ID, variant name, index, and deterministic seed
  assert.equal(voxel.resolveBuilding("house", { variant: "manor" }).id, "house_manor");
  assert.equal(voxel.resolveBuilding("inn", { variant: "lodge" }).id, "inn_lodge");
  assert.equal(voxel.resolveBuilding("shop", { variant: "corner" }).id, "shop_corner");
  assert.equal(voxel.resolveBuilding("forge", { variant: "workshop" }).id, "forge_workshop");
  assert.equal(voxel.resolveBuilding("tavern", { variant: "hall" }).id, "tavern_hall");
  assert.equal(voxel.resolveBuilding("house", { index: 1 }).id, "house_townhouse");
  assert.equal(voxel.resolveBuilding("house", { index: 4 }).id, "house_townhouse");
  assert.equal(voxel.resolveBuilding("house", { seed: "lot-7" }).id, voxel.resolveBuilding("house", { seed: "lot-7" }).id);
  assert.throws(() => voxel.resolveBuilding("nonexistent"));
  assert.throws(() => voxel.resolveBuilding("house", { variant: "spaceship" }));

  // Reusable placeBuilding props prepare, render, and pick accurately in both watercolor and 16-angle views
  const placements = [
    voxel.placeBuilding("house", 400, 320, { variant: "cottage", scale: 1 }),
    voxel.placeBuilding("house", 560, 360, { variant: "manor", scale: 1 }),
    voxel.placeBuilding("florist", 720, 410, { scale: 1 }),
    voxel.placeBuilding("inn", 880, 450, { variant: "lodge", scale: 1 }),
    voxel.placeBuilding("cathedral", 1010, 220, { scale: 1.2 })
  ];
  for (const camera of [null, voxel.townCamera(0), voxel.townCamera(5)]) {
    const props = placements.map(p => {
      const copy = { ...p };
      if (camera) {
        copy.depth = camera.depth(copy.x, copy.y);
        [copy.x, copy.y] = camera.project(copy.x, copy.y, copy.z);
        copy.scale *= camera.scale;
        copy.radius *= camera.scale;
      }
      return copy;
    });
    const draw = voxel.scene("town", props, camera);
    await draw.prepare(id => id);
    calls.length = 0;
    draw(ctx, []);
    for (const p of props) {
      const expected = (camera || !voxel.buildings[p.building].watercolor ? "turn_" : "scenery_") + p.appearance;
      assert.ok(calls.some(([img]) => img.name === expected), expected);
      const hit = draw.pickProp(p.x, p.y - 24 * p.scale);
      assert.equal(hit?.building, p.building, "pick " + p.building);
    }
  }
});

test("既存セーブの商業施設・特別建築・通常施設を壊さず専用建物で描画し、index.html の script 順を保つ", async () => {
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);

  // Old save compatibility: saved commercial plots and landmarks restore identically and draw dedicated art.
  const { voxel, maps, calls, ctx } = loadVoxelEnv();
  const s = Guild.initial();
  s.gold = 20000;
  Guild.build(s, "west", "florist");
  Guild.build(s, "east", "spaInn");
  Guild.build(s, "square", "cafe");
  Guild.build(s, "mill", "theater");
  Guild.buildLandmark(s, "observatory");
  const snapshot = JSON.stringify(s);
  const restored = Guild.restore(JSON.parse(snapshot));
  assert.deepEqual(restored.town.plots, { west: "florist", east: "spaInn", square: "cafe", mill: "theater" });
  assert.equal(restored.town.landmark, "observatory");

  const built = maps.townAppearances(restored.town);
  for (const camera of [null, voxel.townCamera(2)]) {
    const draw = maps.get("town", built, camera, restored.town.landmark);
    await draw.prepare(id => id);
    calls.length = 0;
    draw(ctx, []);
    const prefix = camera ? "turn_" : "scenery_";
    for (const kind of ["florist", "spaInn", "cafe", "theater"]) {
      assert.ok(calls.some(([img]) => img.name === prefix + kind), prefix + kind);
    }
    assert.ok(calls.some(([img]) => img.name === "turn_observatory"));
  }
});
