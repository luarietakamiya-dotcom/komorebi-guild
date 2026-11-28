const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const G = require("../engine.js");

test("どのサイズの空き地でも10種類から選び、費用を1回だけ支払う", () => {
  assert.equal(Object.keys(G.buildings).length, 10);
  for (const plot of G.plots) for (const [id,building] of Object.entries(G.buildings)) {
    const s = G.initial();
    const price = G.townPrice(plot,building);
    s.gold = price - 1;
    assert.throws(() => G.build(s,plot.id,id));
    assert.deepEqual(s.town.plots, {});
    assert.equal(s.gold,price - 1);
    s.gold++;
    G.build(s,plot.id,id);
    assert.equal(s.gold,0);
    s.gold = price;
    assert.throws(() => G.build(s,plot.id,id));
    assert.equal(s.gold,price);
    assert.equal(s.town.plots[plot.id],id);
  }
  const s = G.initial(), before = JSON.stringify(s);
  for (const args of [["unknown","shop"],["west","unknown"],["west","constructor"]])
    assert.throws(() => G.build(s,...args));
  assert.equal(JSON.stringify(s),before);
});

test("区画面積で収穫し、遠征後も休養後も翌週に一度だけ生産する", () => {
  let s = G.initial();
  s.gold = 10000;
  for (const [plot,kind] of Object.entries({square:"farm", brook:"farm", west:"forge",
    orchard:"shop", birch:"tavern", dawn:"inn", east:"school", mill:"bow", sunny:"magic", south:"wall", clover:"watch"}))
    G.build(s,plot,kind);
  assert.deepEqual(G.townTotals(s.town),{food:26,ore:1,income:23,strength:1,defense:23});
  const gold = s.gold;
  G.nextWeek(s,true);
  assert.deepEqual([s.town.food,s.stock.ore,s.gold,s.metrics[0]],[26,1,gold+53,1]);
  G.depart(s); G.returnHome(s);
  s = JSON.parse(JSON.stringify(s));
  const returned = s.gold;
  G.nextWeek(s);
  assert.deepEqual([s.town.food,s.stock.ore,s.gold,s.metrics[0]],[52,2,returned+23,2]);
  assert.throws(() => G.nextWeek(s));
  assert.equal(s.town.food,52);
});

// Exercise the actual maps, projection, model baking and cached drawing entry points.
function loadMap() {
  const noop = () => {};
  const context = new Proxy({
    createLinearGradient: () => ({addColorStop:noop}),
    getImageData: () => ({data:[0,0,0,0]})
  },{get: (target,key) => target[key] ?? noop});
  const sandbox = vm.createContext({Guild:G, document:{createElement:()=>({getContext:()=>context})},
    window:{matchMedia:()=>({matches:false})}, requestAnimationFrame:()=>1, cancelAnimationFrame:noop});
  for (const file of ["voxel.js","voxel-maps.js","scenery.js"])
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox);
  return vm.runInContext("({maps:GuildVoxelMaps, voxel:GuildVoxel, scenery:GuildScenery})",sandbox);
}

test("区画の地面をタイル単位で選べ、建築後の全巡回経路は占有を避ける", () => {
  const {maps,voxel} = loadMap(), view = voxel.views.town;
  const empty = maps.get("town"), tiles = new Set();
  for (const p of G.plots) {
    for (let col=0; col<p.size; col++) for (let row=0; row<p.size; row++) {
      const [px,py] = maps.farmTile(p,col,row);
      const key = [px,py].join(",");
      assert.ok(!tiles.has(key));
      tiles.add(key);
      assert.ok(px>0 && px<view.width && py>0 && py<view.height);
      assert.equal(empty.plotAtPixel(px,py)?.id,p.id);
    }
  }
  function lotsOnRoute(draw,id) {
    const {points,distances} = draw.routes[id], hits = new Set();
    assert.ok(points.length>1);
    for (let i=1;i<points.length;i++) {
      assert.ok(distances[i]>distances[i-1]);
      const [x,y] = voxel.projectGround(...points[i-1],0,view);
      const [a,b] = voxel.projectGround(...points[i],0,view);
      const steps = Math.ceil(Math.hypot(a-x,b-y));
      for (let k=0;k<=steps;k++) {
        const plot = empty.plotAtPixel(x+(a-x)*k/steps,y+(b-y)*k/steps);
        if (plot) hits.add(plot.id);
      }
    }
    return [...hits];
  }
  assert.deepEqual(lotsOnRoute(empty,"popo"),["clover"]);
  const ids=Object.keys(G.buildings);
  const built=Object.fromEntries(G.plots.map((p,i)=>[p.id,ids[i%ids.length]]));
  const developed=maps.get("town",built);
  assert.notEqual(developed,empty);
  assert.equal(maps.get("town",{...built}),developed);
  for (const id of ["mina","gald","popo","shion","toto","custom"])
    assert.deepEqual(lotsOnRoute(developed,id),[],id);
});

