const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine");

const reload = s => G.restore(JSON.parse(JSON.stringify(s)));

function veterans(level = 10) {
  const s = G.initial();
  s.gold = 20000;
  s.town.landmark = "observatory";
  for (const [i,p] of s.roster.entries()) {
    p.job = ["bladeSaint","hero","greatSage"][i];
    p.skills = [...G.jobs[p.job].skills];
    p.level = level;
    p.rank = 4;
  }
  return s;
}
function finish(s) {
  for (let i = 0; i < 400 && s.phase === "explore"; i++) {
    if (s.trip.pending) G.reply(s,s.trip.pending.type === "crisis" ? "return" : "delegate");
    else G.step(s);
  }
  assert.equal(s.phase,"report");
  return s.history[0];
}
function travel(s,dungeon) {
  G.depart(s,s,{...s,dungeon},true);
  return finish(s);
}

test("観星塔の踏破から順に発見。途中帰還は解放せず、旧セーブは踏破済みの地図を引き継ぐ", () => {
  const s = veterans();
  s.discoveries.spire = null;
  delete s.endgame;
  const restored = reload(s);
  assert.equal(restored.endgame.hunt,null);
  G.depart(restored,restored,{...restored,dungeon:"spire"},true);
  G.returnHome(restored);
  assert.ok(!G.dungeonOpen(restored,"caldera"));
  G.nextWeek(restored);
  assert.ok(travel(restored,"spire").log.some(e=>e.discovery === "caldera"));
  delete restored.discoveries.caldera;
  assert.ok(G.dungeonOpen(reload(restored),"caldera"));
  assert.ok(!G.dungeonOpen(restored,"eclipse"));
  assert.ok(!G.dungeonOpen(G.initial(),"caldera"));
});

test("炉守を倒して得た紅晶を鍛造・装備でき、再討伐で別の隊員の分も集められる", () => {
  let s = veterans();
  s.discoveries.caldera = null;
  G.depart(s,s,{...s,dungeon:"caldera"},true);
  while (!s.trip.fight) G.step(s);
  s = reload(s);
  assert.equal(s.trip.fight.enemies[0].kind,"kilnkeeper");
  assert.ok(finish(s).cleared);
  assert.ok(s.discoveries.eclipse);
  assert.equal(s.endgame.materials.emberglass,1);
  assert.equal(s.endgame.hunt.due,s.week+2);
  assert.ok(s.guildProgress.feats.some(e=>e.kind === "deepBoss"));
  G.forgeDeepGear(s,"emberblade");
  const index = s.equipment.length-1, before = G.outfittedStat(s,s.roster[0],"atk");
  G.wearOrder(s,index,s.party[0]);
  assert.equal(G.outfittedStat(s,s.roster[0],"atk"),before+17);
  assert.equal(s.endgame.materials.emberglass,0);
  assert.throws(()=>G.forgeDeepGear(s,"emberblade"),/素材/);
  G.nextWeek(s);
  assert.ok(travel(s,"caldera").cleared);
  G.forgeDeepGear(s,"emberblade",null);
  assert.equal(s.equipment.filter(i=>i.name === G.deepRecipes.emberblade.name).length,2);
  assert.deepEqual(reload(s).endgame,s.endgame);
});

test("星喰宮は最終階級でも戦力不足で撤退。育った隊の再踏破は素材と偉業を毎回、星冠は一つ", () => {
  const weak = veterans(10);
  weak.discoveries.eclipse = null;
  weak.roster[0].rank = 3;
  assert.throws(()=>G.depart(weak,weak,{...weak,dungeon:"eclipse"}),/階級/);
  weak.roster[0].rank = 4;
  assert.ok(!travel(weak,"eclipse").cleared);
  assert.equal(weak.endgame.materials.nightstone,0);
  assert.equal(weak.equipment.filter(i=>i.relic === "starcrown").length,0);

  const strong = veterans(20);
  strong.discoveries.eclipse = null;
  for (let run = 0; run < 2; run++) {
    assert.ok(travel(strong,"eclipse").cleared);
    G.nextWeek(strong);
  }
  assert.equal(strong.guildProgress.feats.filter(f=>f.kind === "starThrone").length,2);
  assert.equal(strong.endgame.materials.nightstone,2);
  assert.equal(strong.equipment.filter(i=>i.relic === "starcrown").length,1);
});

