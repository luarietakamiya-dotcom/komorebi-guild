const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const G = require("../engine.js");

const gameDir = path.join(__dirname, "..");
const assetsDir = path.join(gameDir, "assets");
const reload = s => G.restore(JSON.parse(JSON.stringify(s)));

function loadMapEnv() {
  const ops = [], drawCalls = [], requests = [];
  const noop = () => {};
  const ctx = new Proxy({
    ellipse: (...args) => ops.push(["ellipse", ...args]),
    lineTo: (...args) => ops.push(["lineTo", ...args]),
    stroke: () => ops.push(["stroke"]),
    fill: () => ops.push(["fill"]),
    drawImage: (...args) => drawCalls.push(args)
  }, { get: (o, k) => o[k] ?? noop });
  class Picture {
    set src(name) {
      this.name = name;
      requests.push(name);
      const file = path.join(assetsDir, name + ".webp");
      assert.ok(fs.existsSync(file), "missing asset: " + name);
      this.naturalWidth = 276;
      this.naturalHeight = 306;
      queueMicrotask(() => this.onload());
    }
  }
  const box = vm.createContext({
    Guild: G,
    Image: Picture,
    document: { createElement: () => ({ getContext: () => ctx }) },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: noop,
    window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  });
  for (const file of ["icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js"]) {
    vm.runInContext(fs.readFileSync(path.join(gameDir, file), "utf8"), box);
  }
  return { ...vm.runInContext("({voxel:GuildVoxel, maps:GuildVoxelMaps})", box), ops, drawCalls, requests, ctx };
}

test("街の外に相応の費用で砦を建設・増築・解体でき、拡張マップ（16方位3D・水彩）に表示され旧セーブも壊れない", async () => {
  // Script order & terminology checks.
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);
  const appSrc = fs.readFileSync(path.join(gameDir, "app.js"), "utf8");
  const engineSrc = fs.readFileSync(path.join(gameDir, "engine.js"), "utf8");
  assert.ok(!/野良/.test(appSrc) && !/野良/.test(engineSrc), "uses 一般冒険者 instead of 野良");

  // Initial guild cannot afford fort construction right away (substantial cost).
  const s = G.initial();
  const quote0 = G.fortBuildQuote(s, "amberMines");
  assert.ok(quote0.cost >= 2900, "substantial construction cost");
  assert.match(quote0.reason, /足りません/);
  assert.throws(() => G.buildFort(s, "amberMines"), /足りません/);

  // Fund guild and build fort in Amber Mines.
  s.gold = 12000;
  const goldBefore = s.gold;
  const fort = G.buildFort(s, "amberMines");
  assert.equal(s.gold, goldBefore - quote0.cost);
  assert.equal(fort.level, 1);
  assert.equal(fort.hp, 100);
  assert.equal(fort.maxHP, 100);
  assert.equal(s.territories.zones.amberMines.observedWeek, s.week);
  assert.ok(s.guildProgress.feats.some(f => f.kind === "fortBuilt"));
  assert.ok(G.territorySnapshot(s, "amberMines").fort);

  // Upgrade to Lv.2 increases capacity and max HP.
  const up = G.fortUpgradeQuote(s, "amberMines");
  assert.equal(up.nextSpec.level, 2);
  G.upgradeFort(s, "amberMines");
  assert.equal(fort.level, 2);
  assert.equal(fort.maxHP, 140);
  assert.equal(G.fortSnapshot(s, "amberMines").maxGarrison, 3);

  // Expanded map projection & rendering in both 16-angle 3D and watercolor modes.
  const { voxel, maps, ops, drawCalls, ctx } = loadMapEnv();
  const worldView = voxel.views.world;
  const townView = voxel.views.town;
  for (const id of Object.keys(G.territoryDefs)) {
    assert.ok(G.fortSites[id], "fort site defined for: " + id);
    const [wx, wy] = maps.fortPoint(id, null);
    const insidePaint =
      wx > worldView.offsetX + 20 && wx < worldView.offsetX + townView.width - 20 &&
      wy > worldView.offsetY + 20 && wy < worldView.offsetY + townView.height - 20;
    assert.ok(!insidePaint, "watercolor fort sits outside inner painted town: " + id);
    for (let step = 0; step < voxel.directions; step++) {
      const [sx, sy] = maps.fortPoint(id, voxel.worldCamera(step));
      assert.ok(sx > 60 && sx < worldView.width - 60 && sy > 60 && sy < worldView.height - 60,
        `3D fort in bounds at step ${step}: ${id}`);
    }
  }

  const built = maps.townAppearances(s.town);
  const fortMap = { amberMines: { territoryId: "amberMines", level: fort.level, damaged: false, sprite: "bow" } };
  for (const cam of [null, voxel.worldCamera(0), voxel.worldCamera(6)]) {
    const draw = maps.get("town", built, cam, null, { expanded: true, forts: fortMap });
    await draw.prepare(id => id);
    drawCalls.length = 0;
    draw(ctx, []);
    const prefix = cam ? "turn_" : "scenery_";
    assert.ok(drawCalls.some(([img]) => img.name === prefix + "wall"), "fort bastion wall rendered: " + prefix);
    assert.ok(drawCalls.some(([img]) => img.name === prefix + "bow"), "Lv.2 fort tower rendered: " + prefix);

    ops.length = 0;
    maps.drawFortOverlay(ctx, [{ id: "amberMines", operational: true, damaged: false, supplied: true, garrisonCount: 2, maxGarrison: 3 }], cam, 1.2);
    assert.ok(ops.filter(o => o[0] === "ellipse").length >= 5, "draws fort aura, bastion pad and garrison pips");
  }

  // Legacy save without forts restores cleanly and is idempotent.
  const old = G.initial();
  G.depart(old);
  G.step(old);
  const trip = structuredClone(old.trip);
  delete old.forts;
  const migrated = reload(old);
  assert.deepEqual(migrated.trip, trip);
  assert.ok(migrated.forts && typeof migrated.forts.sites === "object");
  assert.deepEqual(reload(migrated), migrated);

  // Dismantle recalls garrison and refunds salvage gold.
  G.assignToFort(s, "amberMines", "gald");
  const goldPreDismantle = s.gold;
  const res = G.dismantleFort(s, "amberMines");
  assert.ok(res.refund > 0);
  assert.equal(s.gold, goldPreDismantle + res.refund);
  assert.equal(G.isGarrisoned(s, "gald"), false);
  assert.equal(s.forts.sites.amberMines, undefined);
});

