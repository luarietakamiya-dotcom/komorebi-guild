const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const G = require("../engine.js");

const gameDir = path.join(__dirname, "..");
const reload = s => G.restore(JSON.parse(JSON.stringify(s)));

function loadMapEnv() {
  const ops = [];
  const noop = () => {};
  const ctx = new Proxy({
    ellipse: (...args) => ops.push(["ellipse", ...args]),
    lineTo: (...args) => ops.push(["lineTo", ...args]),
    stroke: () => ops.push(["stroke"]),
    fill: () => ops.push(["fill"]),
    drawImage: () => {}
  }, { get: (o, k) => o[k] ?? noop });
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
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: noop,
    window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 }
  });
  for (const file of ["icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js"]) {
    vm.runInContext(fs.readFileSync(path.join(gameDir, file), "utf8"), box);
  }
  return { ...vm.runInContext("({voxel:GuildVoxel, maps:GuildVoxelMaps})", box), ops, ctx };
}

function finishTrip(s, team = s) {
  for (let i = 0; i < 200 && team.phase === "explore"; i++) {
    if (team.trip.pending) G.reply(s, "delegate", team);
    else G.step(s, team);
  }
  assert.equal(team.phase, "report");
}

function finishRaid(s) {
  for (let i = 0; i < 200 && s.raids.active; i++) G.advanceTime(s, G.raidBeat / s.clock.speed);
  assert.equal(s.raids.active, null);
  return s.raids.reports[0];
}

function matureGuild(s, stage = 3) {
  s.gold = 10000;
  s.week = stage >= 3 ? 18 : stage === 2 ? 13 : 9;
  s.guildProgress.grade = stage >= 3 ? 2 : 1;
  s.metrics = [40, 75, 95, 70];
  for (let i = 0; i < 6; i++) s.history.push({ dungeon: "moss", cleared: true, path: ["gate", "home"], log: [] });
  for (const p of s.roster) { p.level = 6; p.rank = 3; }
  return s;
}

test("序盤のギルドには自動発生が降りかからず、成長段階に応じて解禁され旧セーブも壊れない", t => {
  t.mock.method(Math, "random", () => 0.05);
  const early = G.initial();
  assert.equal(G.worldThreatStage(early), 0);
  early.territories.zones.amberMines.tension = 85;
  early.territories.zones.amberMines.status = "danger";
  early.raids.nextWeek = 12;
  G.nextWeek(early, true);
  assert.equal(early.monsterEvents.approaches.length, 0, "no automatic approach for early guild");
  assert.equal(Object.keys(early.monsterEvents.dungeons).length, 0, "no emergent dungeon for early guild");

  const stage1 = matureGuild(G.initial(), 1);
  assert.equal(G.worldThreatStage(stage1), 1);
  const stage2 = matureGuild(G.initial(), 2);
  assert.equal(G.worldThreatStage(stage2), 2);
  const stage3 = matureGuild(G.initial(), 3);
  assert.equal(G.worldThreatStage(stage3), 3);

  // Legacy save without monsterEvents restores cleanly and is idempotent.
  const old = G.initial();
  G.depart(old);
  G.step(old);
  const trip = structuredClone(old.trip);
  delete old.monsterEvents;
  const migrated = reload(old);
  assert.deepEqual(migrated.trip, trip);
  assert.ok(migrated.monsterEvents);
  assert.deepEqual(migrated.monsterEvents.approaches, []);
  assert.deepEqual(reload(migrated), migrated);

  // Script order & terminology check.
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);
});

test("危険なモンスターの群れが街へ接近し、到達すると既存の襲撃イベントになる", t => {
  t.mock.method(Math, "random", () => 0.1);
  const s = matureGuild(G.initial(), 1);
  s.raids.nextWeek = s.week + 6;
  const zone = s.territories.zones.amberMines;
  zone.tension = 80;
  zone.status = "danger";
  zone.observedWeek = s.week;
  zone.observedStatus = "danger";

  const app = G.startMonsterApproach(s, "amberMines");
  assert.equal(app.status, "approaching");
  assert.equal(app.kind, "horde");
  assert.equal(app.detected, true);
  assert.equal(app.step, 1);
  assert.ok(s.territories.reports.some(r => r.kind === "approach" && r.territoryId === "amberMines"));

  // Week +1: advances closer (step 2), still approaching, not yet a raid.
  G.nextWeek(s, true);
  assert.equal(app.step, 2);
  assert.equal(app.status, "approaching");
  assert.equal(s.raids.warning, null);

  // Week +2: reaches town (step 3) and converts into an existing raid event!
  G.nextWeek(s, true);
  assert.equal(app.status, "arrived");
  assert.ok(s.raids.warning, "arrival turns into an existing raid warning");
  assert.equal(s.raids.warning.road, "east");
  assert.equal(s.raids.warning.sourceApproach, app.id);
  assert.equal(s.raids.warning.sourceTerritory, "amberMines");
});

