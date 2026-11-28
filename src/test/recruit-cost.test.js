const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine.js");

const reload = s => G.restore(JSON.parse(JSON.stringify(s)));

test("一般来訪者の階級・レベル・実績と希少さが支度金と週給に反映される", () => {
  const s = G.initial(), beginner = s.registry.find(p => p.id === "guest-0");
  const quote = p => G.scoutStatus(s,p,"basic");
  assert.equal(quote(beginner).price,30);
  assert.equal(quote(beginner).wage,12);
  let previous = quote(beginner);
  for (const extra of [{rank:3}, {level:5}, {contacts:6}, {career:[{exam:true}]}, {id:"shusai"}]) {
    Object.assign(beginner,extra);
    const next = quote(beginner);
    assert.ok(next.price > previous.price);
    assert.ok(next.wage >= previous.wage);
    previous = next;
  }
  assert.ok(previous.price > 7*30);
  assert.ok(previous.wage > 3*12);
});

test("直接雇用は金庫だけで賄い、応募者の契約見積どおりに支払う", () => {
  const s = G.initial(), p = G.recruit(s);
  assert.equal(G.hireCost(p),50);
  assert.equal(G.hireStatus(s,p).wage,12);
  Object.assign(p,{rank:3,level:6,contacts:3});
  const {price,wage} = G.hireStatus(s,p);
  assert.ok(price > 6*50);
  s.wallet = 100;
  s.gold = price+99;
  assert.throws(() => G.hire(s),/あと1G/);
  assert.equal(s.gold,price+99);
  s.gold++;
  G.hire(s);
  assert.equal(G.guildGold(s),0);
  assert.equal(G.weeklyWage(G.person(reload(s),p.id)),wage);
});

test("交渉で拒否された理由と成立条件が残り、再読込と再提示で二重払いしない", () => {
  let s = G.initial();
  const p = s.registry.find(p => p.id === "shusai");
  s.visitors = [p.id];
  s.gold = 1000;
  assert.throws(() => G.scout(s,p.id,"premium"),/討伐/);
  s.history.push({wins:1,path:["gate"],log:[]});
  const basic = G.scoutStatus(s,p,"basic");
  assert.equal(G.scout(s,p.id,"basic"),false);
  assert.ok(p.career.at(-1).message.includes(basic.refusal));
  assert.equal(s.gold,1000);
  s = reload(s);
  const quote = G.scoutStatus(s,G.visitorList(s)[0],"premium");
  s.gold = quote.price-1;
  assert.throws(() => G.scout(s,p.id,"premium"),/あと1G/);
  s.gold++;
  assert.ok(G.scout(s,p.id,"premium"));
  assert.equal(s.gold,0);
  const member = G.person(reload(s),p.id);
  assert.equal(G.weeklyWage(member),quote.wage);
  assert.match(member.career.at(-1).message,new RegExp("支度金"+quote.price+"G、契約時の週給"+quote.wage+"G"));
  assert.throws(() => G.scout(s,p.id,"premium"));
});

test("旧所属者は旧給与で、新契約の手当は遠征週も休養週も一度だけ精算する", () => {
  let s = G.initial();
  const old = s.registry.find(p => p.id === "shusai");
  s.registry = s.registry.filter(p => p !== old);
  s.roster.push(old);
  s = reload(s);
  assert.equal(G.weeklyWage(G.person(s,old.id)),10+2*old.level);
  const previous = G.payroll(s);
  const p = s.registry.find(p => p.id === "guest-5");
  s.visitors = [p.id];
  s.gold = 2000;
  const {wage} = G.scoutStatus(s,p,"premium");
  G.scout(s,p.id,"premium");
  const allowance = wage-(10+2*p.level);
  assert.ok(allowance > 0);
  assert.equal(G.payroll(s),previous+wage);
  G.unlockParty(s);
  const second = s.extraParties[0];
  G.configure(s,[p.id],p.id,"safe",0,second);
  G.depart(s);
  G.depart(s,second);
  assert.deepEqual([s.trip.quote.wages,second.trip.quote.wages],[previous+wage,0]);
  s = reload(s);
  G.returnHome(s,s.extraParties[0]);
  G.returnHome(s);
  assert.equal(G.reportFor(s,s).actual.wages,previous+wage);
  let before = s.gold;
  G.nextWeek(s);
  assert.equal(s.gold,before);
  before = s.gold;
  G.nextWeek(s,true);
  assert.equal(s.gold,before+30-allowance);
  assert.ok(s.morningMail.some(m => m.message.includes("契約手当"+allowance+"G")));
});
