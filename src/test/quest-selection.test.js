const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine.js");

const reload = s => G.restore(JSON.parse(JSON.stringify(s)));
const morning = s => G.advanceTime(s,G.departureDelay);
const plan = s => G.morningPlans(s)[0];

test("共通設定の継承、隊専用の上書きと解除は旧セーブと増隊後にも有効", () => {
  const s = reload(G.initial());
  G.setPriority(s,"reward");
  assert.equal(plan(s).quest,"ore");
  G.setQuestRules(s,null,{minReward:500});
  assert.match(plan(s).message,/下限/);
  G.unlockParty(s);
  const other = s.extraParties[0];
  G.configure(s,["gald"],"gald","safe",0,other);
  G.setQuestRules(s,s,{minReward:360});
  assert.deepEqual(G.morningPlans(reload(s)).map(p => p.quest),["ore",undefined]);
  G.setQuestRules(s,s,null);
  assert.equal(plan(s).quest,undefined);
  G.setQuestRules(s,null,null);
  assert.deepEqual(G.morningPlans(s).map(p => p.quest),["ore","herb"]);
});

test("危険度は平均レベル相対で判定し、範囲内の選択には隊長の性格が残る", () => {
  const s = G.initial();
  G.setPriority(s,"shortage");
  G.setQuestRules(s,s,{maxGap:0});
  assert.equal(plan(s).quest,"herb");
  for (const p of s.roster) p.level = 3;
  assert.equal(plan(s).quest,"ore");
  s.leader = "gald";
  assert.equal(plan(s).quest,"herb");
});

test("深さと距離の境界に収まる発見済みの行き先を探す", () => {
  const s = G.initial();
  s.discoveries.hollow = {week:1};
  s.discoveries.mine = {week:1};
  G.setPriority(s,"depth");
  G.setQuestRules(s,s,{maxDepth:4,maxDistance:1});
  assert.equal(plan(s).dungeon,"moss");
  G.setQuestRules(s,s,{maxDepth:3,maxDistance:2});
  assert.equal(plan(s).dungeon,"hollow");
  G.setQuestRules(s,s,{maxDepth:2,maxDistance:1});
  assert.equal(plan(s).quest,undefined);
  assert.match(plan(s).offer.reason,/深さ/);
  s.dungeon = "mine";
  G.setQuestRules(s,s,{maxDistance:2});
  assert.notEqual(plan(s).dungeon,"mine");
});

test("種類の優先と回避、報酬の下限、討伐と護衛の達成条件", () => {
  const s = G.initial(); s.unlocked = true;
  for (const kind of ["hunt","escort","delivery","gather"]) {
    G.setQuestRules(s,s,{kinds:{[kind]:"prefer"}});
    assert.equal(G.quests[plan(s).quest].kind,kind);
  }
  G.setQuestRules(s,s,{minReward:361,kinds:{hunt:"avoid",delivery:"avoid"}});
  assert.ok(!plan(s).quest && !plan(s).offer);
  for (const kind of ["hunt","escort"]) {
    const t = G.initial(); t.unlocked = true;
    G.setQuestRules(t,t,{kinds:{[kind]:"prefer"}});
    morning(t);
    t.trip.cargo = {ore:4,herb:4};
    G.returnHome(t);
    assert.equal(t.history[0].success,false);
    const u = G.initial(); u.unlocked = true;
    G.setQuestRules(u,u,{kinds:{[kind]:"prefer"}});
    morning(u);
    for (let n=0; n<80 && u.phase==="explore"; n++) {
      if (u.trip.pending) G.reply(u,"delegate");
      else G.step(u);
    }
    assert.equal(u.history[0].success,true);
  }
});

test("軽傷と疲労を個別に設定でき、性格や高額報酬で出発条件を破らない", () => {
  for (const [rule,loss] of [["fullHP","missingHP"],["fullMP","spentMP"]]) {
    const s = G.initial(); s.roster[0][loss] = 1;
    assert.ok(plan(s).quest);
    G.setQuestRules(s,s,{[rule]:true});
    assert.equal(plan(s).leave,true);
    assert.ok(!plan(s).offer);
    morning(s);
    assert.equal(s.leaveWeek,s.week);
    assert.equal(s.phase,"prep");
  }
});

function consultation() {
  const s = G.initial();
  G.setQuestRules(s,null,{maxGap:0});
  G.setPriority(s,"reward");
  morning(s);
  assert.equal(s.questOffer.quest,"ore");
  assert.equal(s.phase,"prep");
  assert.equal(s.gold,240);
  return reload(s);
}

test("条件外の相談は復元でき、承認時だけ補給・出発し、辞退と期限切れは待機", () => {
  const s = consultation();
  G.replyQuestOffer(s,s,true);
  assert.equal(s.trip.quest,"ore");
  assert.equal(s.guildQuestRules.maxGap,0);
  assert.ok(s.gold < 240 && !s.questOffer);
  assert.throws(() => G.replyQuestOffer(s,s,true));
  const declined = consultation();
  G.replyQuestOffer(declined,declined,false);
  morning(declined);
  assert.equal(declined.phase,"prep");
  assert.equal(declined.gold,240);
  const expired = consultation();
  G.advanceTime(expired,G.weekMillis-expired.clock.elapsed);
  assert.ok(!expired.questOffer);
  assert.match(expired.morningMail.map(n=>n.message).join(" "),/返信期限/);
  assert.throws(() => G.replyQuestOffer(expired,expired,true));
});

test("相談の返事で再度資金・他隊の受注を確認し、不成立では状態を変更しない", () => {
  const s = consultation();
  s.gold = 0;
  let before = JSON.stringify(s);
  assert.throws(() => G.replyQuestOffer(s,s,true),/資金/);
  assert.equal(JSON.stringify(s),before);
  s.gold = 240;
  G.unlockParty(s);
  const other = s.extraParties[0];
  G.configure(s,["gald"],"gald","safe",0,other);
  G.setQuest(s,"ore",other);
  G.depart(s,other);
  before = JSON.stringify(s);
  assert.throws(() => G.replyQuestOffer(s,s,true),/受注/);
  assert.equal(JSON.stringify(s),before);
});