test("所属冒険者を砦に配置・解除でき、配置中は街を離れている扱いになる", () => {
  const s = G.initial();
  s.gold = 10000;
  G.buildFort(s, "mossWoods");
  assert.ok(s.party.includes("gald"));

  // Assign Gald to West Moss Woods fort.
  G.assignToFort(s, "mossWoods", "gald");
  assert.equal(G.isGarrisoned(s, "gald"), true);
  assert.equal(G.fortOfMember(s, "gald").territoryId, "mossWoods");
  assert.equal(G.awayMember(s, "gald"), true, "garrisoned adventurer counts as away from town");
  assert.equal(G.available(s, G.person(s, "gald")), false, "garrisoned adventurer unavailable for town/expedition");
  assert.ok(!s.party.includes("gald"), "removed from prep party when stationed at fort");
  assert.ok(!G.raidDefenders(s).some(p => p.id === "gald"), "not counted among town raid defenders");
  assert.throws(() => G.configure(s, ["mina", "gald"], "mina", "safe", 0), /砦に配置中/);
  assert.throws(() => G.allocate(s, "gald", "atk"), /ギルドにいる仲間/);
  assert.throws(() => G.dispatchScout(s, { personId: "gald" }), /町にいる活動可能/);

  // Save/reload preserves garrison cleanly.
  const s2 = reload(s);
  assert.equal(G.isGarrisoned(s2, "gald"), true);
  assert.equal(G.awayMember(s2, "gald"), true);

  // Recall Gald back to town restores full availability.
  G.recallFromFort(s2, "mossWoods", "gald");
  assert.equal(G.isGarrisoned(s2, "gald"), false);
  assert.equal(G.awayMember(s2, "gald"), false);
  assert.equal(G.available(s2, G.person(s2, "gald")), true);
  assert.ok(G.raidDefenders(s2).some(p => p.id === "gald"));
  G.configure(s2, ["mina", "gald", "popo"], "mina", "safe", 0);
  assert.ok(s2.party.includes("gald"));
});