test("接近を偵察で早期発見し、既存の早期討伐依頼（所属隊・一般冒険者）で到達前に止められる", t => {
  t.mock.method(Math, "random", () => 0);
  // 1. Unobserved outer approach spotted early by scout -> halted by party early subjugation.
  const s = matureGuild(G.initial(), 1);
  G.hire(s); // Shion (scout specialist)
  const crags = s.territories.zones.calderaCrags;
  crags.observedWeek = 0;
  crags.observedStatus = null;
  crags.tension = 78;
  crags.status = "danger";

  const app = G.startMonsterApproach(s, "calderaCrags");
  assert.equal(app.detected, false, "unscouted outer territory approach starts undetected");
  const scoutRes = G.dispatchScout(s, { personId: "shion", territoryId: "calderaCrags" });
  assert.equal(scoutRes.alertFound, true);
  assert.equal(app.detected, true, "scout discovers approaching threat early");

  const sub = G.issueSubjugationQuest(s, "calderaCrags", "standard");
  assert.equal(sub.approachId, app.id);
  assert.match(sub.title, /接近迎撃/);
  const done = G.dispatchSubjugationParty(s, sub.id, 1);
  assert.equal(done.status, "completed");
  assert.equal(done.result.interceptedApproach, true);
  assert.equal(app.status, "intercepted", "approach halted before reaching town");

  // 2. General adventurer accepts early subjugation quest and stops an approaching horde too!
  const s2 = matureGuild(G.initial(), 1);
  const woods = s2.territories.zones.mossWoods;
  woods.tension = 76;
  woods.status = "danger";
  woods.observedWeek = s2.week;
  woods.observedStatus = "danger";
  const app2 = G.startMonsterApproach(s2, "mossWoods");
  const sub2 = G.issueSubjugationQuest(s2, "mossWoods", "standard");
  G.holdDeparture(s2);
  G.advanceTime(s2, G.weekMillis / 2);
  assert.equal(sub2.status, "assigned");
  assert.equal(sub2.assignee.kind, "guest");
  G.advanceTime(s2, G.weekMillis / 2);
  assert.equal(sub2.status, "completed");
  assert.equal(app2.status, "intercepted", "general adventurer halted approaching horde");
});

test("新ダンジョンが湧出して発見の仕組みに乗り、時間とともに成長し、踏破で鎮静化できる", () => {
  let s = matureGuild(G.initial(), 2);
  // Spawn an undiscovered emergent dungeon in an unscouted zone, then discover via scout.
  const crags = s.territories.zones.calderaCrags;
  crags.observedWeek = 0;
  const hidden = G.spawnEmergentDungeon(s, "calderaCrags", "emberVent", { discovered: false });
  assert.equal(G.dungeonOpen(s, hidden.id), false);
  G.hire(s);
  G.dispatchScout(s, { personId: "shion", territoryId: "calderaCrags" });
  assert.equal(G.dungeonOpen(s, hidden.id), true, "scout discovers spawned dungeon");
  assert.ok(s.discoveries[hidden.id], "registered in discoveries system");
  assert.match(s.discoveries[hidden.id].message, /地熱の噴気洞/);

  // Spawn an immediately discovered dungeon and verify growth increases floors, monster count & strength.
  const em = G.spawnEmergentDungeon(s, "amberMines", "ironFissure", { discovered: true });
  assert.equal(G.dungeonOpen(s, em.id), true);
  assert.ok(s.discoveries[em.id].emergent);
  assert.equal(em.floors, 4);

  const basePack = G.encounterKinds(em.id, "2-cut", "bold", s);
  G.growDungeon(s, em.id, 1, 1);
  assert.equal(em.stage, 1);
  assert.equal(em.floors, 5, "stage 1 adds a floor");
  G.growDungeon(s, em.id, 1, 2);
  assert.equal(em.stage, 2);
  assert.equal(em.floors, 6, "stage 2 adds another floor");
  const grownPack = G.encounterKinds(em.id, "2-cut", "bold", s);
  assert.ok(grownPack.length > basePack.length, "dungeon growth increases monster count");
  assert.ok(s.territories.reports.some(r => r.kind === "growth" && r.message.includes(em.name)));

  // Party can configure, depart into the grown emergent dungeon, save/reload mid-trip, and clear to suppress growth!
  for (const p of s.roster) { p.level = 10; p.rank = 3; }
  G.configure(s, s.party, "mina", "safe", 2, s, em.id);
  G.depart(s);
  assert.equal(s.trip.dungeon, em.id);
  assert.equal(s.trip.dungeonSpec.floors, 6);
  // Save & reload mid-exploration keeps dynamic rooms intact.
  s = reload(s);
  assert.equal(G.tripRooms(s.trip).home.sheet, 6);
  finishTrip(s);
  assert.equal(s.history[0].dungeon, em.id);
  assert.equal(s.history[0].cleared, true);
  assert.equal(s.history[0].depth, 6);
  assert.equal(s.monsterEvents.dungeons[em.id].stage, 0, "clearing grown dungeon suppresses its growth");
  assert.equal(s.monsterEvents.dungeons[em.id].floors, 4, "floors recede after suppression");
  assert.ok(s.guildProgress.feats.some(f => f.kind === "dungeonSuppress"));
});