test("スクロール・縮小された地図のタップは該当区画を開き、街を離れると解除する", () => {
  const {maps,voxel,scenery} = loadMap(), view = voxel.views.town;
  const rect = {left:-223,top:104,width:view.width*.75,height:view.height*.75};
  const events = new Map(), selected = [];
  const canvas = {
    dataset:{scene:"town"}, clientWidth:rect.width,
    getContext:()=>({}), closest:()=>({clientWidth:375}), getBoundingClientRect:()=>rect,
    addEventListener:(name,fn)=>events.set(name,fn),
    removeEventListener(name,fn) { assert.equal(events.get(name),fn); events.delete(name); }
  };
  const stop = scenery.mount(canvas,{people:[],selectPlot:id=>selected.push(id)});
  for (const plot of G.plots) {
    const [x,y] = voxel.projectGround(...maps.plotCenter(plot),0,view);
    events.get("click")({clientX:rect.left+x*.75,clientY:rect.top+y*.75});
  }
  events.get("click")({clientX:rect.left+10,clientY:rect.top+10});
  assert.deepEqual(selected,G.plots.map(p=>p.id));
  stop();
  assert.equal(events.size,0);
});

test("石畳と川岸に沿って13区画の輪郭が閉じ、橋・川・広場・ギルド用地は選べない", () => {
  const {maps} = loadMap(), town = maps.get("town");
  assert.equal(maps.clearings.size,13);
  for (const {plot,edge} of maps.clearings.values()) {
    // Sample both sides of every edge, including the inward bends in the road.
    for (let i=0;i<edge.length;i++) {
      const [x,y] = edge[i], [a,b] = edge[(i+1)%edge.length];
      const len = Math.hypot(a-x,b-y), mx = (x+a)/2, my = (y+b)/2;
      const nx = (y-b)/len, ny = (a-x)/len;
      assert.equal(town.plotAtPixel(mx+nx,my+ny)?.id,plot.id);
      assert.equal(town.plotAtPixel(mx-nx,my-ny),undefined);
    }
  }
  for (const [x,y] of [
    [646,478],[515,485],[767,485], // plaza center and paving near either rim
    [771,283],[882,265],[991,270], // bridge and its approaches
    [718,146],[898,340],[1130,500], // river above and below the bridge
    [553,387],[646,354],[272,397],[657,644] // hall, lanes and junctions
  ]) assert.equal(town.plotAtPixel(x,y),undefined);
});

test("草地にポインターがある間だけ区画名を表示し、タッチは直接選択する", () => {
  const {maps,voxel,scenery} = loadMap(), view = voxel.views.town;
  const events = new Map(), visible = new Set(), picked = [];
  const viewport = { clientWidth:view.width, querySelector(selector) {
    const id = selector.match(/data-id="([^"]+)"/)[1];
    return {setAttribute:()=>visible.add(id),removeAttribute:()=>visible.delete(id)};
  }};
  const canvas = {dataset:{scene:"town"}, style:{}, clientWidth:view.width,
    getContext:()=>({}), closest:()=>viewport,
    getBoundingClientRect:()=>({left:0,top:0,width:view.width,height:view.height}),
    addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const stop = scenery.mount(canvas,{people:[],selectPlot:id=>picked.push(id)});
  function at(plot,pointerType="mouse") {
    const [clientX,clientY] = voxel.projectGround(...maps.plotCenter(plot),0,view);
    return {clientX,clientY,pointerType};
  }
  for (const plot of G.plots) {
    events.get("pointermove")(at(plot));
    assert.deepEqual([...visible],[plot.id]);
  }
  events.get("pointerleave")();
  const touch = at(G.plots[0],"touch");
  events.get("pointermove")(touch);
  assert.equal(visible.size,0);
  events.get("click")(touch);
  assert.deepEqual(picked,[G.plots[0].id]);
  stop();
  assert.equal(events.size,0);
});

test("全33区画の容量は両地図が使う境界の面積で決まり、最初の施設の種類に左右されない", () => {
  const {maps} = loadMap();
  assert.equal(maps.territoryClearings.size,33);
  for (const plot of G.allPlots) {
    const {edge} = maps.territoryClearings.get(plot.id);
    if (!plot.road) assert.equal(maps.clearings.get(plot.id).edge,edge);
    // Triangulate about the first vertex, independently of the engine's shoelace sum.
    const [x,y] = edge[0];
    let area = 0;
    for (let i=2;i<edge.length;i++) {
      const [a,b] = edge[i-1], [c,d] = edge[i];
      area += ((a-x)*(d-y)-(b-y)*(c-x))/2;
    }
    const expected = Math.abs(area) >= 8000 ? 2 : 1;
    for (const kind of [undefined,...Object.keys(G.buildingCatalog)]) {
      assert.equal(G.plotCapacity(plot,{[plot.id]:kind}),expected,plot.name);
    }
  }
  assert.equal(G.plotCapacity(G.plotForSite("sunny"),{}),2);
  assert.equal(G.plotCapacity(G.plotForSite("west"),{}),1);
});

