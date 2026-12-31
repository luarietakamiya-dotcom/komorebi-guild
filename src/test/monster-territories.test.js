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
  const ops = [];
  const noop = () => {};
  const ctx = new Proxy({
    ellipse: (...args) => ops.push(["ellipse", ...args]),
    stroke: () => ops.push(["stroke"]),
    fill: () => ops.push(["fill"]),
    drawImage: () => {}
  }, { get: (o, k) => o[k] ?? noop });
  let frame;
  class Picture {
    set src(name) {
      this.name = name;
      this.naturalWidth = 276;
      this.naturalHeight = 306;
      queueMicrotask(() => this.onload());
    }
  }
  const box = vm.createContext({
    Guild: G,
    Image: Picture,
    document: { createElement: () => ({ getContext: () => ctx }) },
    requestAnimationFrame: cb => (frame = cb, 1),
    cancelAnimationFrame: noop,
    window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  });
  for (const file of ["icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js"]) {
    vm.runInContext(fs.readFileSync(path.join(gameDir, file), "utf8"), box);
  }
  const api = vm.runInContext("({voxel:GuildVoxel, maps:GuildVoxelMaps, scenery:GuildScenery})", box);
  return { ...api, ops, ctx, frame: now => frame(now) };
}

test("生息域と勢力が8地域に定義され、争い・拡大・共存崩壊が時間経過で起こり旧セーブとも両立する", t => {
  const s = G.initial();
  assert.equal(Object.keys(G.territoryDefs).length, 8);
  assert.ok(Object.keys(G.monsterFactions).length >= 7);
  for (const [id, def] of Object.entries(G.territoryDefs)) {
    const z = s.territories.zones[id];
    assert.ok(z, "zone initialized: " + id);
    assert.ok(["coexist", "tense", "danger"].includes(z.status));
    assert.ok(G.monsterFactions[z.dominant]);
    assert.ok(G.dungeons[def.dungeon]);
  }

  // Coexistence vs rivalry & strong faction expansion.
  t.mock.method(Math, "random", () => 0.2);
  const calmZone = s.territories.zones.lilyHollow;
  calmZone.factions = { shell: 36, boar: 32 }; // non-rivals
  calmZone.tension = 20;
  const clashZone = s.territories.zones.amberMines;
  clashZone.factions = { orc: 76, bandit: 10 }; // rivals + strong dominant (>=70)
  clashZone.tension = 62;
  clashZone.observedWeek = 1;
  const neighborBefore = structuredClone(s.territories.zones[G.territoryDefs.amberMines.neighbors[0]].factions);

  s.raids.nextWeek = 1000;
  G.nextWeek(s, true);

  // Non-rival zone stays calmly coexisting.
  assert.equal(s.territories.zones.lilyHollow.status, "coexist");
  assert.ok(s.territories.zones.lilyHollow.tension <= 22);
  // Clashing strong dominant drives out rival, collapses coexistence into danger, and expands to a neighbor!
  assert.equal(s.territories.zones.amberMines.status, "danger");
  assert.ok(s.territories.zones.amberMines.tension >= 70);
  const targetNeighbor = G.territoryDefs.amberMines.neighbors[0];
  const neighborAfter = s.territories.zones[targetNeighbor].factions;
  assert.ok((neighborAfter.orc || 0) > (neighborBefore.orc || 0), "strong faction expanded into neighbor");

  // Legacy save without territories restores cleanly and is idempotent on reload.
  const old = G.initial();
  G.depart(old);
  G.step(old);
  const trip = structuredClone(old.trip);
  delete old.territories;
  const migrated = reload(old);
  assert.deepEqual(migrated.trip, trip);
  assert.equal(Object.keys(migrated.territories.zones).length, 8);
  assert.deepEqual(reload(migrated), migrated);
});

