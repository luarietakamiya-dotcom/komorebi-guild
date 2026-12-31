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
  throw new Error("Unsupported WebP chunk: " + chunk + " in " + filePath);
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

test("全ボクセルオブジェクト（建物・小物・木・森・山・岩・洞窟・川橋地物）が登録され高解像度アセットとマスクが揃う", () => {
  const { voxel, townMasks, sceneryMasks } = loadVoxelEnv();
  const catalog = voxel.objects;

  // Buildings are included verbatim inside the unified catalog.
  for (const id of Object.keys(voxel.buildings)) {
    assert.ok(catalog[id], "building in unified catalog: " + id);
    assert.equal(catalog[id].kind, "building");
  }

  // Required outside-world object categories & specific representative objects.
  const required = {
    street: ["well", "bench", "lamp"],
    tree: ["tree", "cypress", "blossom", "tree_oak_small", "tree_oak_large", "tree_pine", "tree_pine_tall", "tree_birch", "tree_autumn"],
    forest: ["forest_grove", "forest_broadleaf", "forest_dense", "forest_pine"],
    mountain: ["mountain_hill", "mountain_peak", "mountain_alpine", "mountain_range"],
    rock: ["rock_small", "rock_boulder", "rock_crag"],
    cave: ["cave_entrance", "cave_mine", "cave_ruin"],
    bridge: ["bridge_wood", "bridge_stone"],
    water: ["river_segment", "river_bend", "pond"],
    landmark_prop: ["ruin_arch", "signpost", "camp"]
  };
  for (const [group, ids] of Object.entries(required)) {
    for (const id of ids) {
      assert.ok(catalog[id], `missing ${group} object: ${id}`);
    }
  }

  // Every single registered voxel object has unified 1104x1224 (276x306 x 4x4) 16-angle turntable
  // and 16-angle hit masks; watercolor-enabled objects also have 276x306 scenery stamps & masks.
  for (const spec of Object.values(catalog)) {
    assert.ok(spec.name && spec.kind && spec.category && spec.group && spec.size && spec.shape, spec.id);
    assert.ok(spec.footprint > 0, spec.id);
    assert.ok(Array.isArray(townMasks[spec.maskId]) && townMasks[spec.maskId].length === 16, "townMask: " + spec.id);
    const turnPath = path.join(assetsDir, `turn_${spec.id}.webp`);
    assert.ok(fs.existsSync(turnPath), turnPath);
    assert.deepEqual(webpSize(turnPath), [276 * 4, 306 * 4], "unified high-res turntable: " + spec.id);
    if (spec.watercolor) {
      assert.ok(typeof sceneryMasks[spec.maskId] === "string" && sceneryMasks[spec.maskId].length > 0, "sceneryMask: " + spec.id);
      const sceneryPath = path.join(assetsDir, `scenery_${spec.id}.webp`);
      assert.ok(fs.existsSync(sceneryPath), sceneryPath);
      assert.deepEqual(webpSize(sceneryPath), [276, 306], "watercolor stamp: " + spec.id);
    }
  }
});

