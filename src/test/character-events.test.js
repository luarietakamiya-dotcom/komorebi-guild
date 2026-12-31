const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const G = require("../engine.js");
const waitForGuest = require("./wait-for-guest");

const gameDir = path.join(__dirname, "..");
const reload = s => G.restore(JSON.parse(JSON.stringify(s)));

function assertCleanText(ev) {
  const texts = [
    ev.title, ev.teaser, ev.context,
    ...(ev.lines || []).map(l => l.speakerName + ":" + l.text),
    ...(ev.choices || []).flatMap(c => [c.label, c.hint, ...(c.reply || []).map(l => l.text)]),
    ...(ev.ackReply ? [ev.ackReply.text] : [])
  ].filter(Boolean);
  for (const t of texts) {
    assert.doesNotMatch(t, /[{}]|undefined|null/, `unreplaced token in: ${t}`);
  }
}

function openGame(saved) {
  const elements = new Map(), handlers = {};
  function element(selector) {
    if (selector === "canvas[data-scene]") return null;
    if (!elements.has(selector)) elements.set(selector, {
      innerHTML: "", hidden: false, focus() {}, append() {}, querySelector() { return null; },
      classList: { add() {}, remove() {} }
    });
    return elements.get(selector);
  }
  const dialogEvents = {};
  Object.assign(element("#dialog"), {
    open: false,
    setAttribute() {}, addEventListener(type, fn) { dialogEvents[type] = fn; },
    showModal() { this.open = true; }, close() { this.open = false; }
  });
  const app = ["icons.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]
    .map(file => fs.readFileSync(path.join(gameDir, file), "utf8")).join("\n");
  vm.runInNewContext(app, {
    Guild: G, URLSearchParams, performance: { now: () => 0 }, cancelAnimationFrame() {},
    window: { location: { search: "" }, scrollTo() {} },
    FormData: class extends Map { constructor(form) { super(Object.entries(form.fields)); } },
    document: { body: element("body"), querySelector: element, addEventListener(type, fn) { handlers[type] = fn; } },
    localStorage: { getItem() { return saved; }, setItem(k, v) { saved = v; } },
    setTimeout() { return 1; }, clearTimeout() {}
  });
  return {
    click(action, id, extra = {}) {
      handlers.click({ target: { closest: () => ({ dataset: { action, id, ...extra } }) } });
    },
    select(id, value) {
      const el = element("#" + id);
      Object.assign(el, { id, value, dataset: {} });
      handlers.change({ target: el });
    },
    element,
    html: selector => element(selector).innerHTML,
    state: () => JSON.parse(saved),
    reload: () => openGame(saved)
  };
}

test("キャラ同士の交流イベントは性格・一人称・語尾の違いを反映し、選択で結果が変わる", () => {
  const s = G.initial();
  s.raids.nextWeek = 1000;
  // Mina (bold, あたし, casual だよ) & Popo (shy, ぼく, polite ですぅ…)
  const ev = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_pacing_clash", actorId: "mina", partnerId: "popo", force: true });
  assert.ok(ev);
  assertCleanText(ev);
  const allDialogue = ev.lines.map(l => l.text).join("\n");
  assert.match(allDialogue, /だよ/);
  assert.match(allDialogue, /ぼく/);
  assert.match(allDialogue, /ですぅ…/);

  // Compare two different choices on cloned states
  const sBalance = reload(s), sBack = reload(s);
  const resBalance = G.resolveCharacterEvent(sBalance, ev.id, "balance");
  const resBack = G.resolveCharacterEvent(sBack, ev.id, "back_a");
  assert.equal(resBalance.status, "resolved");
  assert.ok(G.affinity(sBalance, "mina", "popo") > G.affinity(sBack, "mina", "popo"));
  assert.ok(G.person(sBack, "mina").morale > G.person(sBalance, "mina").morale);

  // Rumor interaction records rumor
  const rumorEv = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_tavern_rumor", actorId: "mina", partnerId: "gald", force: true });
  assertCleanText(rumorEv);
  const resRumor = G.resolveCharacterEvent(s, rumorEv.id, "note");
  assert.equal(s.characterEvents.rumors.length, 1);
  assert.ok(resRumor.effectsText.some(t => t.includes("うわさ")));

  // No-choice slice-of-life vignette resolves cleanly with null choice
  const teaEv = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_quiet_tea", actorId: "gald", partnerId: "popo", force: true });
  assert.equal(teaEv.choices.length, 0);
  assertCleanText(teaEv);
  const beforeBond = G.affinity(s, "gald", "popo");
  const resTea = G.resolveCharacterEvent(s, teaEv.id);
  assert.equal(resTea.choiceId, "ack");
  assert.equal(G.affinity(s, "gald", "popo"), beforeBond + 3);
});

test("個人エピソードと好感度・結婚・子供・二世・引退住人の仕組みが連動する", t => {
  t.mock.method(Math, "random", () => 0);
  const s = G.initial();
  s.raids.nextWeek = 1000;
  s.gold = 2000;
  G.hire(s); // Shion joins

  // Personal worry / goal / skill / backstory
  for (const tid of ["pers_worry_consult", "pers_goal_ambition", "pers_skill_shine", "pers_backstory_echo"]) {
    const ev = G.triggerCharacterEvent(s, { kind: "personal", templateId: tid, actorId: "mina", force: true });
    assert.ok(ev, `personal template ${tid} builds`);
    assertCleanText(ev);
    const goldBefore = s.gold;
    const res = G.resolveCharacterEvent(s, ev.id, ev.choices[0].id);
    assert.equal(res.status, "resolved");
    if (tid === "pers_skill_shine") assert.equal(s.gold, goldBefore + 20);
  }

  // Raise affinity Mina <-> Gald to 100 -> high-bond interaction & marriage & child & heir!
  while (G.affinity(s, "mina", "gald") < 100) {
    G.giveGift(s, "mina", "gald");
    if (G.affinity(s, "mina", "gald") < 100) G.nextWeek(s, true);
  }
  const bondEv = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_close_bond", actorId: "mina", partnerId: "gald", force: true });
  assert.ok(bondEv);
  assertCleanText(bondEv);
  G.resolveCharacterEvent(s, bondEv.id, "cheer");

  G.marry(s, "mina", "gald");
  const spouseEv = G.triggerCharacterEvent(s, { kind: "personal", templateId: "pers_spouse_evening", actorId: "mina", force: true });
  assert.ok(spouseEv);
  assertCleanText(spouseEv);
  G.resolveCharacterEvent(s, spouseEv.id, "sweets");

  // Child & parent-child episode
  const child = G.welcomeChild(s, "mina", "gald", "ハル");
  const parentEv = G.triggerCharacterEvent(s, { kind: "personal", templateId: "pers_parent_child", actorId: "mina", force: true });
  assert.ok(parentEv);
  assertCleanText(parentEv);
  assert.match(parentEv.teaser, /ハル/);
  G.resolveCharacterEvent(s, parentEv.id, "praise");

  // Grow child to adult, enlist -> second-generation heir episode!
  child.age = G.species[child.species].adult;
  G.enlistChild(s, child.id);
  const heirEv = G.triggerCharacterEvent(s, { kind: "personal", templateId: "pers_heir_pride", actorId: child.id, force: true });
  assert.ok(heirEv);
  assertCleanText(heirEv);
  const affBefore = G.affinity(s, child.id, "mina");
  G.resolveCharacterEvent(s, heirEv.id, "tell_tale");
  assert.equal(G.affinity(s, child.id, "mina"), affBefore + 7);

  // Retired resident interaction
  G.retire(s, "gald");
  const retiredEv = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_retired_chat", actorId: "mina", partnerId: "gald", force: true });
  assert.ok(retiredEv);
  assertCleanText(retiredEv);
  G.resolveCharacterEvent(s, retiredEv.id, "listen");
  assert.deepEqual(reload(s), s);
});

test("全9人のユニークキャラに来訪・勧誘エピソードと加入後の専用イベントがある", () => {
  const uniqueIds = Object.keys(G.uniqueGuests);
  assert.equal(uniqueIds.length, 9);

  for (const id of uniqueIds) {
    const s = G.initial();
    s.raids.nextWeek = 1000;
    s.gold = 5000;
    s.metrics = [40, 80, 100, 80];
    G.build(s, "west", "inn");
    G.build(s, "east", "shop", "alchemy");
    s.discoveries.canal = { week: 1, message: "発見" };
    s.raids.reports.push({ repelled: true, week: 1 });
    s.history.push({ success: true, wins: 1, path: ["gate"], log: [], unit: [{ state: "ok" }, { state: "ok" }] });

    // Place unique character as current visitor
    if (!s.visitors.includes(id)) s.visitors.push(id);
    const guest = G.visitorList(s).find(p => p.id === id);
    const beforeOffer = G.scoutStatus(s, guest, "basic");
    assert.equal(beforeOffer.storyBonus, 0);

    // Trigger & resolve unique visit story
    const visitEv = G.startUniqueVisitEvent(s, id);
    assert.equal(visitEv.kind, "unique_visit");
    assert.equal(visitEv.templateId, "visit_" + id);
    assertCleanText(visitEv);
    const visitRes = G.resolveCharacterEvent(s, visitEv.id, visitEv.choices[0].id);
    assert.equal(visitRes.status, "resolved");

    const afterOffer = G.scoutStatus(s, guest, "basic");
    assert.equal(afterOffer.storyBonus, 8, `${id} visit story grants negotiation bonus`);

    // Recruit unique character & verify post-join unique story
    assert.ok(G.scout(s, id, "premium"));
    const storyEv = G.triggerCharacterEvent(s, { kind: "unique_story", actorId: id, force: true });
    assert.ok(storyEv, `${id} has dedicated post-join unique story`);
    assert.equal(storyEv.kind, "unique_story");
    assert.equal(storyEv.templateId, "unique_" + id);
    assertCleanText(storyEv);
    const storyRes = G.resolveCharacterEvent(s, storyEv.id, storyEv.choices[0].id);
    assert.equal(storyRes.status, "resolved");
    assert.ok(G.person(s, id).career.some(e => e.charEvent === "unique_" + id));

    // One-shot: without force, unique story does not trigger a second time
    const repeat = G.triggerCharacterEvent(s, { kind: "unique_story", actorId: id });
    assert.equal(repeat, null);
  }
});

test("頻度は控えめでクールダウン・オフ・襲撃中抑制・スキップ・旧セーブ互換・script順を守る", t => {
  const s = G.initial();
  s.raids.nextWeek = 1000;
  // Week 1 starts quiet (no clutter during tutorial)
  assert.equal(G.activeCharacterEvent(s), null);

  // Off setting suppresses automatic events
  G.setCharacterEventRate(s, "off");
  for (let i = 0; i < 6; i++) G.nextWeek(s, true);
  assert.equal(G.activeCharacterEvent(s), null);

  // Quiet cadence respects cooldown (at least 2 weeks between auto triggers)
  t.mock.method(Math, "random", () => 0);
  G.setCharacterEventRate(s, "quiet");
  const triggerWeeks = [];
  for (let i = 0; i < 8; i++) {
    G.nextWeek(s, true);
    const ev = G.activeCharacterEvent(s);
    if (ev && ev.kind !== "unique_visit") {
      triggerWeeks.push(s.week);
      // Skip must not alter morale/gold/bonds
      const gold = s.gold, morales = s.roster.map(p => p.morale);
      const skipped = G.skipCharacterEvent(s, ev.id);
      assert.equal(skipped.status, "skipped");
      assert.equal(s.gold, gold);
      assert.deepEqual(s.roster.map(p => p.morale), morales);
    }
  }
  assert.ok(triggerWeeks.length >= 2 && triggerWeeks.length <= 5, `modest cadence: ${triggerWeeks}`);
  for (let i = 1; i < triggerWeeks.length; i++) {
    assert.ok(triggerWeeks[i] - triggerWeeks[i - 1] >= 2, "respects 2-week quiet cooldown");
  }
  assert.ok(s.characterEvents.history.some(h => h.status === "skipped"));

  // Legacy save without characterEvents migrates cleanly without breaking expedition/notices/mail
  const old = G.initial();
  G.depart(old);
  G.step(old);
  const tripSnapshot = structuredClone(old.trip);
  delete old.characterEvents;
  const migrated = reload(old);
  assert.deepEqual(migrated.trip, tripSnapshot);
  assert.ok(migrated.characterEvents);
  assert.equal(migrated.characterEvents.rate, "quiet");
  assert.deepEqual(migrated.eventNotices, []);
  assert.deepEqual(reload(migrated), migrated);

  // index.html script order preserved
  const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts, ["engine.js", "icons.js", "stacks.js", "voxel.js", "voxel-maps.js", "scenery.js", "app.js"]);
});