test("成長したダンジョンから百鬼夜行が発生し、迎撃隊・発生元踏破・防衛施設での大規模襲撃として機能する", t => {
  t.mock.method(Math, "random", () => 0.1);
  // Scenario A: Dungeon grows to stage 3 (critical), overflows into Hyakki Yagyo, arrives as large raid & is repelled by defenses.
  let s = matureGuild(G.initial(), 3);
  s.gold = 30000;
  s.raids.nextWeek = s.week + 10;
  const em = G.spawnEmergentDungeon(s, "amberMines", "ironFissure", { discovered: true });
  G.growDungeon(s, em.id, 1, 3);
  assert.equal(em.stage, 3);
  assert.equal(em.floors, 7);

  // Advance weeks until critical dungeon overflows into Hyakki Yagyo.
  em.growthPoints = 1;
  G.nextWeek(s, true);
  const hyakki = s.monsterEvents.approaches.find(a => a.kind === "hyakki" && a.status === "approaching");
  assert.ok(hyakki, "critical dungeon overflowed into Hyakki Yagyo");
  assert.equal(hyakki.dungeonId, em.id);
  assert.equal(hyakki.detected, true);
  assert.equal(hyakki.totalSteps, 3);
  assert.equal(em.stage, 1, "overflow relieves dungeon pressure to stage 1");
  assert.ok(s.territories.reports.some(r => r.kind === "hyakki"));

  // Build defenses along East Road during the warning/approach window!
  G.build(s, "east", "magic");
  G.build(s, "eastGate", "bow");
  G.build(s, "eastNarrows", "wall");
  G.improveDefense(s, "east");
  G.improveDefense(s, "eastGate");
  G.improveDefense(s, "eastNarrows");
  G.buildLandmark(s, "castle");

  // Save/reload during Hyakki Yagyo approach preserves state cleanly.
  s = reload(s);
  const reloadedHyakki = s.monsterEvents.approaches.find(a => a.id === hyakki.id);
  assert.equal(reloadedHyakki.status, "approaching");

  // Advance 2 weeks -> arrives at East Road as a large Hyakki Yagyo raid!
  G.nextWeek(s, true);
  assert.equal(reloadedHyakki.status, "approaching");
  G.nextWeek(s, true);
  assert.equal(reloadedHyakki.status, "arrived");
  assert.ok(s.raids.warning, "Hyakki Yagyo arrival triggers raid warning");
  assert.equal(s.raids.warning.hyakki, true);
  assert.equal(s.raids.warning.road, "east");
  assert.equal(s.raids.warning.boss, true);
  assert.ok(s.raids.warning.count >= 6, "Hyakki Yagyo raid is large scale");
  assert.ok(s.raids.warning.kinds.includes("ram") && s.raids.warning.kinds.includes("warden"));

  G.holdDeparture(s);
  G.advanceTime(s, s.raids.warning.due);
  assert.ok(s.raids.active?.hyakki);
  const report = finishRaid(s);
  assert.equal(report.hyakki, true);
  assert.equal(report.repelled, true);
  assert.ok(s.guildProgress.feats.some(f => f.kind === "hyakki"));
  assert.ok(s.milestones.some(m => m.message.includes("百鬼夜行を撃退")));

  // Scenario B: Dispatching intercept party weakens or stops Hyakki Yagyo before arrival!
  const s2 = matureGuild(G.initial(), 3);
  for (const p of s2.roster) { p.level = 12; p.rank = 3; }
  const em2 = G.spawnEmergentDungeon(s2, "frostPeaks", "frostCavern", { discovered: true });
  const hyakki2 = G.triggerHyakkiYagyo(s2, em2.id);
  const initialCount = hyakki2.count;
  const res = G.interceptApproach(s2, hyakki2.id, 1);
  assert.ok(res.cut > 0, "intercept party cuts down Hyakki Yagyo forces");
  if (!res.repelled) {
    assert.ok(hyakki2.count < initialCount);
    // Second week pursuit finishes it off.
    G.nextWeek(s2, true);
    if (hyakki2.status === "approaching") {
      const res2 = G.interceptApproach(s2, hyakki2.id, 1);
      assert.ok(res2.cut > 0);
    }
  } else {
    assert.equal(hyakki2.status, "intercepted");
    assert.ok(s2.guildProgress.feats.some(f => f.kind === "hyakki"));
  }

  // Scenario C: Clearing the source dungeon while Hyakki Yagyo is marching cuts its reinforcements!
  const s3 = matureGuild(G.initial(), 3);
  for (const p of s3.roster) { p.level = 12; p.rank = 3; }
  const em3 = G.spawnEmergentDungeon(s3, "amberMines", "ironFissure", { discovered: true });
  const hyakki3 = G.triggerHyakkiYagyo(s3, em3.id);
  const beforeClearCount = hyakki3.count;
  G.configure(s3, s3.party, "mina", "safe", 2, s3, em3.id);
  G.depart(s3);
  finishTrip(s3);
  assert.equal(s3.history[0].cleared, true);
  assert.ok(hyakki3.count < beforeClearCount, "clearing source dungeon weakens active Hyakki Yagyo");
});