test("砦の守り手が危険なモンスターの接近を自動で撃退し、手に余る強敵や百鬼夜行は伝書で本隊へ急報する", t => {
  t.mock.method(Math, "random", () => 0.1);

  // Case 1: Manageable approaching horde is automatically repelled by a strong garrison.
  const s1 = G.initial();
  s1.gold = 12000;
  s1.town.food = 20;
  s1.week = 10;
  s1.raids.nextWeek = 30;
  for (const p of s1.roster) { p.level = 6; p.rank = 2; }
  G.buildFort(s1, "mossWoods");
  G.assignToFort(s1, "mossWoods", "mina");
  G.assignToFort(s1, "mossWoods", "gald");

  const woods = s1.territories.zones.mossWoods;
  woods.tension = 76;
  woods.status = "danger";
  const horde = G.startMonsterApproach(s1, "mossWoods", { kind: "horde", count: 3, detected: false });
  assert.equal(horde.detected, true, "manned fort spots approaching horde immediately");

  const oreBefore = s1.stock.ore + s1.stock.herb;
  G.nextWeek(s1, true);
  assert.equal(horde.status, "intercepted", "strong fort garrison automatically repels manageable horde");
  assert.equal(s1.raids.warning, null, "town raid prevented by fort");
  assert.equal(s1.forts.sites.mossWoods.repelledCount, 1);
  assert.ok(s1.forts.sites.mossWoods.hp < 100, "fort takes light wear during auto-repel");
  assert.ok(s1.stock.ore + s1.stock.herb > oreBefore, "guild receives trophy loot");
  assert.ok(s1.territories.reports.some(r => r.kind === "fort-repel" && r.territoryId === "mossWoods"));

  // Case 2: Overwhelming Hyakki Yagyo cannot be stopped automatically -> fort takes damage & sends SOS letter!
  const s2 = G.initial();
  s2.gold = 15000;
  s2.town.food = 20;
  s2.week = 18;
  s2.raids.nextWeek = 40;
  s2.guildProgress.grade = 2;
  for (const p of s2.roster) { p.level = 6; p.rank = 3; }
  G.buildFort(s2, "amberMines");
  G.assignToFort(s2, "amberMines", "gald");

  const em = G.spawnEmergentDungeon(s2, "amberMines", "ironFissure", { discovered: true });
  const hyakki = G.triggerHyakkiYagyo(s2, em.id);
  const initialCount = hyakki.count;
  const hpBefore = s2.forts.sites.amberMines.hp;

  G.nextWeek(s2, true);
  assert.equal(hyakki.status, "approaching", "Hyakki Yagyo is too strong to be stopped automatically");
  assert.ok(hyakki.count < initialCount, "fort garrison still shaves off part of the vanguard");
  assert.ok(s2.forts.sites.amberMines.hp < hpBefore - 20, "fort suffers heavy damage against Hyakki Yagyo");
  assert.ok(s2.territories.reports.some(r => r.kind === "fort-sos" && r.territoryId === "amberMines"), "urgent SOS report posted");
  assert.ok(s2.morningMail.some(m => m.message.includes("砦の守備だけでは止めきれません")), "messenger letter asks main guild to respond");
  // Main force can still step in to intercept or prepare defenses!
  assert.equal(G.interceptApproachStatus(s2, hyakki.id, 1), "");

  // Case 3: Weak 1-person Lv.1 garrison facing a very strong outer horde also escalates via SOS!
  const s3 = G.initial();
  s3.gold = 12000;
  s3.town.food = 10;
  s3.week = 12;
  s3.raids.nextWeek = 30;
  G.buildFort(s3, "eclipseRidge");
  G.assignToFort(s3, "eclipseRidge", "popo"); // healer alone vs high-threat eclipse horde
  const strongHorde = G.startMonsterApproach(s3, "eclipseRidge", { kind: "horde", count: 6 });
  G.nextWeek(s3, true);
  assert.equal(strongHorde.status, "approaching", "overwhelming horde breaks past weak garrison");
  assert.ok(s3.territories.reports.some(r => r.kind === "fort-sos" && r.territoryId === "eclipseRidge"));
});