test("勢力図の投影と描画が16方位立体地形・水彩地図の両方で町と喧嘩せず動作し、script 順を保つ", () => {
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);

  // Terminology check: UI & engine messages must use 「一般冒険者」 rather than 「野良」/「のら」.
  const appSrc = fs.readFileSync(path.join(gameDir, "app.js"), "utf8");
  const engineSrc = fs.readFileSync(path.join(gameDir, "engine.js"), "utf8");
  assert.ok(!/野良/.test(appSrc) && !/野良/.test(engineSrc), "UI/engine uses 一般冒険者, not 野良");

  const { voxel, maps, ops, ctx } = loadMapEnv();
  const worldView = voxel.views.world;
  const townView = voxel.views.town;

  // Every territory region matches an outsideRegion and projects cleanly outside the town at all 16 angles and watercolor mode.
  for (const id of Object.keys(G.territoryDefs)) {
    assert.ok(maps.outsideRegions[id], "matches outsideRegions: " + id);
    const [wx, wy] = maps.territoryPoint(id, null);
    const insidePaint =
      wx > worldView.offsetX + 20 && wx < worldView.offsetX + townView.width - 20 &&
      wy > worldView.offsetY + 20 && wy < worldView.offsetY + townView.height - 20;
    assert.ok(!insidePaint, "watercolor territory badge stays outside inner painted town: " + id);
    for (let step = 0; step < voxel.directions; step++) {
      const [sx, sy] = maps.territoryPoint(id, voxel.worldCamera(step));
      assert.ok(sx > 80 && sx < worldView.width - 80 && sy > 80 && sy < worldView.height - 80,
        `3D territory point in bounds at step ${step}: ${id}`);
    }
  }

  // Territory overlay renders ellipses for all 8 zones in both watercolor and 3D modes.
  const s = G.initial();
  s.territories.zones.amberMines.tension = 78;
  s.territories.zones.amberMines.status = "danger";
  s.territories.zones.amberMines.observedStatus = "danger";
  const overlay = Object.keys(G.territoryDefs).map(id => {
    const snap = G.territorySnapshot(s, id);
    return {
      id,
      status: snap.displayStatus,
      dominant: snap.displayDominant,
      factionColor: snap.displayDominant ? G.monsterFactions[snap.displayDominant].color : null,
      tension: snap.displayTension,
      activeSub: id === "amberMines"
    };
  });
  for (const cam of [null, voxel.worldCamera(0), voxel.worldCamera(7)]) {
    ops.length = 0;
    maps.drawTerritoryOverlay(ctx, overlay, cam, 1.5);
    const ellipses = ops.filter(op => op[0] === "ellipse");
    assert.ok(ellipses.length >= 10, "draws zone rings, faction crests, danger halo & subjugation beacon");
  }
});

