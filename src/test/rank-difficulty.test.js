const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine");

const reload = s => G.restore(JSON.parse(JSON.stringify(s)));
const requirements = (s,p) => G.examStatus(s,p).requirements.map(r => [r.current,r.needed]);

test("達人試験は依頼参加だけで受けられず、本人の功績と第5層到達を要する", t => {
  t.mock.method(Math,"random",() => 0);
  const s = G.initial(), p = s.roster[0];
  Object.assign(p,{rank:2,level:4});
  p.career.push({depth:4},...Array.from({length:30},() => ({quest:"herb"})));
  assert.deepEqual(requirements(s,p).slice(2),[[0,12],[4,5]]);
  p.career.push(...Array.from({length:6},() => ({questSuccess:true})));
  s.roster[1].career.push({depth:8});
  assert.throws(() => G.takeExam(s,p.id),/受験条件/);
  assert.equal(p.examWeek,undefined);
  p.career.push({depth:5});
  assert.match(G.takeExam(s,p.id),/に合格/);
  assert.deepEqual(requirements(s,p).map(r => r[1]),[8,34,36,8,2]);
});

test("英雄試験は高得点でも実績と戦力が必須。防衛の支援を本人に数え、学院と厳しさは合格率に反映する", t => {
  t.mock.method(Math,"random",() => 0);
  const s = G.initial(), p = s.roster[0];
  Object.assign(p,{rank:3,level:8});
  p.career.push({depth:8},...Array.from({length:18},() => ({questSuccess:true})));
  s.town.landmark = "academy";
  s.ranks.strictness = "gentle";
  s.raids.reports.push({contributions:{gald:{damage:90},mina:{damage:0,support:0}}});
  assert.deepEqual(requirements(s,p).at(-1),[0,2]);
  assert.equal(G.examStatus(s,p).chance,0);
  p.career.push({bossWin:true});
  s.raids.reports.push({contributions:{mina:{support:1}}});
  assert.deepEqual(requirements(s,p).slice(2),[[44,36],[8,8],[2,2]]);
  assert.ok(requirements(s,p)[1][0] < 34);
  assert.throws(() => G.takeExam(s,p.id),/受験条件/);
  p.allocation.atk += 2;
  s.town.landmark = null;
  const chances = ["gentle","standard","strict"].map(strictness => {
    s.ranks.strictness = strictness;
    return G.examStatus(s,p).chance;
  });
  assert.ok(chances[0] > chances[1] && chances[1] > chances[2] && chances[2] > 0);
  s.town.landmark = "academy";
  assert.equal(G.examStatus(s,p).chance,chances[2]+20);
  assert.match(G.takeExam(s,p.id),/英雄への昇級試験.+に合格/);
});

test("遠征で得た実績を旧形式の履歴から一度だけ復元し、既得階級を維持する", t => {
  t.mock.method(Math,"random",() => 0.1);
  let s = G.initial();
  const p = s.roster[0];
  p.rank = 3;
  s.roster[1].rank = 4;
  G.depart(s);
  function finish() {
    for (let i=0;i<200 && s.phase === "explore";i++) {
      if (s.trip.pending) G.reply(s,"delegate");
      else G.step(s);
    }
    assert.equal(s.phase,"report");
  }
  finish();
  assert.equal(p.career.filter(e => e.questSuccess).length,1);
  G.nextWeek(s);
  for (const member of s.roster) member.level = 50;
  G.configure(s,s.party,p.id,"bold",0,s,"canal");
  G.depart(s);
  finish();
  assert.equal(p.career.filter(e => e.bossWin).length,1);
  const before = requirements(s,p);
  for (const entry of p.career) {
    delete entry.bossWin;
    delete entry.questSuccess;
  }
  p.career.push({week:2,message:G.huntBoss.name+"の合同討伐に参加し、撤退した。"});
  s = reload(s);
  const after = requirements(s,s.roster[0]);
  assert.equal(after[2][0],before[2][0]+4);
  assert.equal(after[4][0],2);
  assert.deepEqual(s.roster.map(member => member.rank),[3,4,1]);
  assert.deepEqual(reload(s),s);
});