test("勢力図オーバーレイに接近ルート・百鬼夜行・湧出ダンジョン成長が3D・水彩両方で描画される", () => {
  const { voxel, maps, ops, ctx } = loadMapEnv();
  const s = matureGuild(G.initial(), 3);
  const em = G.spawnEmergentDungeon(s, "amberMines", "ironFissure", { discovered: true });
  G.growDungeon(s, em.id, 1, 3);
  const hyakki = G.triggerHyakkiYagyo(s, em.id);
  const app = G.startMonsterApproach(s, "mossWoods", { detected: true });

  const overlay = Object.keys(G.territoryDefs).map(id => {
    const snap = G.territorySnapshot(s, id);
    const lead = snap.approaches.find(a => a.kind === "hyakki") || snap.approaches[0] || null;
    return {
      id,
      status: snap.displayStatus,
      dominant: snap.displayDominant,
      factionColor: snap.displayDominant ? G.monsterFactions[snap.displayDominant].color : null,
      tension: snap.displayTension,
      activeSub: !!snap.activeSub,
      emergentCount: snap.emergentDungeons.length,
      growthStage: Math.max(snap.staticGrowth?.stage || 0, ...snap.emergentDungeons.map(d => d.stage || 0), 0),
      approach: lead ? { id: lead.id, kind: lead.kind, step: lead.step, totalSteps: lead.totalSteps, ratio: lead.step / lead.totalSteps } : null
    };
  });

  assert.ok(overlay.some(o => o.approach?.id === hyakki.id));
  assert.ok(overlay.some(o => o.approach?.id === app.id));
  assert.ok(overlay.some(o => o.emergentCount === 1));

  for (const cam of [null, voxel.worldCamera(0), voxel.worldCamera(9)]) {
    ops.length = 0;
    maps.drawTerritoryOverlay(ctx, overlay, cam, 2.0);
    const ellipses = ops.filter(op => op[0] === "ellipse");
    const lines = ops.filter(op => op[0] === "lineTo");
    assert.ok(ellipses.length >= 16, "renders territory, emergent/growth rings & approach beacons");
    assert.ok(lines.length >= 6, "renders approach march routes & directional arrows");
    const [ax, ay] = maps.approachPoint("amberMines", 0.5, cam);
    assert.ok(Number.isFinite(ax) && Number.isFinite(ay));
  }
});
