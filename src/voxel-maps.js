const GuildVoxelMaps = (() => {
  "use strict";
  const { prop, scene, buildings, objects, buildingProp, placeBuilding, objectProp, placeObject } = GuildVoxel;
  const worlds = new Map();
  const townView = GuildVoxel.views.town;
  const worldView = GuildVoxel.views.world;
  const hallSite = [553,387];
  const hillPlot = {id:"hill",name:"見晴らしの丘"};
  // The painted survey and the rotating terrain depict the summit at different coordinates.
  const hillSite = camera => camera ? [1010,150,44] : [1130,112,0];
  const hillPoint = camera => camera ? camera.project(...hillSite(camera)) : hillSite(null).slice(0,2);
  function hillEdge(camera) {
    const [x,y,z] = hillSite(camera);
    return [[-57,0],[-28,-21],[29,-21],[57,0],[28,21],[-29,21]].map(([dx,dy]) =>
      camera ? camera.project(x+dx,y+dy,z) : [x+dx,y+dy]);
  }
  function legacyCenter(plot,appearance,i) {
    const resolved = buildingAppearance(appearance);
    const kind = buildingKind(resolved);
    // Outer meadows are clipped rectangles. Move towards opposite corners
    // using the actual ground footprint, keeping even a full field on grass.
    const {center:[x,y],radius:r} = plot;
    const footprint = kind === "farm" ? r : Math.min(r,.98*footprintOf(resolved)/Math.SQRT2);
    const dx = Math.max(0,Math.min(.45*r,r-footprint-1));
    const dy = Math.max(0,Math.min(.21*r,.56*r-footprint/2-1));
    const sign = i ? 1 : -1;
    return [x+sign*dx,y+sign*dy];
  }
  function sitePads(plot,built) {
    if (plot.sites.length === 1 || !built[plot.sites[1]]) return [plot];
    const centers = plot.pairCenters || plot.sites.map((site,i)=>legacyCenter(plot,built[site],i));
    return centers.map(center => ({center,radius:plot.radius}));
  }
  function originalPairPads(plot) {
    const original = Guild.pairedPads(plot);
    if (!original) return;
    const [left,right,radius] = original;
    const distance = Math.hypot(right[0]-left[0],2*(right[1]-left[1]));
    return [left,right].map(center => ({center,radius,maxScale:distance/260}));
  }
  const toGround = ([x,y]) => GuildVoxel.unprojectGround(x,y,townView);
  const plotCenter = plot => toGround(plot.center);
  function farmTile(plot,col,row,{center:[x,y],radius} = plot) {
    const step = radius/plot.size;
    return [x+(col-row)*step, y+(col+row+1-plot.size)*step/2];
  }
  const clearings = new Map(Guild.plots.map(plot => [plot.id,{plot,edge:plot.edge}]));

  const territoryClearings = new Map([...clearings,...[...Guild.outerPlots,...Guild.defenseSpots].map(plot =>
    [plot.id,{plot,edge:plot.edge}])]);

  function insideClearing(px,py,edge) {
    let inside = false;
    for (let i=0, j=edge.length-1; i<edge.length; j=i++) {
      const [x,y] = edge[i], [a,b] = edge[j];
      if ((y>py) !== (b>py) && px < x+(py-y)*(a-x)/(b-y)) inside = !inside;
    }
    return inside;
  }

  // Feet follow the centerline of the painted paving, including the bridge deck.
  // Some walks end just inside a meadow until a facility occupies that parcel.
  const patrols = {
    mina: {seconds:22, road:[[651,632],[646,607],[646,573],[645,549],[646,516],
      [647,478],[647,440],[646,410],[646,384],[644,358],[649,334],[659,318],[677,305]]},
    gald: {seconds:24, road:[[667,310],[699,302],[734,294],[769,284],[805,276],
      [842,269],[881,265],[920,265],[955,267],[987,272],[1012,274],[1033,287],
      [1071,301],[1115,317],[1158,331],[1196,348],[1220,363],[1241,383]]},
    popo: {seconds:22, road:[[647,477],[622,491],[592,506],[563,517],[531,515],
      [513,511],[483,520],[449,532],[417,547],[391,566],[382,575]],
      visit:{plot:"clover",point:[366,548]}},
    shion: {seconds:21, road:[[178,423],[207,418],[246,405],[270,397],[258,381],
      [254,359],[254,336],[259,318],[273,301],[284,281],[295,262],[314,245],
      [338,231],[365,220],[390,208],[404,198]]},
    toto: {seconds:19, road:[[476,465],[435,466],[401,463],[375,455],[352,443],
      [333,429],[309,414],[278,398],[309,389],[353,379],[391,369],[418,364],
      [440,365],[445,386],[457,406],[478,421],[508,433],[529,434]]},
    custom: {seconds:22, road:[[666,642],[701,644],[748,645],[797,643],[847,636],
      [894,623],[929,609],[952,595],[961,580],[950,560],[928,546],[891,532],
      [850,521],[808,515],[782,512]]}
  };
  function townRoutes(built) {
    const routes = {};
    for (const [id,{road,visit,seconds}] of Object.entries(patrols)) {
      const path = visit && !built[visit.plot] ? [...road,visit.point] : road;
      const points = path.map(toGround);
      const distances = [0];
      for (let i=1;i<points.length;i++) {
        const [u,v] = points[i], [a,b] = points[i-1];
        distances.push(distances[i-1] + Math.hypot(u-a,v-b));
      }
      routes[id] = {points,distances,seconds};
    }
    return routes;
  }

  const places = {
    entry: [-26,2], gate: [-21,2], meadow: [-13,4], fork: [-3,3],
    grove: [7,-2], pass: [6,7.5], vein: [14,7], home: [22,2]
  };
  const routes = {};
  for (const [branch, rooms] of Object.entries({
    grove: ["entry","gate","meadow","fork","grove","home"],
    pass: ["entry","gate","meadow","fork","pass","vein","home"]
  })) routes[branch] = rooms.map(room => places[room]);

  // Sample the same polylines for the tiled paths and the party's feet.
  function trailDepth(across, branch) {
    const path = routes[branch] || routes.grove;
    for (let i = 1; i < path.length; i++) {
      const [bx,by] = path[i], [ax,ay] = path[i-1];
      if (across <= bx) return ay + (by-ay)*Math.max(0,(across-ax)/(bx-ax));
    }
    return path[path.length-1][1];
  }

  // Non-catalog dungeon scenery footprints in slice pixels. Town & world objects live in GuildVoxel.objects.
  const footprints = {
    cypress:22, tree:39, blossom:39, lamp:12, well:34,
    fence:35, flowers:24, bench:35, pillar:24, arch:54, ruin:38, rubble:28,
    spring:41, crystal:28, chest:28, fern:24, torch:12
  };
  const footprintOf = id => objects[id]?.footprint ?? footprints[id] ?? 60;
  function scenery(id,u,v,scale,view) {
    if (Object.hasOwn(buildings,id)) return buildingProp(id,u,v,{scale,view});
    if (Object.hasOwn(objects,id)) return objectProp(id,u,v,{scale,view});
    return prop(id,u,v,scale,footprints[id]*scale*.61,view);
  }

  function dungeon() {
    const props=[], put=(id,u,v,scale=1)=>props.push(scenery(id,u,v,scale));
    for (const u of [-24,-22,-14,-12,-3,9,11,16]) put("ruin",u,-6.8,.88);
    for (const u of [-23,-13,-1,13]) put("pillar",u,-5,1.1);
    for (const u of [-19,-4,11,20]) put("ruin",u,11.6,.72);
    put("arch",22,2.5,1.48);
    for (const [u,v] of [[-24,7],[-10,9],[2,-4],[8,11],[17,-4],[24,8]]) put("rubble",u,v,.9);
    for (const [u,v] of [[-17,-1],[-13,1],[-11,-2],[-9,8],[3,9],[7,-5],[17,3],[22,9]]) put("fern",u,v,.93);
    for (const [u,v] of [[-22,-2],[-15,8],[-6,-3],[6,-4.5],[14,3],[17,9]]) put("crystal",u,v,1);
    put("spring",-12,-1.7,1.4); put("chest",15,-.6,1.1);
    for (const [u,v] of [[-20,-1],[-2,8],[10,-5],[21,-2]]) put("torch",u,v,.66);
    return scene("dungeon",props);
  }

  function highlight(ctx,plot,camera) {
    const hill = plot.id === hillPlot.id;
    const clearing = hill ? {edge:hillEdge(camera)} : (camera ? territoryClearings : clearings).get(plot.id);
    if (!clearing) return;
    const {edge} = clearing;
    ctx.save();
    if (camera && !hill) ctx.transform(...camera.matrix);
    ctx.beginPath();
    ctx.moveTo(...edge[0]);
    for (let i=1; i<edge.length; i++) ctx.lineTo(...edge[i]);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,244,190,.16)";
    ctx.fill();
    ctx.strokeStyle = "#f9edc3";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#786848";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  const buildingAppearance = kind => Guild.commercialBuildings[kind]?.appearance || kind;
  const buildingKind = appearance => buildings[appearance]?.maskId || (appearance.startsWith("shop_") ? "shop" : appearance);
  function buildingProps(plot,building,pad,perspectiveY) {
    const appearance = buildingAppearance(building);
    const kind = buildingKind(appearance), {radius,center} = pad;
    if (kind === "farm") {
      const scale = 2*radius/(plot.size*Math.SQRT2*footprintOf("farm"));
      const tiles = [];
      for (let col=0;col<plot.size;col++) for (let row=0;row<plot.size;row++) {
        const point = toGround(farmTile(plot,col,row,pad));
        tiles.push(buildingProp("farm",...point,{scale,plot,view:townView}));
      }
      return tiles;
    }
    const scale = Math.min(plot.road ? .98 : .48+perspectiveY/740,
      Math.SQRT2*radius/footprintOf(appearance), pad.maxScale ?? Infinity);
    if (Object.hasOwn(buildings,appearance)) {
      return [placeBuilding(appearance,...center,{scale,plot,view:townView})];
    }
    return [{...scenery(kind,...toGround(center),scale,townView),appearance,plot}];
  }

  // Outer biome regions encircling Komorebi Village, loosely aligned with the 8 dungeons.
  const outsideRegions = Object.freeze({
    mossWoods:    Object.freeze({ id: "mossWoods",    name: "苔むす西の森",   direction: "west",      dungeon: "moss" }),
    lilyHollow:   Object.freeze({ id: "lilyHollow",   name: "鈴蘭の隠れ沢",   direction: "southwest", dungeon: "hollow" }),
    amberMines:   Object.freeze({ id: "amberMines",   name: "琥珀の東岩山",   direction: "east",      dungeon: "mine" }),
    calderaCrags: Object.freeze({ id: "calderaCrags", name: "紅蓮の東峻嶺",   direction: "southeast", dungeon: "caldera" }),
    silverCanal:  Object.freeze({ id: "silverCanal",  name: "銀泉の下流谷",   direction: "southeast", dungeon: "canal" }),
    starRuins:    Object.freeze({ id: "starRuins",    name: "星灯りの南丘陵", direction: "south",     dungeon: "archive" }),
    frostPeaks:   Object.freeze({ id: "frostPeaks",   name: "霜天の北連峰",   direction: "north",     dungeon: "spire" }),
    eclipseRidge: Object.freeze({ id: "eclipseRidge", name: "無明の北西奥地", direction: "northwest", dungeon: "eclipse" })
  });

  function outsideEntries() {
    return GuildOutsideWorld.map(([type, variant, size, x, y, z, scale, region, dungeon, hero]) => ({
      type, variant: variant || undefined, size: size || undefined,
      x, y, z, scale, region, dungeon, hero: !!hero
    }));
  }

  function outsideProps(camera) {
    const { offsetX, offsetY } = worldView;
    const cam = camera ? (camera.expanded ? camera : GuildVoxel.worldCamera(camera.step)) : null;
    const items = [];
    for (const entry of outsideEntries()) {
      const opts = { scale: entry.scale, z: entry.z, view: townView };
      if (entry.variant) opts.variant = entry.variant;
      if (entry.size) opts.size = entry.size;
      const item = placeObject(entry.type, entry.x, entry.y, opts);
      item.outside = true;
      item.region = entry.region;
      item.dungeon = entry.dungeon;
      item.hero = entry.hero;
      if (cam) {
        item.depth = cam.depth(item.x, item.y);
        [item.x, item.y] = cam.project(item.x, item.y, item.z);
        item.scale *= cam.scale;
        item.radius *= cam.scale;
        items.push(item);
      } else {
        // Place at the same step-0 radial world position outside the hand-painted town frame.
        const wx = offsetX + townView.width / 2 + 0.60 * (entry.x - 690);
        const wy = offsetY + 391 + 0.60 * (entry.y - 390);
        const insideTownPaint =
          wx > offsetX + 20 && wx < offsetX + townView.width - 20 &&
          wy > offsetY + 20 && wy < offsetY + townView.height - 20;
        if (insideTownPaint) continue;
        item.x = wx;
        item.y = wy;
        item.depth = (wy - worldView.groundY) / 8;
        item.scale *= 0.68;
        item.radius *= 0.68;
        items.push(item);
      }
    }
    return items;
  }

  function fortPoint(id, camera) {
    const site = Guild.fortSites?.[id];
    if (!site) return territoryPoint(id, camera);
    const [x, y] = site.center;
    if (camera) {
      const cam = camera.expanded ? camera : GuildVoxel.worldCamera(camera.step);
      return cam.project(x, y, 0);
    }
    const { offsetX, offsetY } = worldView;
    return [
      offsetX + townView.width / 2 + 0.60 * (x - 690),
      offsetY + 391 + 0.60 * (y - 390)
    ];
  }

  function fortProps(forts, camera) {
    if (!forts) return [];
    const entries = Array.isArray(forts) ? forts : Object.values(forts);
    if (!entries.length) return [];
    const { offsetX, offsetY } = worldView;
    const cam = camera ? (camera.expanded ? camera : GuildVoxel.worldCamera(camera.step)) : null;
    const items = [];
    for (const fort of entries) {
      const id = fort.territoryId || fort.id;
      const site = Guild.fortSites?.[id];
      if (!site) continue;
      const [bx, by] = site.center;
      const towerId = fort.sprite || (fort.level >= 3 ? "magic" : fort.level === 2 ? "bow" : "watch");
      // Build a two-piece outpost silhouette (bastion wall + watch/ballista/magic tower) using existing assets.
      const parts = [
        { kind: "wall", x: bx + 44, y: by + 16, scale: 1.05 },
        { kind: towerId, x: bx - 16, y: by - 8, scale: fort.level >= 3 ? 1.24 : 1.16 }
      ];
      for (const part of parts) {
        const item = placeBuilding(part.kind, part.x, part.y, { scale: part.scale, view: townView });
        item.outside = true;
        item.fort = id;
        item.fortLevel = fort.level || 1;
        if (cam) {
          item.depth = cam.depth(item.x, item.y);
          [item.x, item.y] = cam.project(item.x, item.y, item.z || 0);
          item.scale *= cam.scale;
          item.radius *= cam.scale;
        } else {
          item.x = offsetX + townView.width / 2 + 0.60 * (part.x - 690);
          item.y = offsetY + 391 + 0.60 * (part.y - 390);
          item.depth = (item.y - worldView.groundY) / 8;
          item.scale *= 0.72;
          item.radius *= 0.72;
        }
        items.push(item);
      }
    }
    return items;
  }

  const townCache = new Map();
  function town(built,camera,landmark,expanded = false,forts = null) {
    const cam = expanded && camera ? (camera.expanded ? camera : GuildVoxel.worldCamera(camera.step)) : camera;
    const { offsetX, offsetY } = expanded ? worldView : { offsetX: 0, offsetY: 0 };
    // The hall has its own site on the northwest rim of the plaza.
    const hall = placeBuilding("guild",...hallSite,{scale:1.36,view:townView});
    const props = [hall];
    if (landmark) {
      const [x,y,z] = hillSite(cam);
      props.push(placeBuilding(landmark,x,y,{scale:1.3,radius:44,z,plot:hillPlot,view:townView}));
    }
    // Street furniture sits on the paving, clear of the crossing and its approaches.
    for (const [id,x,y,scale] of [
      ["lamp",530,464,.69], ["bench",552,473,.73],
      ["well",725,488,.78], ["bench",713,445,.65], ["lamp",738,454,.66]
    ]) props.push(scenery(id,...toGround([x,y]),scale,townView));
    const visible = cam ? territoryClearings : clearings;
    const pickProps = [...props];
    for (const {plot} of visible.values()) {
      if (!built[plot.id]) continue;
      const pads = sitePads(plot,built);
      const oldPads = pads.length === 2 ? originalPairPads(plot) : null;
      for (const [i,pad] of pads.entries()) {
        const appearance = built[plot.sites[i]];
        const drawn = buildingProps(plot,appearance,pad,plot.center[1]);
        props.push(...drawn);
        pickProps.push(...(oldPads ? buildingProps(plot,appearance,oldPads[i],oldPads[i].center[1]) : drawn));
      }
    }
    if (cam) {
      const [hillX,hillY] = hillSite(cam);
      for (const [id,x,y,z,scale] of GuildTownGroves) {
        if (landmark && Math.hypot(x-hillX,(y-hillY)*2)<80) continue;
        const tree = {...scenery(id,...toGround([x,y]),scale,townView),z};
        props.push(tree);
        pickProps.push(tree);
      }
      for (const item of new Set([...props,...pickProps])) {
        item.depth = cam.depth(item.x,item.y);
        [item.x,item.y] = cam.project(item.x,item.y,item.z);
        item.scale *= cam.scale;
        item.radius *= cam.scale;
      }
    } else if (expanded) {
      for (const item of new Set([...props,...pickProps])) {
        item.x += offsetX;
        item.y += offsetY;
      }
    }
    // Outside world objects are scenic ("眺める世界"): drawn in depth order, never pickable/buildable.
    if (expanded) {
      props.push(...outsideProps(cam));
      if (forts) props.push(...fortProps(forts, cam));
    }
    const draw = scene(expanded ? "world" : "town",props,cam,pickProps);
    draw.expanded = expanded;
    draw.routes = townRoutes(built);
    const hillBoundary = expanded && !cam
      ? hillEdge(null).map(([x,y]) => [x + offsetX, y + offsetY])
      : hillEdge(cam);
    draw.targetAtPixel = (px,py) => {
      const hit = draw.pickProp(px,py);
      if (hit === hall) return hall;
      if (hit?.plot) return hit.plot;
      if (insideClearing(px,py,hillBoundary)) return hillPlot;
      if (cam) [px,py] = cam.inverse(px,py);
      else if (expanded) { px -= offsetX; py -= offsetY; }
      for (const {plot,edge} of visible.values())
        if (insideClearing(px,py,edge)) return plot;
    };
    draw.plotAtPixel = (px,py) => {
      const target = draw.targetAtPixel(px,py);
      return target === hall ? undefined : target;
    };
    return draw;
  }

  function get(kind, built = {}, camera, landmark, options) {
    if (kind === "town" || kind === "world") {
      const expanded = kind === "world" || !!options?.expanded || !!camera?.expanded;
      const forts = options?.forts || null;
      const fortKey = forts ? Object.entries(forts).sort(([a],[b]) => a.localeCompare(b)).map(([id,f]) => `${id}:${f.level || 1}:${f.damaged ? 1 : 0}`).join(",") : "";
      const key = [expanded ? "world" : "town", camera?.step ?? "paint", landmark || "", fortKey, ...(camera ? Guild.allPlots : Guild.plots).flatMap(p=>p.sites.map(site=>built[site] || ""))].join("|");
      const draw = townCache.get(key) || town(built,camera,landmark,expanded,forts);
      townCache.delete(key);
      townCache.set(key,draw);
      if (townCache.size>4) townCache.delete(townCache.keys().next().value);
      return draw;
    }
    if (!worlds.has(kind)) worlds.set(kind,dungeon());
    return worlds.get(kind);
  }
  function townAppearances({plots, workshops}) {
    const built = {...plots};
    for (const [site,kind] of Object.entries(plots)) {
      const type = workshops?.[site]?.type;
      if (kind === "shop" && ["armor","alchemy","magic"].includes(type)) built[site] = "shop_" + type;
    }
    return built;
  }
  function territoryPoint(id, camera) {
    const def = Guild.territoryDefs?.[id];
    if (!def) return [worldView.width / 2, worldView.height / 2];
    const [x, y] = def.center;
    if (camera) {
      const cam = camera.expanded ? camera : GuildVoxel.worldCamera(camera.step);
      return cam.project(x, y, 0);
    }
    const { offsetX, offsetY } = worldView;
    return [
      offsetX + townView.width / 2 + 0.60 * (x - 690),
      offsetY + 391 + 0.60 * (y - 390)
    ];
  }

  function townCenterPoint(camera) {
    if (camera) {
      const cam = camera.expanded ? camera : GuildVoxel.worldCamera(camera.step);
      return cam.project(690, 390, 0);
    }
    const { offsetX, offsetY } = worldView;
    return [offsetX + townView.width / 2, offsetY + 391];
  }

  function approachPoint(territoryId, ratio, camera) {
    const [sx, sy] = territoryPoint(territoryId, camera);
    const [tx, ty] = townCenterPoint(camera);
    const t = 0.22 + 0.56 * Math.max(0, Math.min(1, ratio || 0));
    return [sx + (tx - sx) * t, sy + (ty - sy) * t];
  }

  function drawTerritoryOverlay(ctx, overlay, camera, time = 0) {
    if (!overlay?.length) return;
    const points = new Map();
    for (const item of overlay) points.set(item.id, territoryPoint(item.id, camera));
    const [tx, ty] = townCenterPoint(camera);
    ctx.save();
    // Draw subtle tension border links between neighboring territories where rivalry/danger is rising.
    const drawnPairs = new Set();
    for (const item of overlay) {
      if (item.status !== "danger" && item.status !== "tense") continue;
      const [ax, ay] = points.get(item.id);
      for (const neighborId of Guild.territoryDefs[item.id]?.neighbors || []) {
        const key = [item.id, neighborId].sort().join("|");
        if (drawnPairs.has(key) || !points.has(neighborId)) continue;
        const other = overlay.find(o => o.id === neighborId);
        if (!other || (other.status !== "danger" && other.status !== "tense" && item.status !== "danger")) continue;
        drawnPairs.add(key);
        const [bx, by] = points.get(neighborId);
        ctx.save();
        ctx.strokeStyle = item.status === "danger" || other.status === "danger"
          ? "rgba(196, 69, 54, 0.34)" : "rgba(201, 139, 46, 0.28)";
        ctx.lineWidth = item.status === "danger" ? 3 : 2;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
      }
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
    const palette = {
      coexist: { fill: "rgba(77, 138, 91, 0.14)", stroke: "rgba(56, 114, 71, 0.56)", dash: [8, 6] },
      tense:   { fill: "rgba(209, 145, 46, 0.19)", stroke: "rgba(181, 116, 26, 0.74)", dash: [7, 5] },
      danger:  { fill: "rgba(196, 69, 54, 0.23)", stroke: "rgba(196, 69, 54, 0.86)", dash: [] },
      unknown: { fill: "rgba(128, 120, 104, 0.11)", stroke: "rgba(115, 106, 90, 0.44)", dash: [4, 6] }
    };
    for (const item of overlay) {
      const [cx, cy] = points.get(item.id);
      const rx = camera ? 148 : 134, ry = rx * 0.50;
      const style = palette[item.status || "unknown"] || palette.unknown;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = style.fill;
      ctx.fill();
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = item.status === "danger" ? 3.2 : 2.2;
      ctx.setLineDash(style.dash);
      ctx.stroke();
      ctx.setLineDash([]);
      // Subtle faction crest inner ring when territory intel is known.
      if (item.factionColor && item.status) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2);
        ctx.strokeStyle = item.factionColor + "88";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Pulsing danger halo so warning signs are unmistakable at a glance.
      if (item.status === "danger") {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 10 + pulse * 14, ry + 5 + pulse * 7, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(196, 69, 54, ${(0.55 - pulse * 0.3).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      // Emergent dungeon & dungeon growth aura on the territory map.
      const growthStage = item.growthStage || 0;
      if (item.emergentCount > 0 || growthStage > 0) {
        const ringColor = growthStage >= 3
          ? `rgba(154, 34, 72, ${(0.78 - pulse * 0.2).toFixed(2)})`
          : growthStage >= 2
            ? "rgba(210, 105, 46, 0.78)"
            : "rgba(116, 82, 168, 0.72)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = growthStage >= 3 ? 3.4 : 2.2;
        ctx.setLineDash(growthStage >= 3 ? [] : [5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (growthStage >= 3) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx + 18 + pulse * 18, ry + 9 + pulse * 9, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(142, 30, 82, ${(0.62 - pulse * 0.32).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
      // Golden beacon ring when an early subjugation quest is posted for this territory.
      if (item.activeSub) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(214, 158, 46, 0.9)";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 4]);
        ctx.stroke();
      }
      // Approaching threat or Hyakki Yagyo march line & moving omen beacon toward town.
      if (item.approach) {
        const hyakki = item.approach.kind === "hyakki";
        const [mx, my] = approachPoint(item.id, item.approach.ratio, camera);
        const angle = Math.atan2(ty - cy, tx - cx);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(mx, my);
        ctx.strokeStyle = hyakki ? "rgba(156, 26, 74, 0.88)" : "rgba(206, 74, 42, 0.82)";
        ctx.lineWidth = hyakki ? 5 : 3.5;
        ctx.setLineDash(hyakki ? [12, 6] : [9, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Advancing pulse rings at the current threat position.
        const br = hyakki ? 26 : 18;
        ctx.beginPath();
        ctx.ellipse(mx, my, br + pulse * 10, (br + pulse * 10) * 0.62, 0, 0, Math.PI * 2);
        ctx.strokeStyle = hyakki
          ? `rgba(166, 28, 86, ${(0.72 - pulse * 0.35).toFixed(2)})`
          : `rgba(214, 78, 42, ${(0.68 - pulse * 0.32).toFixed(2)})`;
        ctx.lineWidth = hyakki ? 3.2 : 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(mx, my, br * 0.62, br * 0.42, 0, 0, Math.PI * 2);
        ctx.fillStyle = hyakki ? "rgba(138, 20, 68, 0.78)" : "rgba(196, 69, 54, 0.78)";
        ctx.fill();
        // Directional arrowhead pointing toward town.
        const tipX = mx + Math.cos(angle) * (br * 0.95);
        const tipY = my + Math.sin(angle) * (br * 0.68);
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - Math.cos(angle - 0.55) * 14, tipY - Math.sin(angle - 0.55) * 10);
        ctx.lineTo(tipX - Math.cos(angle + 0.55) * 14, tipY - Math.sin(angle + 0.55) * 10);
        ctx.closePath();
        ctx.fillStyle = hyakki ? "#96164a" : "#c44536";
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFortOverlay(ctx, forts, camera, time = 0) {
    if (!forts?.length) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
    ctx.save();
    for (const f of forts) {
      const id = f.territoryId || f.id;
      const [fx, fy] = fortPoint(id, camera);
      const [tx, ty] = territoryPoint(id, camera);
      const operational = !!f.operational;
      const damaged = !!f.damaged;
      const unmanned = !f.garrisonCount;
      const supplyShort = f.supplied === false;
      ctx.save();
      // Stabilization link from operational fort toward its territory center.
      if (operational) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        ctx.strokeStyle = "rgba(44, 134, 112, 0.45)";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Soft stabilization aura pulse around the bastion.
        ctx.beginPath();
        ctx.ellipse(fx, fy + 4, 62 + pulse * 10, 31 + pulse * 5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(44, 134, 112, ${(0.42 - pulse * 0.2).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Bastion ground pad ring.
      ctx.beginPath();
      ctx.ellipse(fx, fy + 4, 46, 23, 0, 0, Math.PI * 2);
      ctx.fillStyle = damaged
        ? "rgba(196, 69, 54, 0.24)"
        : operational
          ? (supplyShort ? "rgba(209, 145, 46, 0.22)" : "rgba(44, 134, 112, 0.22)")
          : "rgba(122, 116, 104, 0.16)";
      ctx.fill();
      ctx.strokeStyle = damaged
        ? "#c44536"
        : operational
          ? (supplyShort ? "#c98b2e" : "#2c8670")
          : "#7a7468";
      ctx.lineWidth = operational ? 2.8 : 2.1;
      if (damaged || unmanned) ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Garrison slot pips below the fort.
      const slots = f.maxGarrison || 2;
      const filled = f.garrisonCount || 0;
      const gap = 12;
      const startX = fx - ((slots - 1) * gap) / 2;
      for (let i = 0; i < slots; i++) {
        ctx.beginPath();
        ctx.ellipse(startX + i * gap, fy + 32, 4.2, 4.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = i < filled ? (damaged ? "#c44536" : "#2c8670") : "rgba(255, 250, 238, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "#3c3426";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  return { get, sitePads, townAppearances, placeBuilding, placeObject, objectProp, objects, outsideRegions, outsideEntries, outsideProps, territoryPoint, approachPoint, drawTerritoryOverlay, fortPoint, fortProps, drawFortOverlay, worldView, hillPlot, hillPoint, hallSite, plotCenter, farmTile, clearings, territoryClearings, highlight, places, trailDepth };
})();

// Generated by tools/world-terrain.py
const GuildOutsideWorld = [["cave","entrance","large",-1115,322,0,1.42,"mossWoods","moss",1],["signpost","","",-575,424,0,1.08,"mossWoods","moss",1],["camp","","",-705,342,0,1.18,"mossWoods","moss",1],["forest","dense","large",-1290,250,8,1.75,"mossWoods","moss",1],["forest","dense","large",-1045,185,40,1.65,"mossWoods","moss",1],["forest","broadleaf","medium",-1220,460,32,1.62,"mossWoods","moss",1],["forest","broadleaf","medium",-880,235,12,1.55,"mossWoods","moss",1],["forest","dense","large",-845,495,24,1.52,"mossWoods","moss",1],["forest","grove","small",-650,245,0,1.42,"mossWoods","moss",1],["tree","oak_large","large",-965,425,4,1.35,"mossWoods","moss",1],["rock","boulder","medium",-1010,370,0,1.15,"mossWoods","moss",1],["rock","small","small",-1180,372,8,1.05,"mossWoods","moss",1],["pond","","",-695,745,0,1.45,"lilyHollow","hollow",1],["bridge","wood","",-580,694,0,1.18,"lilyHollow","hollow",1],["river","bend","",-845,805,0,1.15,"lilyHollow","hollow",1],["tree","birch","",-795,682,0,1.22,"lilyHollow","hollow",1],["tree","birch","",-560,812,0,1.18,"lilyHollow","hollow",1],["tree","oak_small","small",-660,835,0,1.12,"lilyHollow","hollow",1],["forest","grove","small",-990,715,0,1.52,"lilyHollow","hollow",1],["forest","broadleaf","medium",-515,1015,0,1.55,"lilyHollow","hollow",1],["forest","grove","small",-815,945,0,1.48,"lilyHollow","hollow",1],["rock","small","small",-745,795,-12,1.06,"lilyHollow","hollow",1],["cave","mine","medium",2435,324,4,1.4,"amberMines","mine",1],["signpost","","",1960,445,0,1.08,"amberMines","mine",1],["camp","","",2120,338,0,1.18,"amberMines","mine",1],["mountain","peak","medium",2540,215,32,1.95,"amberMines","mine",1],["mountain","hill","small",2200,185,28,1.65,"amberMines","mine",1],["rock","crag","large",2325,235,24,1.35,"amberMines","mine",1],["rock","boulder","medium",2295,405,0,1.18,"amberMines","mine",1],["tree","autumn","",2045,310,0,1.24,"amberMines","mine",1],["tree","autumn","",2185,458,0,1.2,"amberMines","mine",1],["forest","grove","small",2050,145,32,1.48,"amberMines","mine",1],["cave","entrance","medium",2290,720,24,1.36,"calderaCrags","caldera",1],["mountain","range","large",2445,585,16,2.05,"calderaCrags","caldera",1],["mountain","peak","medium",2160,830,24,1.88,"calderaCrags","caldera",1],["rock","crag","large",2390,795,12,1.38,"calderaCrags","caldera",1],["rock","boulder","medium",2145,672,20,1.18,"calderaCrags","caldera",1],["tree","autumn","",2065,588,0,1.2,"calderaCrags","caldera",1],["forest","pine","large",1965,895,24,1.58,"calderaCrags","caldera",1],["bridge","stone","",1595,1140,0,1.22,"silverCanal","canal",1],["cave","ruin","large",1745,1115,0,1.36,"silverCanal","canal",1],["ruin_arch","","",1470,1185,0,1.26,"silverCanal","canal",1],["river","straight","",1690,1265,0,1.18,"silverCanal","canal",1],["forest","grove","small",1315,1225,20,1.55,"silverCanal","canal",1],["tree","birch","",1455,1085,0,1.18,"silverCanal","canal",1],["rock","boulder","medium",1815,1025,0,1.18,"silverCanal","canal",1],["cave","ruin","large",700,1285,0,1.4,"starRuins","archive",1],["ruin_arch","","",565,1240,16,1.3,"starRuins","archive",1],["signpost","","",625,1115,0,1.08,"starRuins","archive",1],["mountain","hill","small",945,1275,4,1.68,"starRuins","archive",1],["mountain","hill","small",285,1215,32,1.65,"starRuins","archive",1],["forest","grove","small",430,1175,4,1.52,"starRuins","archive",1],["forest","broadleaf","medium",1095,1215,28,1.6,"starRuins","archive",1],["tree","birch","",795,1210,16,1.22,"starRuins","archive",1],["tree","autumn","",485,1295,8,1.22,"starRuins","archive",1],["rock","boulder","medium",815,1320,24,1.16,"starRuins","archive",1],["mountain","alpine","large",1195,-505,32,2.15,"frostPeaks","spire",1],["mountain","alpine","large",820,-555,52,2.08,"frostPeaks","spire",1],["mountain","range","large",1530,-400,36,2.1,"frostPeaks","spire",1],["mountain","peak","medium",1905,-275,0,1.92,"frostPeaks","spire",1],["mountain","range","large",425,-545,44,2.02,"frostPeaks","spire",1],["bridge","stone","",872,-430,0,1.2,"frostPeaks","spire",1],["forest","pine","large",1075,-375,12,1.65,"frostPeaks","spire",1],["forest","pine","large",1380,-330,16,1.62,"frostPeaks","spire",1],["forest","pine","large",615,-425,0,1.58,"frostPeaks","spire",1],["tree","pine_tall","large",995,-455,0,1.36,"frostPeaks","spire",1],["tree","pine","",1665,-270,32,1.26,"frostPeaks","spire",1],["rock","crag","large",1265,-435,48,1.32,"frostPeaks","spire",1],["cave","ruin","large",-580,-390,48,1.4,"eclipseRidge","eclipse",1],["ruin_arch","","",-435,-365,24,1.26,"eclipseRidge","eclipse",1],["mountain","alpine","large",-345,-490,20,2.05,"eclipseRidge","eclipse",1],["mountain","range","large",-745,-310,32,1.98,"eclipseRidge","eclipse",1],["mountain","peak","medium",35,-495,0,1.92,"eclipseRidge","eclipse",1],["forest","dense","large",-975,-150,40,1.72,"eclipseRidge","eclipse",1],["forest","pine","large",-145,-405,4,1.62,"eclipseRidge","eclipse",1],["forest","pine","large",235,-435,12,1.58,"eclipseRidge","eclipse",1],["rock","crag","large",-655,-450,28,1.32,"eclipseRidge","eclipse",1],["tree","pine_tall","large",-835,-200,20,1.35,"eclipseRidge","eclipse",1],["tree","pine","medium",2162,-126,0,1.21,"frostPeaks","spire",0],["rock","boulder","medium",1946,744,4,1.11,"calderaCrags","caldera",0],["mountain","peak","medium",2066,994,0,1.66,"calderaCrags","caldera",0],["forest","grove","small",1116,1028,0,1.57,"silverCanal","canal",0],["forest","pine","large",-584,-132,0,1.44,"eclipseRidge","eclipse",0],["tree","pine_tall","large",-436,-26,0,1.18,"eclipseRidge","eclipse",0],["tree","birch","medium",-760,862,4,1.03,"lilyHollow","hollow",0],["rock","boulder","medium",344,-224,0,1.09,"frostPeaks","spire",0],["rock","boulder","medium",1718,756,0,1.17,"calderaCrags","caldera",0],["mountain","hill","small",2070,-304,0,1.68,"frostPeaks","spire",0],["forest","broadleaf","medium",606,978,0,1.54,"starRuins","archive",0],["rock","crag","large",2374,650,32,1.14,"amberMines","mine",0],["rock","boulder","medium",2132,266,0,1.13,"amberMines","mine",0],["tree","pine","medium",1782,-386,16,1.14,"frostPeaks","spire",0],["forest","grove","small",1974,256,0,1.6,"amberMines","mine",0],["forest","grove","small",2408,82,4,1.46,"amberMines","mine",0],["tree","autumn","medium",1908,1044,0,1.22,"calderaCrags","caldera",0],["rock","small","small",-476,794,0,1.11,"lilyHollow","hollow",0],["forest","dense","large",-902,-64,16,1.42,"eclipseRidge","eclipse",0],["forest","broadleaf","medium",-832,588,12,1.56,"mossWoods","moss",0],["tree","autumn","medium",10,892,0,1.16,"starRuins","archive",0],["forest","dense","large",4,-120,0,1.47,"eclipseRidge","eclipse",0],["tree","pine","medium",102,-418,0,1.04,"frostPeaks","spire",0],["tree","oak","medium",-714,94,0,1.22,"mossWoods","moss",0],["rock","crag","large",1866,130,0,1.23,"amberMines","mine",0],["tree","birch","medium",-356,868,0,1.3,"lilyHollow","hollow",0],["tree","oak_small","small",-404,1168,0,1.31,"lilyHollow","hollow",0],["tree","pine_tall","large",348,-466,36,1.17,"frostPeaks","spire",0],["rock","boulder","medium",1836,688,0,1.02,"calderaCrags","caldera",0],["rock","boulder","medium",-120,-310,0,1.11,"eclipseRidge","eclipse",0],["tree","oak","medium",-970,8,0,1.21,"mossWoods","moss",0],["forest","grove","small",1366,1144,8,1.34,"silverCanal","canal",0],["tree","autumn","medium",-176,1228,0,1.03,"starRuins","archive",0],["rock","boulder","medium",1930,970,0,1.0,"calderaCrags","caldera",0],["rock","boulder","medium",1388,-156,0,0.98,"frostPeaks","spire",0],["tree","pine","medium",1796,172,0,1.22,"amberMines","mine",0],["tree","oak_small","small",-1146,734,0,1.03,"lilyHollow","hollow",0],["forest","pine","large",2190,946,0,1.47,"calderaCrags","caldera",0],["forest","grove","small",-374,728,0,1.55,"lilyHollow","hollow",0],["tree","pine","medium",2440,470,0,1.26,"amberMines","mine",0],["tree","autumn","medium",364,1348,0,1.11,"starRuins","archive",0],["tree","oak","medium",-462,906,0,1.3,"lilyHollow","hollow",0],["tree","pine_tall","large",1890,-50,20,1.31,"frostPeaks","spire",0],["tree","oak_small","small",1784,1210,0,1.27,"silverCanal","canal",0],["rock","crag","large",-224,-6,0,1.21,"eclipseRidge","eclipse",0],["tree","autumn","medium",1710,918,0,1.14,"calderaCrags","caldera",0],["rock","small","small",-790,182,20,1.06,"mossWoods","moss",0],["tree","pine_tall","large",1730,-316,32,1.06,"frostPeaks","spire",0],["forest","grove","small",924,1168,0,1.42,"silverCanal","canal",0],["tree","oak_small","small",-790,422,4,1.29,"mossWoods","moss",0],["tree","oak_large","large",-1088,78,12,1.12,"mossWoods","moss",0],["forest","broadleaf","medium",-1018,648,0,1.29,"mossWoods","moss",0],["tree","pine_tall","large",1812,-46,16,1.14,"frostPeaks","spire",0],["rock","boulder","medium",-316,1210,0,1.19,"starRuins","archive",0],["tree","pine_tall","large",-184,-106,0,1.07,"eclipseRidge","eclipse",0],["forest","broadleaf","medium",-332,796,0,1.45,"lilyHollow","hollow",0],["forest","broadleaf","medium",328,1040,0,1.46,"starRuins","archive",0],["tree","pine","medium",2284,308,20,1.11,"amberMines","mine",0],["tree","birch","medium",1230,1286,12,1.13,"silverCanal","canal",0],["tree","pine_tall","large",1242,-374,20,1.16,"frostPeaks","spire",0],["mountain","peak","medium",680,-526,32,1.69,"frostPeaks","spire",0],["tree","birch","medium",924,1090,0,1.14,"silverCanal","canal",0],["tree","oak_small","small",1106,1126,20,1.08,"silverCanal","canal",0],["tree","autumn","medium",1948,104,12,1.18,"amberMines","mine",0],["rock","boulder","medium",1628,956,0,0.98,"calderaCrags","caldera",0],["forest","pine","large",1046,-296,0,1.55,"frostPeaks","spire",0],["forest","pine","large",1960,18,0,1.37,"frostPeaks","spire",0],["forest","broadleaf","medium",-818,1008,0,1.58,"lilyHollow","hollow",0],["tree","oak_large","large",-550,280,0,1.14,"mossWoods","moss",0],["tree","pine_tall","large",-122,-214,0,1.32,"eclipseRidge","eclipse",0],["tree","pine_tall","large",1106,-544,28,1.14,"frostPeaks","spire",0],["tree","pine","medium",216,-222,0,1.15,"frostPeaks","spire",0],["tree","pine_tall","large",-82,-464,28,1.11,"frostPeaks","spire",0],["tree","pine_tall","large",1742,-16,0,1.24,"frostPeaks","spire",0],["tree","autumn","medium",1822,780,0,1.17,"calderaCrags","caldera",0],["tree","pine_tall","large",-732,-172,0,1.06,"eclipseRidge","eclipse",0],["tree","pine_tall","large",1266,-264,0,1.07,"frostPeaks","spire",0],["tree","autumn","medium",1790,922,0,1.28,"calderaCrags","caldera",0],["tree","pine_tall","large",-656,-2,0,1.05,"eclipseRidge","eclipse",0],["tree","pine_tall","large",1500,-270,28,1.24,"frostPeaks","spire",0],["rock","crag","large",2020,1128,0,1.14,"calderaCrags","caldera",0],["tree","oak","medium",-454,470,0,1.18,"mossWoods","moss",0],["mountain","hill","small",2186,-24,0,1.59,"frostPeaks","spire",0],["rock","boulder","medium",1562,768,0,1.14,"calderaCrags","caldera",0],["tree","oak","medium",1314,942,0,1.05,"silverCanal","canal",0],["rock","boulder","medium",1742,-234,12,1.12,"frostPeaks","spire",0],["tree","pine","medium",1588,-210,4,1.06,"frostPeaks","spire",0],["rock","boulder","medium",-304,42,0,1.14,"eclipseRidge","eclipse",0],["rock","crag","large",1878,554,0,1.17,"amberMines","mine",0],["forest","broadleaf","medium",-1042,544,4,1.31,"mossWoods","moss",0],["tree","oak_small","small",-438,554,0,1.28,"mossWoods","moss",0],["rock","small","small",-216,1034,28,1.16,"lilyHollow","hollow",0],["tree","pine_tall","large",2118,-98,0,1.19,"frostPeaks","spire",0],["mountain","hill","small",2346,526,0,1.86,"amberMines","mine",0],["rock","crag","large",1994,362,0,0.99,"amberMines","mine",0],["forest","broadleaf","medium",-1008,798,20,1.37,"lilyHollow","hollow",0],["tree","oak_small","small",-448,512,0,1.04,"mossWoods","moss",0],["rock","boulder","medium",1812,548,0,1.02,"amberMines","mine",0],["rock","boulder","medium",2132,100,48,1.12,"amberMines","mine",0],["rock","boulder","medium",572,-314,0,1.16,"frostPeaks","spire",0],["tree","birch","medium",812,1068,0,1.16,"silverCanal","canal",0],["forest","grove","small",-30,1004,0,1.37,"starRuins","archive",0],["tree","pine","medium",1158,-448,32,1.16,"frostPeaks","spire",0],["tree","birch","medium",164,932,0,1.2,"starRuins","archive",0],["tree","birch","medium",96,1178,24,1.19,"starRuins","archive",0],["forest","grove","small",2586,478,0,1.31,"amberMines","mine",0],["tree","birch","medium",412,1096,0,1.18,"starRuins","archive",0],["mountain","hill","small",2306,-96,0,1.86,"frostPeaks","spire",0],["rock","boulder","medium",2604,554,0,0.97,"amberMines","mine",0],["forest","pine","large",1530,-68,0,1.54,"frostPeaks","spire",0],["tree","pine","medium",2266,20,12,1.27,"frostPeaks","spire",0],["rock","crag","large",2458,160,4,1.2,"amberMines","mine",0],["tree","pine","medium",384,-180,0,1.12,"frostPeaks","spire",0],["forest","dense","large",-1158,212,32,1.61,"mossWoods","moss",0],["rock","crag","large",1778,960,0,1.01,"calderaCrags","caldera",0],["forest","grove","small",-204,866,0,1.55,"lilyHollow","hollow",0],["tree","oak","medium",1548,1252,0,1.14,"silverCanal","canal",0],["tree","autumn","medium",1860,810,12,1.3,"calderaCrags","caldera",0],["tree","autumn","medium",1696,964,0,1.18,"calderaCrags","caldera",0],["rock","small","small",-698,1008,0,0.99,"lilyHollow","hollow",0],["tree","pine_tall","large",-558,-76,0,1.32,"eclipseRidge","eclipse",0],["rock","boulder","medium",1624,788,0,1.16,"calderaCrags","caldera",0],["rock","crag","large",2320,900,0,1.04,"calderaCrags","caldera",0],["rock","crag","large",1618,850,0,1.04,"calderaCrags","caldera",0],["rock","boulder","medium",2152,730,16,0.96,"calderaCrags","caldera",0],["forest","grove","small",1242,1042,0,1.56,"silverCanal","canal",0],["rock","boulder","medium",2362,440,0,1.16,"amberMines","mine",0],["rock","boulder","medium",1966,798,28,1.17,"calderaCrags","caldera",0],["tree","pine","medium",1458,-202,0,1.07,"frostPeaks","spire",0],["forest","grove","small",314,1286,12,1.35,"starRuins","archive",0],["rock","small","small",-826,646,0,1.04,"lilyHollow","hollow",0],["tree","birch","medium",482,1252,4,1.24,"starRuins","archive",0],["tree","autumn","medium",-82,1058,12,1.15,"starRuins","archive",0],["tree","pine","medium",1760,-172,32,1.18,"frostPeaks","spire",0],["forest","pine","large",1872,1136,0,1.43,"calderaCrags","caldera",0]];

// Generated by tools/town-terrain.py
const GuildTownGroves = [["cypress",926,746,8,0.7],["tree",98,786,0,1.16],["cypress",4,154,0,0.93],["tree",-156,560,0,1.16],["tree",548,72,16,1.19],["tree",1126,652,0,0.65],["tree",328,-110,12,0.84],["tree",912,856,0,1.12],["tree",-48,372,0,0.9],["cypress",1226,258,16,1.13],["tree",38,16,0,1.18],["blossom",86,638,0,1.15],["cypress",1430,324,0,1.21],["tree",982,794,24,0.8],["tree",1034,4,0,1.21],["tree",1506,512,0,0.88],["blossom",-266,578,0,0.65],["tree",968,70,0,0.71],["tree",1024,106,32,1.22],["tree",1192,642,0,1.12],["tree",1268,678,0,1.04],["cypress",1734,406,0,0.79],["tree",1158,68,0,0.88],["tree",-150,468,0,1.11],["blossom",528,710,0,0.76],["cypress",1522,208,20,0.85],["tree",870,732,12,0.9],["cypress",822,834,0,1.15],["tree",1232,24,0,0.72],["blossom",1338,54,0,1.05],["tree",1552,414,0,0.9],["tree",328,758,0,1.12],["cypress",220,554,0,0.69],["tree",1060,146,40,1.2],["tree",152,598,0,1.0],["blossom",-62,660,0,0.7],["cypress",1076,162,36,0.93],["tree",-208,598,0,0.69],["tree",18,612,0,1.03],["tree",1042,836,0,1.05],["tree",480,690,0,0.87],["tree",96,-14,0,0.66],["tree",596,-70,0,1.06],["tree",590,58,20,1.08],["cypress",-36,716,0,1.18],["tree",646,32,0,0.87],["cypress",1086,684,0,0.96],["tree",1628,548,0,1.2],["cypress",1166,228,28,0.67],["tree",1042,792,8,0.97],["tree",1202,700,0,0.83],["tree",-100,706,0,1.17],["tree",1246,126,0,0.75],["tree",426,754,0,0.89],["tree",-232,166,0,0.8],["tree",722,690,4,1.0],["tree",422,-118,16,0.93],["cypress",1276,500,0,0.94],["blossom",1264,142,0,0.86],["cypress",1524,396,12,1.11],["tree",36,672,0,1.1],["tree",570,-100,0,0.75],["blossom",804,192,0,1.16],["tree",106,736,0,0.67],["tree",348,684,0,0.84],["tree",494,778,0,0.67],["blossom",1290,478,0,0.69],["tree",774,898,0,0.84],["tree",934,40,0,0.79],["tree",1450,522,0,1.21],["cypress",838,168,0,0.68],["blossom",144,-8,0,1.2],["tree",220,628,0,0.92],["tree",700,838,0,0.97],["tree",1106,66,0,0.88],["cypress",720,880,0,0.78],["tree",1528,368,4,1.16],["tree",892,650,4,0.79],["tree",-42,620,0,0.67],["cypress",458,662,12,0.87],["tree",1358,294,0,1.13],["tree",574,168,0,1.14],["tree",1126,138,12,0.72],["tree",-128,694,0,1.11],["blossom",64,136,0,0.91],["cypress",936,784,28,1.08],["tree",1442,444,0,1.16],["tree",1268,98,0,0.85],["tree",740,662,0,0.7],["tree",66,338,0,1.14],["cypress",120,382,0,0.83],["tree",-2,390,0,0.95],["cypress",1540,508,0,1.05],["blossom",882,102,0,1.0],["blossom",820,136,0,0.71],["tree",210,826,0,1.08],["blossom",10,318,0,1.03],["cypress",1440,38,0,0.85],["tree",966,618,0,0.82],["tree",172,750,0,0.7],["tree",-232,606,0,0.66],["tree",686,-28,0,0.77],["blossom",1260,482,0,0.88],["tree",1146,512,0,0.71],["tree",578,30,4,0.84],["cypress",1586,616,0,0.72],["tree",-28,596,0,0.66],["cypress",1084,506,0,0.83],["tree",1436,618,0,1.07],["blossom",186,230,0,1.11],["tree",1330,184,0,1.09],["cypress",1338,532,0,0.87],["tree",342,8,0,0.99],["tree",176,796,0,1.17],["tree",1132,804,0,0.87],["cypress",1146,4,0,0.84],["blossom",544,890,0,0.74],["tree",534,84,16,1.2],["cypress",678,22,0,0.86],["blossom",552,-88,0,1.2],["tree",24,198,0,0.84],["blossom",1548,596,0,0.93],["cypress",-168,666,0,1.02],["cypress",1144,630,0,1.16],["tree",1152,854,0,1.12],["tree",182,-50,0,1.2],["cypress",1286,214,0,1.15],["tree",-266,466,0,1.08],["tree",-96,160,0,0.84],["tree",-258,520,0,0.92],["tree",162,178,0,0.71],["tree",1110,746,0,0.77],["cypress",62,300,0,0.84],["blossom",170,628,0,0.78],["cypress",368,122,0,0.79],["tree",1444,58,0,0.85],["blossom",1310,240,0,1.06],["cypress",72,660,0,0.99],["tree",834,890,0,1.2],["tree",-26,30,0,0.75],["tree",350,614,16,0.66],["tree",74,266,0,1.03],["tree",1156,116,0,1.12],["tree",1528,484,0,1.01],["tree",834,104,0,0.94],["tree",422,676,8,0.93],["cypress",564,746,0,0.75],["blossom",202,34,0,0.99],["cypress",794,842,0,1.16],["tree",1010,-4,0,0.73],["blossom",1004,804,16,0.94],["blossom",80,700,0,1.02],["cypress",138,644,0,0.88],["tree",288,580,0,1.16],["blossom",1620,510,0,0.95],["tree",366,-26,4,0.74],["blossom",1680,494,0,1.1],["cypress",874,680,0,0.84],["cypress",570,92,20,0.93],["tree",1012,56,0,0.92],["cypress",12,106,0,0.95],["tree",1584,648,0,1.15],["cypress",-56,68,0,0.97],["blossom",1042,894,0,0.7],["tree",1612,356,8,1.21],["tree",100,494,0,0.98],["tree",808,718,20,1.02],["tree",26,136,0,1.11],["tree",1200,-22,0,0.67],["tree",1222,54,0,0.96],["tree",14,362,0,0.71],["cypress",1550,378,16,0.76],["cypress",404,818,0,0.93],["tree",1496,632,0,0.82],["cypress",1416,288,8,1.08],["tree",794,760,16,0.69],["tree",900,890,0,0.84],["cypress",742,852,0,1.04],["cypress",1094,48,0,0.96],["tree",1056,856,0,0.85],["cypress",958,740,4,1.02],["blossom",34,380,0,0.73],["cypress",156,810,0,0.94],["cypress",2,176,0,1.0],["cypress",1662,462,0,0.91],["tree",-214,252,16,1.04],["tree",176,44,0,1.18],["cypress",1482,582,0,1.06],["blossom",-46,186,0,0.75],["tree",1302,332,0,0.74],["tree",378,-50,12,0.77],["tree",1434,200,16,1.18],["tree",1228,96,0,1.12],["tree",388,76,16,0.94],["cypress",546,650,0,1.03],["tree",-34,394,0,0.69],["tree",1220,132,0,1.13],["cypress",272,-96,0,1.01],["tree",1640,448,0,0.76],["cypress",758,706,8,1.18],["tree",814,782,20,1.1],["cypress",98,-36,0,0.72],["tree",482,76,16,0.72],["tree",718,-34,0,0.87],["tree",1358,176,0,1.01],["tree",874,162,4,0.68],["cypress",244,598,0,0.73],["tree",82,610,0,0.74],["blossom",850,60,0,1.07],["tree",1086,580,0,0.74],["tree",1384,626,0,1.07],["cypress",1604,180,0,1.19],["blossom",776,-80,0,0.75],["tree",-152,106,0,0.69],["blossom",56,792,0,1.04],["tree",482,-110,12,0.7],["tree",164,-18,0,0.74],["tree",1408,512,0,0.98],["tree",1304,18,0,0.74],["tree",-88,70,0,0.95],["cypress",-64,252,0,1.03],["cypress",316,786,0,0.86],["tree",-58,312,0,1.13],["tree",882,176,4,0.77],["tree",1336,402,0,0.91],["tree",1552,140,0,0.95],["tree",1100,-16,0,1.23],["cypress",960,134,40,0.83],["tree",820,696,16,1.06],["cypress",214,590,0,0.68],["tree",18,634,0,1.05],["tree",1274,734,0,0.82],["tree",634,-62,0,0.86],["tree",554,704,0,0.76],["cypress",1286,418,0,1.14],["cypress",308,672,0,1.18],["tree",614,20,0,0.67],["cypress",-194,494,0,1.1],["tree",40,42,0,1.23],["tree",-202,564,0,1.05],["blossom",184,820,0,1.2],["tree",416,-56,8,1.14],["cypress",-46,648,0,1.22],["cypress",484,760,0,0.73],["tree",1342,86,0,0.94]];