test("配置側が種類と大きさを指定して自然物・洞窟・地物を再利用配置でき、立体16方位と水彩の両方で破綻しない", async () => {
  const { voxel, maps, calls, ctx } = loadVoxelEnv();

  // Category size variety
  assert.ok(voxel.objectVariants("tree").length >= 9);
  assert.equal(new Set(voxel.objectVariants("tree").map(o => o.size)).size, 3);
  assert.equal(voxel.objectVariants("forest").length, 4);
  assert.equal(voxel.objectVariants("mountain").length, 4);
  assert.equal(voxel.objectVariants("rock").length, 3);
  assert.equal(voxel.objectVariants("cave").length, 3);
  assert.equal(voxel.objectVariants("bridge").length, 2);
  assert.equal(voxel.objectVariants("water").length, 3);

  // Resolving by category + size selects matching dedicated models when available
  assert.equal(voxel.resolveObject("tree", { size: "small" }).id, "tree_oak_small");
  assert.equal(voxel.resolveObject("tree", { size: "large" }).size, "large");
  assert.equal(voxel.resolveObject("forest", { size: "small" }).id, "forest_grove");
  assert.equal(voxel.resolveObject("forest", { size: "large" }).size, "large");
  assert.equal(voxel.resolveObject("mountain", { size: "small" }).id, "mountain_hill");
  assert.equal(voxel.resolveObject("mountain", { size: "medium" }).id, "mountain_peak");
  assert.equal(voxel.resolveObject("mountain", { size: "large" }).size, "large");
  assert.equal(voxel.resolveObject("rock", { size: "small" }).id, "rock_small");
  assert.equal(voxel.resolveObject("rock", { size: "medium" }).id, "rock_boulder");
  assert.equal(voxel.resolveObject("rock", { size: "large" }).id, "rock_crag");
  assert.equal(voxel.resolveObject("cave", { variant: "mine" }).id, "cave_mine");
  assert.equal(voxel.resolveObject("cave", { size: "large" }).id, "cave_ruin");
  assert.equal(voxel.resolveObject("bridge", { variant: "stone" }).id, "bridge_stone");
  assert.equal(voxel.resolveObject("river", { variant: "bend" }).id, "river_bend");

  // Deterministic seed resolution & size-based auto-scaling for arbitrary sizes
  assert.equal(
    voxel.resolveObject("tree", { seed: "north-woods-1" }).id,
    voxel.resolveObject("tree", { seed: "north-woods-1" }).id
  );
  const normalCave = maps.placeObject("cave_entrance", 500, 300);
  const largeCave = maps.placeObject("cave_entrance", 500, 300, { size: "large" });
  const smallCave = maps.placeObject("cave_entrance", 500, 300, { size: "small" });
  assert.equal(normalCave.scale, 1);
  assert.ok(largeCave.scale > normalCave.scale);
  assert.ok(smallCave.scale < normalCave.scale);
  assert.ok(largeCave.radius > normalCave.radius);

  // Explicit scale override and invalid inputs
  assert.equal(maps.placeObject("mountain_alpine", 200, 200, { scale: 1.5 }).scale, 1.5);
  assert.throws(() => voxel.resolveObject("unknown_object_kind"));
  assert.throws(() => voxel.resolveObject("cave", { variant: "portal_spaceship" }));
  assert.throws(() => voxel.resolveObject("tree", { size: "gigantic" }));

  // Mixed world-expansion scene renders cleanly in watercolor mode and across 16-angle terrain mode
  const worldPlacements = [
    maps.placeObject("forest", 220, 260, { size: "large", seed: "west-1" }),
    maps.placeObject("tree", 320, 340, { variant: "birch" }),
    maps.placeObject("tree", 380, 360, { variant: "autumn" }),
    maps.placeObject("mountain", 1040, 180, { variant: "alpine" }),
    maps.placeObject("mountain", 1180, 240, { variant: "range" }),
    maps.placeObject("rock", 460, 440, { size: "medium" }),
    maps.placeObject("cave", 860, 220, { variant: "mine" }),
    maps.placeObject("cave", 960, 260, { variant: "ruin" }),
    maps.placeObject("bridge", 780, 420, { variant: "stone" }),
    maps.placeObject("river", 720, 460, { variant: "straight" }),
    maps.placeObject("pond", 580, 520),
    maps.placeObject("ruin_arch", 420, 540),
    maps.placeObject("signpost", 640, 380),
    maps.placeObject("camp", 500, 480)
  ];

  for (const camera of [null, voxel.townCamera(0), voxel.townCamera(4), voxel.townCamera(11)]) {
    const props = worldPlacements.map(p => voxel.projectProp(p, camera));
    const draw = voxel.scene("town", props, camera);
    await draw.prepare(id => id);
    calls.length = 0;
    draw(ctx, []);
    const prefix = camera ? "turn_" : "scenery_";
    for (const p of props) {
      assert.ok(calls.some(([img]) => img.name === prefix + p.appearance), prefix + p.appearance);
    }
    // Spot-check hit picking on cave, mountain, and forest
    const caveProp = props.find(p => p.object === "cave_mine");
    assert.equal(draw.pickProp(caveProp.x, caveProp.y - 16 * caveProp.scale)?.object, "cave_mine");
    const mtnProp = props.find(p => p.object === "mountain_alpine");
    assert.equal(draw.pickProp(mtnProp.x, mtnProp.y - 24 * mtnProp.scale)?.object, "mountain_alpine");
  }
});

test("既存の町（畑・井戸・ベンチ・街灯・既存の木・セーブデータ）と index.html の script 順を壊さない", async () => {
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);

  const { voxel, maps, calls, ctx } = loadVoxelEnv();
  const s = Guild.initial();
  s.gold = 20000;
  Guild.build(s, "west", "farm");
  Guild.build(s, "east", "inn");
  Guild.build(s, "square", "shop", "alchemy");
  const restored = Guild.restore(JSON.parse(JSON.stringify(s)));
  const built = maps.townAppearances(restored.town);

  for (const camera of [null, voxel.townCamera(0), voxel.townCamera(6)]) {
    const draw = maps.get("town", built, camera);
    await draw.prepare(id => id);
    calls.length = 0;
    draw(ctx, []);
    const prefix = camera ? "turn_" : "scenery_";
    for (const id of ["guild", "farm", "inn", "shop_alchemy", "well", "bench", "lamp"]) {
      assert.ok(calls.some(([img]) => img.name === prefix + id), prefix + id);
    }
    if (camera) {
      for (const treeId of ["tree", "cypress", "blossom"]) {
        assert.ok(calls.some(([img]) => img.name === "turn_" + treeId), "turn_" + treeId);
      }
    }
  }
});