test("画面操作でポップアップ・選択・スキップ・来訪者会話・履歴読み返し・頻度設定が機能する", () => {
  const s = G.initial();
  s.raids.nextWeek = 1000;
  s.metrics[0] = 25;
  s.week = 4;
  const ev = G.triggerCharacterEvent(s, { kind: "interaction", templateId: "inter_gear_help", actorId: "mina", partnerId: "gald", force: true });

  // Floating notice appears when no critical eventNotice is blocking
  let game = openGame(JSON.stringify(s));
  assert.equal(game.element("#event-notice").hidden, true);
  assert.equal(game.element("#char-event-notice").hidden, false);
  assert.match(game.html("#char-event-notice"), /出発前の道具直し/);

  // Open modal, choose option, see reply & effects, and verify persisted history
  game.click("char-event-open", ev.id);
  assert.equal(game.element("#dialog").open, true);
  assert.match(game.html("#dialog-body"), /出発前の道具直し/);
  game.click("char-event-choose", ev.id, { choice: "praise" });
  assert.match(game.html("#dialog-body"), /選んだ対応/);
  assert.match(game.html("#dialog-body"), /好感度/);
  game.click("close");
  assert.equal(game.element("#char-event-notice").hidden, true);

  // Reload & verify history appears in mail and history tabs, and can be reviewed
  game = game.reload();
  game.click("nav", "mail");
  assert.match(game.html("#screen"), /キャライベント履歴（1件）/);
  game.click("nav", "history");
  assert.match(game.html("#screen"), /ギルドの日常・キャライベント履歴（1件）/);
  game.click("char-event-review", ev.id);
  assert.equal(game.element("#dialog").open, true);
  assert.match(game.html("#dialog-body"), /出発前の道具直し/);
  game.click("close");

  // Unique visitor detail allows initiating unique visit story directly
  const s2 = G.initial();
  s2.raids.nextWeek = 1000;
  s2.metrics[0] = 25;
  waitForGuest(s2, "shusai");
  const g2 = openGame(JSON.stringify(s2));
  g2.click("nav", "hall");
  g2.click("guest", "shusai");
  assert.match(g2.html("#dialog-body"), /来訪者と話す（固有の出会い）/);
  g2.click("unique-visit-talk", "shusai");
  assert.match(g2.html("#dialog-body"), /シュウサイ/);
  const visitId = g2.state().characterEvents.active.id;
  g2.click("char-event-choose", visitId, { choice: "respect" });
  assert.match(g2.html("#dialog-body"), /契約交渉評価 ＋8/);
  g2.click("close");
  g2.click("guest", "shusai");
  assert.match(g2.html("#dialog-body"), /来訪時のやり取りで好印象を得ています（評価 ＋8）/);

  // Help modal changes character event rate and persists across reload
  g2.click("help");
  assert.match(g2.html("#dialog-body"), /id="char-event-rate"/);
  g2.select("char-event-rate", "often");
  assert.equal(g2.reload().state().characterEvents.rate, "often");
});