test("二軒の敷地が収まる区画だけ増築できる。資金不足・不正な枠・満杯では支払わず、畑2軒は独立に収穫する", () => {
  for (const plot of G.territoryPlots) {
    const s = G.initial();
    const tiles = plot.size ** 2, price = G.townPrice(plot,G.buildings.farm);
    const [first,second] = plot.sites;
    const capacity = plot.area >= 8000 ? 2 : 1;
    assert.equal(plot.sites.length,tiles >= 16 ? 2 : capacity);
    assert.equal(G.plotCapacity(plot,s.town.plots),capacity);
    s.gold = 2*price;
    assert.throws(()=>G.build(s,plot.id+"-2","farm"));
    G.build(s,first,"farm");
    if (capacity === 2) {
      s.gold--;
      assert.throws(()=>G.build(s,second,"farm"));
      assert.equal(s.gold,price-1);
      s.gold++;
      G.build(s,second,"farm");
      assert.equal(s.gold,0);
      G.nextWeek(s,true);
      assert.equal(s.town.food,2*tiles);
      s.town.repairs[first] = {remaining:1,chance:1};
      assert.equal(G.townTotals(s.town).food,tiles);
    }
    s.gold = 3*price;
    const snapshot = JSON.stringify(s);
    for (const id of [first,plot.id+"-2",plot.id+"-3"]) assert.throws(()=>G.build(s,id,"farm"));
    assert.equal(JSON.stringify(s),snapshot);
  }
});

test("白樺の丘の旧セーブに増築し、元の畑を動かさず両方の収穫を酒場へ納品できる", () => {
  const saved = G.initial();
  saved.town.plots.birch = "farm";
  saved.town.food = 5;
  saved.gold = 1000;
  const s = G.restore(JSON.parse(JSON.stringify(saved)));
  const plot = G.plotForSite("birch"), {maps} = loadMap();
  assert.deepEqual(s.town.plots,{birch:"farm"});
  assert.equal(G.plotCapacity(plot,s.town.plots),2);
  const [first] = maps.sitePads(plot,s.town.plots);
  const shopState = G.initial();
  G.build(shopState,"birch","shop");
  assert.equal(G.plotCapacity(plot,shopState.town.plots),2);
  G.build(shopState,"birch-2","farm");
  assert.deepEqual(shopState.town.plots,{birch:"shop","birch-2":"farm"});
  assert.equal(s.gold,1000);
  G.build(s,"birch-2","farm");
  const [a,b] = maps.sitePads(plot,s.town.plots);
  assert.deepEqual(a.center,first.center);
  assert.equal(a.radius,first.radius);
  assert.equal(b.radius,first.radius);
  assert.ok(Math.abs(a.center[0]-b.center[0])+2*Math.abs(a.center[1]-b.center[1]) > 2*a.radius);
  const loaded = G.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(loaded.town.plots,{birch:"farm","birch-2":"farm"});
  G.build(loaded,"west","tavern");
  G.nextWeek(loaded,true);
  assert.equal(loaded.town.food,5+9+9);
  G.deliverMaterial(loaded,"west");
  assert.equal(loaded.town.food,5+9+9-1);
});

test("旧セーブの外周の同一区画で2つの塔がそれぞれ街道上の敵を迎撃する", () => {
  const saved = G.initial(), plot = G.plotForSite("westBend");
  saved.town.plots = {westBend:"watch","westBend-2":"bow"};
  saved.town.outerTerritory = true;
  const s = G.restore(JSON.parse(JSON.stringify(saved)));
  assert.equal(G.plotCapacity(plot,s.town.plots),2);
  s.raids.warning = {road:"west",outer:true,count:1,tier:2,due:100};
  G.holdDeparture(s);
  G.advanceTime(s,100);
  const r = s.raids.active;
  r.enemies[0].step = G.raidRoute(r).findIndex(stop => stop[2]===plot.id)-2;
  const hp = r.enemies[0].hp;
  G.advanceTime(s,G.raidBeat);
  assert.deepEqual(r.hits.map(h=>h.source),plot.sites);
  assert.equal(r.enemies[0].hp,hp-9);
});

test("風見の丘とひなた原で旧セーブの2軒は独立して収穫できる", () => {
  for (const id of ["wind","sunny"]) {
    const plot = G.plotForSite(id), saved = G.initial();
    for (const site of plot.sites) saved.town.plots[site] = "farm";
    const s = G.restore(JSON.parse(JSON.stringify(saved)));
    assert.equal(G.plotCapacity(plot,s.town.plots),2);
    assert.deepEqual(s.town.plots,saved.town.plots);
    G.nextWeek(s,true);
    assert.equal(s.town.food,2*plot.size**2);
  }
});