test("偵察に長けた冒険者・パーティーが危険な生息域を早期発見し、伝書で報告される", () => {
  const s = G.initial();
  s.gold = 500;
  G.hire(s); // hires hunter Shion (偵察得意)
  const shion = G.person(s, "shion");
  const gald = G.person(s, "gald");
  const shionApt = G.scoutAptitude(s, shion);
  const galdApt = G.scoutAptitude(s, gald);
  assert.ok(shionApt.specialist && shionApt.coverage >= 2);
  assert.ok(shionApt.score > galdApt.score);

  // Make an unscouted outer territory dangerous.
  const crags = s.territories.zones.calderaCrags;
  crags.tension = 76;
  crags.status = "danger";
  assert.equal(crags.observedWeek, 0);
  // Cannot issue subjugation quest before scouting confirms danger.
  assert.throws(() => G.issueSubjugationQuest(s, "calderaCrags"), /偵察/);

  const goldBefore = s.gold;
  const res = G.dispatchScout(s, { personId: "shion", territoryId: "calderaCrags" });
  assert.equal(s.gold, goldBefore - 20);
  assert.ok(res.zones.includes("calderaCrags"));
  assert.ok(res.zones.length >= 2, "hunter covers target + neighbor");
  assert.equal(res.alertFound, true);
  assert.equal(s.territories.zones.calderaCrags.observedStatus, "danger");
  assert.equal(s.territories.zones.calderaCrags.observedWeek, s.week);
  assert.equal(s.territories.reports[0].kind, "danger");
  assert.match(s.territories.reports[0].message, /シオン.*紅蓮の東峻嶺.*早期討伐/);
  assert.equal(G.available(s, shion), false, "scout cannot double-book expedition in same week");
  assert.ok(shion.career.some(e => e.scout));

  // Party auto-patrol scouting works too.
  const partyRes = G.dispatchScout(s, { partyNumber: 1 });
  assert.ok(partyRes.zones.length >= 1);
  assert.equal(s.decisionWeek, s.week);
  assert.deepEqual(reload(s).territories, s.territories);

  // Returning from a dungeon with a scout-capable member refreshes that region's territory intel.
  const s2 = G.initial();
  s2.gold = 500;
  G.hire(s2);
  s2.territories.zones.mossWoods.tension = 75;
  s2.territories.zones.mossWoods.status = "danger";
  s2.territories.zones.mossWoods.observedWeek = 0;
  s2.territories.zones.mossWoods.observedStatus = null;
  G.configure(s2, ["mina", "shion"], "mina", "safe", 0);
  G.depart(s2);
  G.returnHome(s2);
  assert.equal(s2.territories.zones.mossWoods.observedStatus, "danger");
  assert.equal(s2.territories.zones.mossWoods.observedWeek, s2.week);
  assert.ok(s2.territories.reports.some(r => r.territoryId === "mossWoods" && r.message.includes("シオン")));
});

test("ギルドマスターが早期討伐依頼を発令でき、所属パーティーが叩くと脅威が沈静化する", () => {
  const s = G.initial();
  s.gold = 1000;
  for (const p of s.roster) { p.level = 5; p.rank = 2; }
  const zone = s.territories.zones.amberMines;
  zone.factions = { orc: 78, bandit: 20 };
  zone.tension = 78;
  zone.status = "danger";
  zone.dangerWeeks = 2;
  zone.observedStatus = "danger";
  zone.observedDominant = "orc";
  zone.observedTension = 78;
  zone.observedWeek = s.week;

  // Issue and cancel refunds escrowed gold cleanly.
  const gold0 = s.gold;
  const cancelled = G.issueSubjugationQuest(s, "amberMines", "standard");
  assert.equal(s.gold, gold0 - cancelled.reward);
  G.cancelSubjugationQuest(s, cancelled.id);
  assert.equal(s.gold, gold0);
  assert.equal(cancelled.status, "cancelled");

  // Re-issue and dispatch Party 1 to subjugate early.
  const sub = G.issueSubjugationQuest(s, "amberMines", "generous");
  assert.equal(sub.status, "open");
  const stockBefore = s.stock.ore;
  const creditBefore = s.metrics[1];
  const done = G.dispatchSubjugationParty(s, sub.id, 1);
  assert.equal(done.status, "completed");
  assert.equal(done.result.success, true);
  assert.ok(zone.tension < 50, "tension drops significantly after subjugation");
  assert.notEqual(zone.status, "danger");
  assert.equal(zone.dangerWeeks, 0);
  assert.ok(s.stock.ore > stockBefore);
  assert.ok(s.metrics[1] > creditBefore);
  assert.ok(s.guildProgress.feats.some(f => f.kind === "subjugation"));
  assert.ok(s.roster.every(p => p.career.some(e => e.subjugation && e.questSuccess)));
  assert.deepEqual(reload(s).territories, s.territories);
});