test("鋳造殿の危険は既存の恒常デバフ・死亡と消失の仕組みに反映される", t => {
  const s = veterans();
  s.town.landmark = null;
  s.discoveries.caldera = null;
  G.depart(s,s,{...s,dungeon:"caldera"},true);
  G.step(s);
  const rng = t.mock.method(Math,"random",()=>0);
  G.step(s);
  assert.ok(s.roster.every(p=>Object.keys(p.debuffs).length));
  let roll = 0;
  rng.mock.mockImplementation(()=>roll++ % 2 ? .999 : 0);
  G.step(s);
  assert.equal(s.phase,"report");
  assert.equal(s.alumni.filter(p=>p.departure.kind === "lost").length,3);
  assert.equal(s.endgame.materials.emberglass,0);
  assert.ok(!s.history[0].cleared);
});

function huntState(level) {
  const s = veterans(level);
  G.hire(s);
  G.unlockParty(s);
  const team = s.extraParties[0];
  const shion = G.person(s,"shion");
  Object.assign(shion,{level,rank:4,job:"divineBow",skills:[...G.jobs.divineBow.skills]});
  G.configure(s,["popo","shion"],"shion","safe",0,team);
  s.discoveries.eclipse = null;
  return reload(s);
}

test("合同討伐は予兆から2週準備。登録・取消・遠征との排他・参加資格の再検証・再読込", () => {
  const s = huntState(20);
  const due = s.endgame.hunt.due;
  G.selectHuntTeam(s,1);
  assert.throws(()=>G.launchHunt(s),/到着/);
  assert.throws(()=>G.depart(s),/合同討伐/);
  assert.ok(G.morningPlans(s).some(p=>p.team === s && !p.quest && /合同討伐/.test(p.message)));
  G.selectHuntTeam(s,1);
  G.depart(s);
  assert.equal(s.phase,"explore");
  G.returnHome(s);
  G.selectHuntTeam(s,1);
  G.nextWeek(s);
  G.nextWeek(s,true);
  assert.equal(s.week,due);
  assert.throws(()=>G.launchHunt(s),/2隊/);
  G.selectHuntTeam(s,2);
  const saved = reload(s);
  const p = G.person(saved,"shion");
  p.readyWeek = due+1;
  const snapshot = JSON.stringify(saved);
  assert.throws(()=>G.launchHunt(saved),/療養/);
  assert.equal(JSON.stringify(saved),snapshot);
  p.readyWeek = due;
  assert.deepEqual(saved.endgame.hunt.teams,[1,2]);
});

test("天鯨は全隊でHPを削る。報酬は一決行に一度、敗北時は負傷、見送り後も次の予兆が届く", () => {
  for (const [level,expectWin] of [[26,true],[1,false]]) {
    let s = huntState(level);
    G.selectHuntTeam(s,1);
    G.selectHuntTeam(s,2);
    while (s.week < s.endgame.hunt.due) G.nextWeek(s,true);
    const gold = s.gold;
    const r = G.launchHunt(s);
    assert.equal(r.won,expectWin);
    assert.equal(r.parties.length,2);
    assert.ok(r.parties.every(p=>p.damage>0));
    assert.equal(r.hp,Math.max(0,G.huntBoss.hp-r.parties.reduce((n,p)=>n+p.damage,0)));
    assert.equal(s.gold-gold,expectWin ? G.huntBoss.gold : 0);
    assert.equal(s.endgame.materials.scale,expectWin ? 2 : 0);
    assert.equal(s.guildProgress.feats.some(f=>f.kind === "grandHunt"),expectWin);
    if (!expectWin) assert.ok(s.roster.some(p=>p.injury && p.readyWeek>s.week+1));
    assert.throws(()=>G.launchHunt(s),/到着/);
    s = reload(s);
    assert.deepEqual(s.endgame.reports[0],r);
    while (!s.endgame.hunt) G.nextWeek(s,true);
    const due = s.endgame.hunt.due;
    while (s.week <= due) G.nextWeek(s,true);
    assert.deepEqual(s.endgame.reports[0],{week:due,missed:true});
    assert.equal(s.endgame.materials.scale,expectWin ? 2 : 0);
  }
});