test("砦が機能している間は周辺生息域の危険度が下がって安定化し、配置を解くと徐々に崩れる", t => {
  t.mock.method(Math, "random", () => 0.25);
  const s = G.initial();
  s.gold = 15000;
  s.town.food = 30;
  s.raids.nextWeek = 100;
  for (const p of s.roster) { p.level = 5; p.rank = 2; }

  // Set Amber Mines to dangerous with aggressive orc/bandit conflict.
  const mines = s.territories.zones.amberMines;
  mines.factions = { orc: 78, bandit: 34 };
  mines.tension = 82;
  mines.status = "danger";
  const neighbor = s.territories.zones.calderaCrags;
  neighbor.tension = 60;
  neighbor.status = "tense";

  G.buildFort(s, "amberMines");
  G.assignToFort(s, "amberMines", "mina");
  G.assignToFort(s, "amberMines", "gald");

  const startTension = mines.tension;
  const startNeighborTension = neighbor.tension;
  for (let i = 0; i < 4; i++) G.nextWeek(s, true);

  assert.ok(mines.tension < startTension - 30, `fort lowers danger tension (${mines.tension} < ${startTension - 30})`);
  assert.equal(mines.status, "coexist", "fort stabilizes dangerous territory into coexistence");
  assert.ok(mines.factions.orc < 60, "dangerous monster faction power reduced");
  assert.ok(neighbor.tension < startNeighborTension, "neighboring territory also calms down");
  assert.ok(s.forts.sites.amberMines.stabilizedWeeks >= 4);

  // Recall all garrison members -> stabilization stops and rival/aggressive factions gradually destabilize again!
  G.recallFromFort(s, "amberMines", "mina");
  G.recallFromFort(s, "amberMines", "gald");
  // Re-introduce rival pressure as in wilderness regrowth.
  mines.factions = { orc: 52, bandit: 36 };
  const calmTension = mines.tension;
  for (let i = 0; i < 6; i++) G.nextWeek(s, true);

  assert.ok(mines.tension > calmTension + 15, `stability decays after recalling garrison (${mines.tension} > ${calmTension + 15})`);
  assert.notEqual(mines.status, "coexist", "unmanned region slides out of stable coexistence");
});

test("砦の維持費・補給負担があり、補給不足や敵襲による損壊・修理が機能する", t => {
  t.mock.method(Math, "random", () => 0.2);
  const s = G.initial();
  s.gold = 5000;
  s.town.food = 5;
  s.raids.nextWeek = 100;

  G.buildFort(s, "mossWoods");
  G.assignToFort(s, "mossWoods", "gald");
  const upkeep = G.fortUpkeep(s, "mossWoods");
  assert.equal(upkeep.gold, 55); // 45 base + 10 for 1 garrison
  assert.equal(upkeep.food, 1);

  const goldBefore = s.gold;
  const foodBefore = s.town.food;
  G.nextWeek(s, true); // +30 work gold, -upkeep gold, -1 food (plus any contract allowance)
  assert.equal(s.town.food, foodBefore - 1, "fort consumes food supply");
  assert.ok(s.gold < goldBefore + 30, "fort consumes weekly gold upkeep");
  assert.equal(s.forts.sites.mossWoods.supplied, true);

  // Supply shortage when guild runs out of gold and food.
  s.gold = 0;
  s.town.food = 0;
  const powerSupplied = G.fortPower(s, "mossWoods").power;
  const moraleBefore = G.person(s, "gald").morale;
  G.nextWeek(s, true); // only 30G from work < 55 + 15 emergency ration
  assert.equal(s.forts.sites.mossWoods.supplied, false, "marks supply shortage");
  assert.ok(G.fortPower(s, "mossWoods").power < powerSupplied, "supply shortage lowers fort power");
  assert.ok(G.person(s, "gald").morale < moraleBefore, "supply shortage lowers garrison morale");
  assert.ok(s.territories.reports.some(r => r.kind === "fort-supply"));

  // Unmanned fort in a dangerous zone takes monster attack damage and can be wrecked, then repaired.
  G.recallFromFort(s, "mossWoods", "gald");
  s.gold = 5000;
  const woods = s.territories.zones.mossWoods;
  woods.tension = 80;
  woods.status = "danger";
  s.forts.sites.mossWoods.hp = 10;
  G.nextWeek(s, true);
  assert.equal(s.forts.sites.mossWoods.hp, 0);
  assert.equal(s.forts.sites.mossWoods.damaged, true, "fort becomes damaged at 0 HP");
  assert.ok(s.territories.reports.some(r => r.kind === "fort-attack"));

  const repairQ = G.fortRepairQuote(s, "mossWoods");
  assert.ok(repairQ.cost > 0 && !repairQ.reason);
  const goldBeforeRepair = s.gold;
  G.repairFort(s, "mossWoods");
  assert.equal(s.gold, goldBeforeRepair - repairQ.cost);
  assert.equal(s.forts.sites.mossWoods.damaged, false);
  assert.equal(s.forts.sites.mossWoods.hp, s.forts.sites.mossWoods.maxHP);
});