test("出した早期討伐依頼は一般冒険者も既存のミッション機構で受注して向かい、結果が報告される", t => {
  t.mock.method(Math, "random", () => 0); // guarantees general adventurer succeeds
  let s = G.initial();
  s.gold = 1000;
  // Make West Moss Woods (rank 0) dangerous & observed so even a rank-0 visitor qualifies.
  const zone = s.territories.zones.mossWoods;
  zone.factions = { boar: 72, goblin: 24 };
  zone.tension = 74;
  zone.status = "danger";
  zone.observedStatus = "danger";
  zone.observedDominant = "boar";
  zone.observedTension = 74;
  zone.observedWeek = s.week;

  const sub = G.issueSubjugationQuest(s, "mossWoods", "standard");
  const guest = G.visitorList(s)[0];
  assert.ok(guest, "a visiting general adventurer is in town");

  G.holdDeparture(s);
  G.advanceTime(s, G.weekMillis / 2);

  // Guest accepted the early subjugation quest via existing mission mechanism!
  assert.equal(sub.status, "assigned");
  assert.equal(sub.assignee.kind, "guest");
  assert.equal(sub.assignee.personId, guest.id);
  assert.deepEqual(guest.mission, { week: 1, subjugationId: sub.id, territoryId: "mossWoods" });
  // Cannot scout-recruit while away on subjugation mission.
  assert.throws(() => G.scout(s, guest.id, "premium"), /遠征中/);

  // Save/reload mid-mission preserves everything and does not unlock undiscovered dungeons.
  s = reload(s);
  const reloadedGuest = s.registry.find(p => p.id === guest.id);
  assert.equal(reloadedGuest.mission.subjugationId, sub.id);
  assert.equal(G.dungeonOpen(s, "canal"), false);

  // Finish the week -> settleGuestMissions resolves the subjugation and reports the outcome!
  G.advanceTime(s, G.weekMillis / 2);
  const settled = s.territories.subjugations.find(q => q.id === sub.id);
  assert.equal(settled.status, "completed");
  assert.equal(settled.result.success, true);
  assert.equal(settled.result.byKind, "guest");
  assert.equal(reloadedGuest.mission, undefined);
  assert.equal(reloadedGuest.contacts, 1);
  assert.ok(reloadedGuest.career.some(e => e.subjugation && e.questSuccess));
  assert.ok(s.territories.zones.mossWoods.tension < 55);
  assert.ok(s.market.returns.some(r => r.subjugation === sub.id && r.success));
  assert.ok(s.territories.reports.some(r => r.kind === "subjugation" && r.message.includes(guest.name)));
});

test("危険な生息域を放置すると、その方角の街道からの襲撃や周辺被害に発展する", t => {
  t.mock.method(Math, "random", () => 0.5);
  const s = G.initial();
  s.week = 6;
  s.raids.nextWeek = 12; // normal future raid window (not silenced)
  const zone = s.territories.zones.amberMines; // east road
  zone.factions = { orc: 84, bandit: 18 };
  zone.tension = 82;
  zone.status = "danger";
  zone.dangerWeeks = 2; // 1 more week neglected -> reaches 3!

  G.nextWeek(s, true);

  assert.ok(s.raids.warning, "neglected dangerous territory triggered a raid warning");
  assert.equal(s.raids.warning.road, "east");
  assert.equal(s.raids.warning.sourceTerritory, "amberMines");
  assert.equal(s.raids.warning.sourceFaction, "orc");
  assert.ok(s.territories.reports.some(r => r.kind === "spillover" && r.territoryId === "amberMines"));

  // If a raid is already active/pending, another neglected danger zone causes peripheral damage!
  const zone2 = s.territories.zones.silverCanal;
  zone2.factions = { goblin: 84 };
  zone2.tension = 86;
  zone2.status = "danger";
  zone2.dangerWeeks = 2;
  s.town.food = 10;
  s.raids.active = { road: "west", count: 1, tier: 0, enemies: [{ hp: 10, maxHP: 10, step: 0 }], elapsed: 0, hits: [], damaged: [], injured: [], gold: 0, food: 0, discontent: 0 };
  const foodBefore = s.town.food;
  const moodBefore = s.metrics[3];
  G.advanceTerritories(s);
  assert.ok(s.town.food < foodBefore || s.metrics[3] < moodBefore, "peripheral damage applied");
  assert.ok(s.territories.reports.some(r => r.kind === "spillover" && r.territoryId === "silverCanal"));
});
