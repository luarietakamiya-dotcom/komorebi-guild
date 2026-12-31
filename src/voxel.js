// Town plots, expedition trails and sprite feet share an isometric ground plane.
const GuildVoxel = (() => {
  "use strict";
  const width = 900, height = 300;
  const views = {
    dungeon: { width, height, groundY: 154 },
    town: { width: 1393, height: 784, groundY: 478 },
    world: { width: 2786, height: 1568, groundY: 870, offsetX: 696, offsetY: 392 }
  };
  const half = 16, rise = 8, vertical = 18;
  // Across and depth follow the panorama's horizontal and vertical ground axes.
  const projectGround = (across, depth, z = 0, view = views.dungeon) =>
    [view.width/2 + across*half, view.groundY + depth*rise - z*vertical];
  const unprojectGround = (px, py, view) =>
    [(px - view.width/2)/half, (py - view.groundY)/rise];
  const directions = 16;
  // The survey is already foreshortened by 1/2. Undo that before rotating in XY.
  function townCamera(direction) {
    const step = ((direction % directions) + directions) % directions;
    const angle = step * 2*Math.PI/directions, scale = .60;
    const c = Math.cos(angle)*scale, s = Math.sin(angle)*scale;
    const ox = 690, oy = 390, cx = views.town.width/2, cy = 391;
    function project(x,y,z=0) {
      return [cx+c*(x-ox)+s*2*(y-oy), cy-s*(x-ox)/2+c*(y-oy)-z*scale];
    }
    function inverse(x,y) {
      return [ox+(c*(x-cx)-2*s*(y-cy))/(scale*scale),
        oy+(s*(x-cx)/2+c*(y-cy))/(scale*scale)];
    }
    return {step,angle,scale,project,inverse,
      depth:(x,y)=>(project(x,y)[1]-views.town.groundY)/rise,
      matrix:[c,-s/2,2*s,c,...project(0,0)]};
  }
  function worldCamera(direction) {
    const base = townCamera(direction);
    const { offsetX, offsetY } = views.world;
    function project(x, y, z = 0) {
      const [px, py] = base.project(x, y, z);
      return [px + offsetX, py + offsetY];
    }
    function inverse(x, y) {
      return base.inverse(x - offsetX, y - offsetY);
    }
    const [a, b, c, d, e, f] = base.matrix;
    return {
      step: base.step, angle: base.angle, scale: base.scale,
      expanded: true, groundPrefix: "world_terrain_",
      project, inverse, depth: base.depth,
      matrix: [a, b, c, d, e + offsetX, f + offsetY]
    };
  }
  function groundTile(px, py, view) {
    const [u,v] = unprojectGround(px,py,view);
    return [Math.floor((v+u)/2), Math.floor((v-u)/2)];
  }
  // Images and projected static objects are shared across visits and plot rebuilds.
  const stampLayout = {pivot:69, ground:116, width:138, height:153};
  const images = new Map(), stamps = new Map();
  function image(src,cache=images) {
    if (!cache.has(src)) cache.set(src, new Promise((resolve, reject) => {
      const picture = new Image();
      picture.onload = () => resolve(picture);
      picture.onerror = () => { cache.delete(src); reject(new Error("景観画像を読み込めませんでした。")); };
      picture.src = src;
    }));
    return cache.get(src);
  }

  function stamp(id, appearance, url) {
    const src = url("scenery_" + appearance);
    if (!stamps.has(src)) stamps.set(src, image(src).then(sheet => {
      const rows = GuildSceneryMasks[id].split(".").map(row =>
        (row.match(/../g) || []).map(hex => parseInt(hex,16)));
      // Paintings already include the projection. Horizontal slice atlases
      // still need to be stacked into the same double-resolution frame.
      const painted = sheet.naturalWidth === stampLayout.width * 2 &&
        sheet.naturalHeight === stampLayout.height * 2;
      return { canvas: painted ? sheet : GuildStacks.sceneryStamp(sheet,stampLayout), rows };
    }).catch(error => { stamps.delete(src); throw error; }));
    return stamps.get(src);
  }

  // Each view is baked from the same horizontal terrain sections and camera matrix.
  const terrainImages = new Map();
  function terrainImage(step,url,prefix="town_terrain_") {
    const key = url(prefix+String(step).padStart(2,"0"));
    const ready = image(key,terrainImages);
    terrainImages.delete(key);
    terrainImages.set(key,ready);
    if (terrainImages.size>4) terrainImages.delete(terrainImages.keys().next().value);
    return ready;
  }

  async function turnStamp(id,appearance,url,step) {
    const canvas = await image(url("turn_"+appearance));
    const rows = GuildTownMasks[id][step].split(".").map(row =>
      (row.match(/../g) || []).map(hex=>parseInt(hex,16)));
    // Atlas cells use the painting's native density. Destination and hit coordinates
    // stay in the original logical frame at every camera angle.
    const width = canvas.naturalWidth / 4 || stampLayout.width;
    const height = canvas.naturalHeight / 4 || stampLayout.height;
    return {canvas,rows,crop:[step%4*width,Math.floor(step/4)*height,width,height]};
  }

  function prop(id, across, depth, scale, radius, view = views.dungeon) {
    const [x, y] = projectGround(across, depth, 0, view);
    return { id, depth, x, y, scale, radius };
  }

  function drawHallFlag(ctx, flag, camera, x, y, scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    if (camera) {
      // Same object-space mast and projection as tools/town-stamps.py.
      const a = camera.angle - Math.PI/4;
      ctx.translate(24*Math.cos(a)-12*Math.sin(a), .52*(-24*Math.sin(a)-12*Math.cos(a))-96);
      ctx.transform(Math.cos(camera.angle),-.52*Math.sin(camera.angle),0,1,0,0);
      ctx.drawImage(flag,0,0,30,16);
    } else {
      // The painted tower carries its standard on the gold pole at the right eave.
      ctx.drawImage(flag,31.8,-82.6,24,14);
    }
    ctx.restore();
  }

  function scene(kind, props, camera, pickProps = props) {
    const view = views[kind];
    const base = document.createElement("canvas");
    base.width = view.width;
    base.height = view.height;
    const ink = base.getContext("2d");
    props.sort((a,b) => a.depth-b.depth);
    if (pickProps !== props) pickProps.sort((a,b) => a.depth-b.depth);
    const art = new Map();
    let preparing;
    function draw(ctx, actors, groundOverlay, guildFlag, cullRect) {
      let c0 = 0, c1 = 0, c2 = view.width, c3 = view.height;
      if (cullRect) {
        c0 = Math.max(0, Math.floor(cullRect[0]));
        c1 = Math.max(0, Math.floor(cullRect[1]));
        c2 = Math.min(view.width, Math.ceil(cullRect[2]));
        c3 = Math.min(view.height, Math.ceil(cullRect[3]));
        const sw = c2 - c0, sh = c3 - c1;
        if (sw > 0 && sh > 0) ctx.drawImage(base, c0, c1, sw, sh, c0, c1, sw, sh);
      } else {
        ctx.drawImage(base, 0, 0);
      }
      if (groundOverlay) groundOverlay(ctx);
      actors.sort((a,b) => a.depth-b.depth);
      let i = 0;
      for (const {id, appearance = id, depth, x, y, scale, magnification = 1} of props) {
        while (i < actors.length && actors[i].depth < depth) actors[i++].paint(ctx);
        const object = art.get(appearance);
        if (!object) continue;
        const size = scale*magnification;
        const left = x-stampLayout.pivot*size, top = y-stampLayout.ground*size;
        const w = stampLayout.width*size, h = stampLayout.height*size;
        if (cullRect && (left + w < c0 || left > c2 || top + h < c1 || top > c3)) continue;
        ctx.drawImage(object.canvas, ...(object.crop || []), left, top, w, h);
        if (id === "guild" && guildFlag?.complete && guildFlag.naturalWidth)
          drawHallFlag(ctx,guildFlag,camera,x,y,size);
      }
      while (i < actors.length) actors[i++].paint(ctx);
    }

    draw.prepare = url => {
      if (preparing) return preparing;
      // Each shop illustration uses the picking mask of its saved building kind.
      const kinds = new Map(props.map(p => [p.appearance ?? p.id, p.id]));
      const appearances = [...kinds.keys()];
      const terrainPrefix = camera?.groundPrefix ?? (kind === "world" ? "world_terrain_" : "town_terrain_");
      preparing = Promise.all([camera ? terrainImage(camera.step,url,terrainPrefix) : image(url("ground_"+kind)),
        ...appearances.map(appearance => {
          const id = kinds.get(appearance);
          return camera || !Object.hasOwn(GuildSceneryMasks,id)
            ? turnStamp(id,appearance,url,camera?.step ?? 0) : stamp(id,appearance,url);
        })]).then(([ground,...objects]) => {
        ink.drawImage(ground, 0, 0, view.width, view.height);
        for (const {x,y,radius} of props) {
          // Three translucent ellipses soften the contact edge on grass and paving.
          for (const spread of [1,.75,.46]) {
            ink.fillStyle = "rgba(61,51,40,.09)";
            ink.beginPath();
            ink.ellipse(x+radius*.18,y+2,radius*spread,radius*.38*spread,-.09,0,Math.PI*2);
            ink.fill();
          }
        }
        appearances.forEach((key,i) => art.set(key,objects[i]));
      }).catch(error => { preparing = null; throw error; });
      return preparing;
    };

    draw.pickProp = (px,py) => {
      for (let i=pickProps.length-1; i>=0; i--) {
        const item=pickProps[i], object=art.get(item.appearance ?? item.id);
        if (!object) continue;
        const x=Math.floor(((px-item.x)/item.scale+stampLayout.pivot)/2);
        const y=Math.floor(((py-item.y)/item.scale+stampLayout.ground)/2);
        const edges=object.rows[y];
        if (edges?.some((lo,j) => j%2 === 0 && x>=lo && x<edges[j+1])) return item;
      }
    };
    return draw;
  }

  // Reusable building component catalog shared by town layout and map expansion.
  // Each entry defines a placeable building part with its visual silhouette, footprint and mask.
  const buildingDefinitions = [
    {id:"guild", name:"ギルド本館", category:"guild", group:"guild", variant:"default", size:"monument", shape:"basilica", footprint:70, magnification:1.55},
    // Residences (住居) - three size & silhouette patterns
    {id:"house_cottage", name:"小住宅", category:"house", group:"house", variant:"cottage", size:"small", shape:"gable", footprint:46},
    {id:"house_townhouse", name:"二階建て町家", category:"house", group:"house", variant:"townhouse", size:"medium", shape:"tall", footprint:48},
    {id:"house_manor", name:"L字屋敷", category:"house", group:"house", variant:"manor", size:"large", shape:"l-wing", footprint:60},
    // Shops & workshops (商店・鍛冶屋・宿屋・酒場・訓練所 + variants)
    {id:"shop", name:"商店", category:"shop", group:"shop", variant:"default", size:"medium", shape:"gable", footprint:64},
    {id:"shop_corner", name:"角店商店", category:"shop", group:"shop", variant:"corner", size:"medium", shape:"tall", footprint:62},
    {id:"shop_armor", name:"防具屋", category:"shop", group:"shop", variant:"armor", size:"medium", shape:"gable", footprint:64, maskId:"shop"},
    {id:"shop_alchemy", name:"錬金術屋", category:"shop", group:"shop", variant:"alchemy", size:"medium", shape:"gable", footprint:64, maskId:"shop"},
    {id:"shop_magic", name:"魔道具屋", category:"shop", group:"shop", variant:"magic", size:"medium", shape:"gable", footprint:64, maskId:"shop"},
    {id:"inn", name:"宿屋", category:"inn", group:"inn", variant:"default", size:"large", shape:"gable", footprint:60, magnification:1.22},
    {id:"inn_lodge", name:"ロッジ宿屋", category:"inn", group:"inn", variant:"lodge", size:"large", shape:"lodge", footprint:62, magnification:1.18},
    {id:"tavern", name:"酒場", category:"tavern", group:"tavern", variant:"default", size:"medium", shape:"gable", footprint:60},
    {id:"tavern_hall", name:"大酒場", category:"tavern", group:"tavern", variant:"hall", size:"large", shape:"l-wing", footprint:62},
    {id:"forge", name:"鍛冶屋", category:"forge", group:"forge", variant:"default", size:"medium", shape:"gable", footprint:60},
    {id:"forge_workshop", name:"木工・石工工房", category:"forge", group:"forge", variant:"workshop", size:"medium", shape:"clerestory", footprint:60},
    {id:"school", name:"訓練所", category:"school", group:"school", variant:"default", size:"medium", shape:"courtyard", footprint:50},
    {id:"farm", name:"畑", category:"farm", group:"farm", variant:"default", size:"medium", shape:"field", footprint:64},
    // Commercial facilities (商業施設 8種)
    {id:"florist", name:"花屋", category:"commercial", group:"shop", variant:"florist", size:"medium", shape:"conservatory", footprint:60},
    {id:"cafe", name:"喫茶店", category:"commercial", group:"shop", variant:"cafe", size:"medium", shape:"terrace", footprint:60},
    {id:"boutique", name:"洋服屋", category:"commercial", group:"shop", variant:"boutique", size:"medium", shape:"mansard", footprint:60},
    {id:"souvenir", name:"土産物屋", category:"commercial", group:"shop", variant:"souvenir", size:"medium", shape:"gable", footprint:60},
    {id:"guide", name:"観光案内所", category:"commercial", group:"school", variant:"guide", size:"medium", shape:"pavilion", footprint:56},
    {id:"market", name:"市場", category:"commercial", group:"shop", variant:"market", size:"large", shape:"arcade", footprint:64},
    {id:"spaInn", name:"温泉宿", category:"commercial", group:"inn", variant:"spa", size:"large", shape:"baths", footprint:62, magnification:1.12},
    {id:"theater", name:"劇場", category:"commercial", group:"theater", variant:"default", size:"large", shape:"dome", footprint:64},
    // Defense facilities (防衛施設 4種)
    {id:"bow", name:"バリスタ台", category:"defense", group:"defense", variant:"bow", size:"small", shape:"tower", footprint:37},
    {id:"watch", name:"見張り塔", category:"defense", group:"defense", variant:"watch", size:"small", shape:"tower", footprint:39},
    {id:"magic", name:"魔法塔", category:"defense", group:"defense", variant:"magic", size:"small", shape:"spire", footprint:39},
    {id:"wall", name:"バリケード", category:"defense", group:"defense", variant:"wall", size:"medium", shape:"fortress", footprint:64},
    // Hill landmarks (丘の上の特別建築 8種)
    {id:"castle", name:"お城", category:"landmark", group:"landmark", variant:"castle", size:"monument", shape:"fortress", footprint:66, watercolor:false},
    {id:"cathedral", name:"大聖堂", category:"landmark", group:"landmark", variant:"cathedral", size:"monument", shape:"basilica", footprint:66, watercolor:false},
    {id:"academy", name:"大図書館・学院", category:"landmark", group:"school", variant:"academy", size:"monument", shape:"cloister", footprint:66, watercolor:false},
    {id:"observatory", name:"天文台", category:"landmark", group:"landmark", variant:"observatory", size:"monument", shape:"dome", footprint:64, watercolor:false},
    {id:"manufactory", name:"大工房", category:"landmark", group:"forge", variant:"manufactory", size:"monument", shape:"clerestory", footprint:66, watercolor:false},
    {id:"memorial", name:"英雄廟", category:"landmark", group:"landmark", variant:"memorial", size:"monument", shape:"temple", footprint:64, watercolor:false},
    {id:"baths", name:"大浴場・温泉", category:"landmark", group:"baths", variant:"default", size:"monument", shape:"baths", footprint:66, watercolor:false},
    {id:"exchange", name:"交易会館", category:"landmark", group:"exchange", variant:"default", size:"monument", shape:"arcade", footprint:66, watercolor:false}
  ].map(entry => Object.freeze({
    kind: "building",
    magnification: 1,
    maskId: entry.id,
    watercolor: true,
    turntable: true,
    ...entry
  }));

  // Reusable non-building voxel objects (street props, trees, forests, mountains,
  // rocks, caves, rivers, bridges & roadside landmarks) for town & outside-world maps.
  const worldObjectDefinitions = [
    // Town street furniture (街の小物)
    {id:"well", name:"石の井戸", kind:"street", category:"street", group:"street", variant:"well", size:"small", shape:"well", footprint:34},
    {id:"bench", name:"木製ベンチ", kind:"street", category:"street", group:"street", variant:"bench", size:"small", shape:"bench", footprint:35},
    {id:"lamp", name:"街灯ランタン", kind:"street", category:"street", group:"street", variant:"lamp", size:"small", shape:"lamp", footprint:12},
    // Trees (木 - 複数種・大きさ違い)
    {id:"tree", name:"広葉樹", kind:"nature", category:"tree", group:"tree", variant:"oak", size:"medium", shape:"broadleaf", footprint:39},
    {id:"cypress", name:"糸杉", kind:"nature", category:"tree", group:"tree", variant:"cypress", size:"medium", shape:"spire", footprint:22},
    {id:"blossom", name:"花咲く木", kind:"nature", category:"tree", group:"tree", variant:"blossom", size:"medium", shape:"broadleaf", footprint:39, watercolor:false},
    {id:"tree_oak_small", name:"若木", kind:"nature", category:"tree", group:"tree", variant:"oak_small", size:"small", shape:"broadleaf", footprint:28},
    {id:"tree_oak_large", name:"古木の大樹", kind:"nature", category:"tree", group:"tree", variant:"oak_large", size:"large", shape:"broadleaf", footprint:54},
    {id:"tree_pine", name:"針葉樹", kind:"nature", category:"tree", group:"tree", variant:"pine", size:"medium", shape:"conifer", footprint:34},
    {id:"tree_pine_tall", name:"大モミの木", kind:"nature", category:"tree", group:"tree", variant:"pine_tall", size:"large", shape:"conifer", footprint:42},
    {id:"tree_birch", name:"白樺", kind:"nature", category:"tree", group:"tree", variant:"birch", size:"medium", shape:"slender", footprint:32},
    {id:"tree_autumn", name:"紅葉樹", kind:"nature", category:"tree", group:"tree", variant:"autumn", size:"medium", shape:"broadleaf", footprint:40},
    // Forests (森 - 木の集まり単位)
    {id:"forest_grove", name:"雑木林", kind:"nature", category:"forest", group:"forest", variant:"grove", size:"small", shape:"cluster", footprint:62},
    {id:"forest_broadleaf", name:"広葉樹の森", kind:"nature", category:"forest", group:"forest", variant:"broadleaf", size:"medium", shape:"cluster", footprint:76},
    {id:"forest_dense", name:"深い森", kind:"nature", category:"forest", group:"forest", variant:"dense", size:"large", shape:"cluster", footprint:88},
    {id:"forest_pine", name:"針葉樹林", kind:"nature", category:"forest", group:"forest", variant:"pine", size:"large", shape:"conifer-cluster", footprint:82},
    // Mountains (山 - ボクセル段丘地形)
    {id:"mountain_hill", name:"草山・里山", kind:"nature", category:"mountain", group:"mountain", variant:"hill", size:"small", shape:"hill", footprint:78},
    {id:"mountain_peak", name:"岩山", kind:"nature", category:"mountain", group:"mountain", variant:"peak", size:"medium", shape:"peak", footprint:86},
    {id:"mountain_alpine", name:"雪峰", kind:"nature", category:"mountain", group:"mountain", variant:"alpine", size:"large", shape:"alpine", footprint:94},
    {id:"mountain_range", name:"連山", kind:"nature", category:"mountain", group:"mountain", variant:"range", size:"large", shape:"ridge", footprint:98},
    // Rocks (岩)
    {id:"rock_small", name:"苔むした小岩", kind:"nature", category:"rock", group:"rock", variant:"small", size:"small", shape:"stones", footprint:30},
    {id:"rock_boulder", name:"大岩", kind:"nature", category:"rock", group:"rock", variant:"boulder", size:"medium", shape:"boulder", footprint:48},
    {id:"rock_crag", name:"岩峰", kind:"nature", category:"rock", group:"rock", variant:"crag", size:"large", shape:"crag", footprint:62},
    // Caves (洞窟入口)
    {id:"cave_entrance", name:"自然の洞窟入口", kind:"dungeon", category:"cave", group:"cave", variant:"entrance", size:"medium", shape:"cavern", footprint:68},
    {id:"cave_mine", name:"坑道の入口", kind:"dungeon", category:"cave", group:"cave", variant:"mine", size:"medium", shape:"mine", footprint:70},
    {id:"cave_ruin", name:"古代迷宮の洞門", kind:"dungeon", category:"cave", group:"cave", variant:"ruin", size:"large", shape:"ruin-cavern", footprint:78},
    // Bridges, Rivers, Ponds & Roadside features (橋・川・水辺・遺跡・道標)
    {id:"bridge_wood", name:"木造の橋", kind:"terrain", category:"bridge", group:"bridge", variant:"wood", size:"medium", shape:"arch", footprint:62},
    {id:"bridge_stone", name:"石造アーチ橋", kind:"terrain", category:"bridge", group:"bridge", variant:"stone", size:"large", shape:"arch", footprint:74},
    {id:"river_segment", name:"川のせせらぎ", kind:"terrain", category:"water", group:"river", variant:"straight", size:"medium", shape:"channel", footprint:70},
    {id:"river_bend", name:"川の曲がり", kind:"terrain", category:"water", group:"river", variant:"bend", size:"medium", shape:"bend", footprint:72},
    {id:"pond", name:"森の池", kind:"terrain", category:"water", group:"water", variant:"pond", size:"medium", shape:"pond", footprint:64},
    {id:"ruin_arch", name:"草原の古遺跡", kind:"terrain", category:"ruin", group:"landmark_prop", variant:"arch", size:"medium", shape:"arch", footprint:60},
    {id:"signpost", name:"街道の道標", kind:"terrain", category:"roadside", group:"landmark_prop", variant:"signpost", size:"small", shape:"post", footprint:24},
    {id:"camp", name:"旅人の野営地", kind:"terrain", category:"roadside", group:"landmark_prop", variant:"camp", size:"small", shape:"camp", footprint:52}
  ].map(entry => Object.freeze({
    magnification: 1,
    maskId: entry.id,
    watercolor: true,
    turntable: true,
    ...entry
  }));

  const sizeScales = Object.freeze({
    xs: 0.65, small: 0.82, medium: 1.0, large: 1.24, xl: 1.48, monument: 1.35
  });

  const buildings = Object.freeze(Object.fromEntries(buildingDefinitions.map(b => [b.id, b])));
  const buildingCategories = Object.freeze([...new Set(buildingDefinitions.flatMap(b => [b.category, b.group]))]);

  const objectDefinitions = [...buildingDefinitions, ...worldObjectDefinitions];
  const objects = Object.freeze(Object.fromEntries(objectDefinitions.map(o => [o.id, o])));
  const objectCategories = Object.freeze([...new Set(objectDefinitions.flatMap(o => [o.kind, o.category, o.group]))]);

  function buildingVariants(kind) {
    const direct = buildings[kind];
    if (direct) {
      const siblings = buildingDefinitions.filter(b => b.group === direct.group);
      return siblings.length > 1 ? siblings : [direct];
    }
    return buildingDefinitions.filter(b => b.category === kind || b.group === kind);
  }

  function objectVariants(kind, options = {}) {
    const direct = objects[kind];
    let list;
    if (direct) {
      const siblings = objectDefinitions.filter(o => o.group === direct.group && o.kind === direct.kind);
      list = siblings.length > 1 ? siblings : [direct];
    } else {
      list = objectDefinitions.filter(o => o.category === kind || o.group === kind || o.kind === kind);
    }
    if (options.size !== undefined) list = list.filter(o => o.size === options.size);
    return list;
  }

  function hashSeed(seed) {
    const text = String(seed);
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function resolveBuilding(type, options = {}) {
    const { variant, index, seed } = options;
    const direct = buildings[type];
    if (direct && variant === undefined && index === undefined && seed === undefined) return direct;
    const list = buildingVariants(type);
    if (!list.length) throw new Error("不明な建物種類です: " + type);
    if (variant !== undefined) {
      const match = list.find(b => b.variant === variant || b.id === variant || b.id === type + "_" + variant);
      if (match) return match;
      throw new Error("不明な建物バリエーションです: " + type + "/" + variant);
    }
    if (index !== undefined) return list[((index % list.length) + list.length) % list.length];
    if (seed !== undefined) return list[hashSeed(seed) % list.length];
    return direct || list[0];
  }

  function resolveObject(type, options = {}) {
    const { variant, size, index, seed } = options;
    if (size !== undefined && !Object.hasOwn(sizeScales, size)) {
      throw new Error("不明なオブジェクトサイズです: " + size);
    }
    const direct = objects[type];
    if (direct && variant === undefined && index === undefined && seed === undefined) {
      // If a category/group name also happens to be a direct id (e.g. "tree"),
      // prefer a dedicated size variant when size is explicitly requested and differs.
      if (size !== undefined && direct.size !== size) {
        const sized = objectDefinitions.filter(o =>
          (o.category === type || o.group === type) && o.size === size);
        if (sized.length) return sized[0];
      }
      return direct;
    }
    const all = objectVariants(type);
    if (!all.length) throw new Error("不明なオブジェクト種類です: " + type);
    if (variant !== undefined) {
      const match = all.find(o => o.variant === variant || o.id === variant || o.id === type + "_" + variant);
      if (match) return match;
      throw new Error("不明なオブジェクトバリエーションです: " + type + "/" + variant);
    }
    const sized = size !== undefined ? all.filter(o => o.size === size) : [];
    const pool = sized.length ? sized : all;
    if (index !== undefined) return pool[((index % pool.length) + pool.length) % pool.length];
    if (seed !== undefined) return pool[hashSeed(seed) % pool.length];
    return (size === undefined && direct) || pool[0];
  }

  function projectProp(item, camera) {
    if (!camera) return { ...item };
    const copy = { ...item };
    copy.depth = camera.depth(copy.x, copy.y);
    [copy.x, copy.y] = camera.project(copy.x, copy.y, copy.z);
    copy.scale *= camera.scale;
    copy.radius *= camera.scale;
    return copy;
  }

  function buildingProp(type, across, depth, options = {}) {
    const spec = resolveBuilding(type, options);
    const scale = options.scale ?? 1;
    const radius = options.radius ?? spec.footprint * scale * .61;
    const view = options.view ?? views.town;
    const item = prop(spec.maskId, across, depth, scale, radius, view);
    item.appearance = spec.id;
    item.building = spec.id;
    item.object = spec.id;
    item.kind = spec.kind;
    item.category = spec.category;
    const mag = options.magnification ?? spec.magnification;
    if (mag !== 1) item.magnification = mag;
    if (options.z !== undefined) item.z = options.z;
    if (options.plot !== undefined) item.plot = options.plot;
    return item;
  }

  function objectProp(type, across, depth, options = {}) {
    const spec = resolveObject(type, options);
    const sizeScale = options.size !== undefined && spec.size !== options.size
      ? sizeScales[options.size] / (sizeScales[spec.size] ?? 1) : 1;
    const scale = options.scale ?? sizeScale;
    const radius = options.radius ?? spec.footprint * scale * .61;
    const view = options.view ?? views.town;
    const item = prop(spec.maskId, across, depth, scale, radius, view);
    item.appearance = spec.id;
    item.object = spec.id;
    item.kind = spec.kind;
    item.category = spec.category;
    item.size = options.size ?? spec.size;
    if (spec.kind === "building") item.building = spec.id;
    const mag = options.magnification ?? spec.magnification;
    if (mag !== 1) item.magnification = mag;
    if (options.z !== undefined) item.z = options.z;
    if (options.plot !== undefined) item.plot = options.plot;
    return options.camera ? projectProp(item, options.camera) : item;
  }

  function placeBuilding(type, x, y, options = {}) {
    const view = options.view ?? views.town;
    const [across, depth] = unprojectGround(x, y, view);
    return buildingProp(type, across, depth, { ...options, view });
  }

  function placeObject(type, x, y, options = {}) {
    const view = options.view ?? views.town;
    const [across, depth] = unprojectGround(x, y, view);
    return objectProp(type, across, depth, { ...options, view });
  }

  return {
    width, height, views, stampLayout, townCamera, worldCamera, directions,
    projectGround, unprojectGround, groundTile, scene, prop, projectProp,
    buildings, buildingCategories, buildingVariants, resolveBuilding, buildingProp, placeBuilding,
    objects, objectCategories, sizeScales, objectVariants, resolveObject, objectProp, placeObject
  };
})();

// Generated scenery alpha runs (2px cells).
const GuildSceneryMasks = {
  guild: "................3133.31333437.1c1e20223138.1c1e2022313c.1c22313c.1b233134373b.1a253133.15171a272a2d3034.14171a2d3034.1417192e2f35.1235.1236.1238.1238.0e101139.0e39.0d38.0d38.0c38.0c38.0d39.0c3a.0b3b.0b3a.0a3a.0a39.0b39.0b39.0b3a.0b3b.083b.093c.083d.083d.093e.0a3e.093d.093d.083d.093c.0a3b.093b.0a38.0c38.0c38.0e38.0f37.1035.1235.1434.1633.172e.1a2a2c2d.21222728",
  forge: ".......................30313233.2f35.2e33.2a33.2a33.2632.2532.2331.212e.202d.1e2d.1c2e.1a2e.182f.172f.1630.1531.1432.1233.1133.1032.1131.1332.1233.1234.1134.1034.1134.1135.1236.1036.0f36.0f37.0f37.0f36.1135.1235.1234.1432.1631.1732.18212331.192021232728.1c1d",
  inn: ".............................1f21.1e23.1e282b2d.1c2f.1b2f.1a2f.192f.1830.1731.1633.1534.1435.1335.1234.1233.1333.1333.1134.0f35.0f35.0f34.0f34.0f34.0f36.1236.1236.1236.1236.1135.1134.1033.1232.1330.142f.152d.182c.1f28.23242526",
  tavern: "............................2123.21252a2e.2027292f.1f2f.1e2f.1d2f.171a1c30.1731.1631.1532.1533.1534.1535.1335.1235.1034.0f33.0f35.1035.1135.1135.1035.1035.1035.1135.1136.1036.0f36.0f36.1034.1033.1032.1231.132f.1415162e.172d.1b2b.1f222329",
  shop: "...........................1f23.1e25.1c282a2e.1b2f.1a2f.192f.182f.1730.1631.1531.1432.1333.1234.1135.1035.1034.1133.1235.1135.1035.0f34.0f36.0f37.0f37.0e37.0e37.0f36.0f37.0f36.0f35.0e34.0f33.0f32.1031.1231.1330.172f.172d.192c.1f29.2226",
  school: ".........................................2a2c.2a2c.20232a2e.1c1e20252b30.1b272b30.18272b30.17282930.1530.1430.1430.1430.132f.1232.1232.1232.1233.1234.1234.1333.1233.1132.1232.1232.1431.1530.142e.172d.182d.1b2c.1f252728",
  bow: "..................................2223.2226.1f29.1c29.1c29.1a2a.1a2a.1a2b.192b.192b.192b.1a2a.1a2a.192a.1929.1a2a.192c.192c.182c.182d.172e.172f.172e.172e.172d.182c.192c.1b2a.1d29.1f202224",
  watch: "..................................2024.1f25.1e27.1c28.1b2a.1a2b.192a.1a29.1b29.1a2a.1a2a.1a2a.1929.1a29.1b29.1b29.1a29.1a2c.192e.182f.182e.172e.172e.182d.182c.1a2a.1a29.1b28.1d27.2224",
  magic: "................................2022.1f22.1f23.1f23.1f23.1c1d1e24.1b25.1a26.1a28.1a29.1929.1829.1828.1828.1828.1929.192a.192b.182b.182c.192d.182e.172e.162f.162f.172e.162d.162c.172b.182a.1929.1d25",
  wall: "......................................2a2b.282c.272e.272e.272e.242e.232e.232d.222d.1f2d.1e2f.1d2f.1d30.1b1c1d30.192f.182e.172e.172d.172c.162b.1729.1727.1726.1625.1623.1623.1521.161f.191d",
  farm: "............................................21252627.1f28.1d28.1c2a.192d.1415172e.1232.1232.1234.1036.0e38.0d39.0c39.0c37.0e36.0e35.0e35.1031.1430.1430.172e.1a2e.1b2d.1c2b.2025",
  lamp: "........................................2022.1f22.1e24.1e24.1e23.1f23.1f23.1f22.2022.2022.2022.2022.2022.2022.2022.1f23.1e24.1d27.1e28.1f232426",
  bench: "................................................2426.2226.2127.1f28.1e29.1c29.1c29.1c29.1c2a.1c2a.1c28.1b26.1b24.1b23.1d23.2022",
  well: ".......................................1e22.1d24.1c27.1c27.1b29.1a2a.192c.192c.1b2a.1c28.1c28.1c28.1c29.1c2a.1b28292b.1b2c.1a2a.192b.192c.192c.192c.1a2b.1a1b1c2b.1e29",
  fence: "..............................................2829.272a.272b.262a.242a.232a.2125262b.1c1d1f24252a.1b22232b.1b21222b.1b1f2024262b.1a1e1f232528.1b212327.1b202125.1b23.1a22.1a21.1b1f",
  flowers: "....................................................2225.2126.1f27.1e28.1c28.1c28.1c29.1c29.1c28.1f27.2025",
  cypress: "...................................2223.2124.2124.2024.2025.1f25.1f25.1e25.1e26.1e26.1e26.1e27.1e26.1e26.1d26.1d26.1e26.1e26.1e25.1e25.1f29.1e28.1d28.1d27.1f25",
  tree: ".........................2228.1d1f212a.1c2e.1a2e.1a30.1b2f.1531.1431.12131434.1236.1036.1136.1037.1138.1238.0f37.0e38.0f38.0d38.0d38.0e37.0e323335.0d35.0d36.0d282937.0f1a1b37.0f191c37.0f181c1e1f36.13161f282c34.1b272c34.1b2c3132.192e.1832.1632.1633.1533.1631.1830.1b2b.1c29.1f21",
  pillar: "..........................................2427.2228.2128.1f28.1e28.1e27.1d28.1d27.1e27.1d27.1d26.1c26.1b29.1b2a.1b2a.1b2b.1a2a.1c29.1c28.1d25",
  crystal: ".............................................2427.2227.2028.1f28.1d27.1c27.1c2a.1c2a.1b29.1a2a.1a2b.1a2b.1b2a.1b2a.1c28.1d27.1e25",
  chest: "................................................1f22.1d23.1d25.1c26.1b28.1b29.1b29.1b2a.1a2a.1b2b.1b2b.1d2a.2028.2127.2325",
  spring: "............................................2326.2127.1e28.1d29.1b2a.1a2b.1a2c.192c.192c.192c.182c.192d.182d.182d.192d.192c.1a2b.1b2b.1c29.1e27",
  arch: "....................................1d1e.1b20.1921.1721.1623.1625.1628.152a.162b.172c.162c.171e202e.171e212f.171e222f.1720232f.1521232e.1521232f.1521232e.1522232d.152d.162e.172f.1a1c2030.2130.2130.2130.212f.2425262d",
  ruin: "............................................2829.2526272a.232b.222b.222b.212a.1f2b.1d2c.1d2d.1b2d.1a2d.192d.192d.182c.182b.192a.1827.1924.1a1f",
  fern: ".................................................2023.21242528.1d28.1c27.1d29.1b2a.1b29.1c2a.1b2a.1b29.1b1c1d29.1d28.1f28.2123",
  rubble: "..................................................2224.1f26.1d27.1d29.1c29.1c29.1b2a.1b2a.1b2a.1b2a.1c29.1f28.2223",
  torch: "...........................................2325.2125.2024.1f24.1f24.1f23.1f23.2023.2022.2022.2022.2022.2022.1f232527.1e27.1f25.1f24",
  florist: "..............................2628.2428.2228.2029.1e29.1c2a.1a2b.192b.182c.162c.152d.132e.122e.112f.132f.132f.112f.112f.1030.1031.1031.1031.1031.1131.1131.1031.1131.1132.11131533.1733.1932.1a30.1c2f.1c1e1f2d.1c1d212b.2329.2527",
  cafe: ".........................2c2d.2c2d.1a1c2c2d.1a1e2c2d.191f2c2d.19212b2d.18232a2f.18252930.1727292f.17292a2f.162f.152f.152f.142f.1430.1431.1533.1633.1532.1332.12151632.12151632.1232.1232.1232.1232.1332.1332.1332.1332.1132.1032.1032.1133.1333.1532.1730.192e.1b2c.1c2a.1e28.2026.2224",
  boutique: ".............................1f22.1d24.1c26.1b28.1a29.192a.182b.172c.162d.152e.142f.1330.1331.1432.1432.1431.1431.1431.1431.1431.1431.1331.1331.1331.1231.1231.1231.1231.1333.13141533.1633.1831.1a2f.1c2d.1e2b.2029.2027.2425",
  souvenir: "..............................292a.272a.252b.232b.212c.1f2d.1d2d.1b2e.1a2f.182f.1730.1530.1331.1332.1432.1333.1132.1131.1131.1131.1131.1131.11121331.1331.1331.1231.1231.1333.1333.13141633.1831.192f.1b2d.1e2b.1f29.1f212228.2425",
  guide: ".........................1c1d.1c1e.1c1f.1c21.1c21.191a1c21.191d2021.181e.1820.1722.1724.1625.1527.1529.142b.142c.132d.132f.1330.1432.1430.1430.1430.1230.1230.1330.1430.1430.1430.1330.1130.1132.1234.1434.1633.1831.1930.1b2e.1d2c.1f2a.2128.2326",
  market: "...........................2223.2223.2225.2226.1c1f2226.191a1c2122232426.1923.1825.1826.1728.1729.162a.1629.152a.152c.142c.142e.132f.1430.1531.1532.15191a30.1430.1330.1330.1330.1330.1230.1131.1133.1134.1334.1534.1732.1930.1b2f.1d2d.1f2b.2029.2227",
  spaInn: "........................1c1d.18191c1f.181b1c21.1823.1725.1726.1627.1528.1526.1428.142a.132b.132c.122d.122f.1330.1330.132f.132f.132f.112f.112f.102f.102f.102f.102f.1012132f.132f.132f.132f.112f.1031.1033.1135.1335.1535.1733.1931.1b2f.1d2d.1f2b.2029.2227.2425",
  theater: "......................2224.2026.1f27.1e28.1d28.1d29.1d29.1d29.1c29.1b29.1a29.192a.172b.162d.152e.142f.1330.1331.1432.1433.1433.1432.1432.1432.1432.1432.1432.1432.1432.1432.1232.1232.1132.1132.1133.1134.1334.1534.1532.1630.182f.1a2d.1f2b.2029.2227",
  house_cottage: "...............................292a.292a.292a.1b1c292a.1a1e292a.1a20292a.1a22272c.1924272c.1925272c.182c.182c.172c.162c.162c.152e.152f.1630.172e.172e.172e.172e.172e.172e.152e.152e.142f.1530.1730.182f.1a2d.1c2c.1e2a.2028.2226",
  house_townhouse: "...................2021.2021..2022.2022.2022.1e23.1e24292a.1e23272a.1f23252a.1f2b.1f2b.1f2c.1d2d.1b2d.1b2e.192e.182f.172f.1530.1430.1431.1631.1630.162f.162f.162f.162f.162f.162f.172f.172e.172e.172e.172e.152e.152e.1430.1431.1631.182f.192d.1b2c.1d2a.1f28.2126",
  house_manor: ".........................2d2f.1a1c2d2f.1a1d.191f2d2f.19212d2e.18232c30.18252b31.17272b31.17292b30.1630.1630.1530.1530.1430.1331.1232.1133.1334.1332.1332.1332.1332.1332.1332.1332.1332.1332.1232.1232.1133.1134.1134.1134.1334.1534.1732.1930.1b2f.1d2d.1f2b.2029.2327",
  shop_corner: "...........................282a.262a.242b.222c.202c.1e2d.1c2d.1b2e.192f.182f.1630.1431.1331.1432.1432.1432.1431.1431.1431.1431.1431.1431.1431.1331.1231.1231.1231.1231.1231.1232.1233.1233.1633.1831.192f.1b2d.1d2b.1f29.2027.21222325",
  inn_lodge: "........................181a2d2f.181c2d2f.171e.171f2d2f.16212d2f.16232d2f.15252b31.15272b32.14292b31.1331.1331.1231.1231.1131.1132.1233.1334.1335.1333.1233.1133.1033.1033.1033.1033.1033.1033.1333.1333.1233.1133.1033.1033.1135.1335.1535.1733.1931.1b2f.1d2d.1f2b.2029.2327.2425",
  forge_workshop: "..................1f20.1f20.1f20.1f20.1f20.1f20.1d22.1c23.1c23.1d22.1b1c1d22.1b22.1722.1723.1724.1626.1627.1528.1527.1428.1329.132a.122c.122d.112f.1230.1330.132e.132e.132e.132e.132f.1330.1330.1330.1330.1230.1130.1132.1234.1434.1634.1832.1930.1b2f.1d2d.1f2b.2129.2327",
  tavern_hall: "..................2022.2022..2022.2022.2022.1e24.181a1e24.181c1e24.1824.1724.1724.1624.1626.1528.152a.142b.142d.132d.132f.1230.1331.1432.1433.1331.1231.1131.1131.1031.1031.1031.1031.1131.1231.1231.1231.1131.1131.1133.1134.1334.1534.1732.1930.1b2f.1d2d.1f2b.2029.2327",
  tree_oak_small: ".........................................1d212326.1d28.1c2b.1b2c.1b2c.1c2c.1c2b.1c2b.1d25272b.2124.2124.2224.2124.2124.2124.2025.2026.2025.2225",
  tree_oak_large: ".......................1c20.1b21.1a29.1a2b.1a2b.1831.1733.1633.1534.1333.1333.1232.1230.1330.1430.1430.1330.1430.142f.152f.171e1f2d.171c2025262b.2024.2024.2124.2125.2125.2025.2025.2025.2025.1f25.1b26.1b29.1b1f202a.1c1f202a.20232628.2021",
  tree_pine: "..................................2025.1f25.1f26.1e26.1e27.1e27.1e27.1c27.1c28.1c28.1b29.1b2a.1a2b.1a2b.1a2b.192b.1a2b.1a2c.1a2d.1a2d.1a2d.192d.1a2c.1a2c.1b2b.1c2b.1c2324252629.1e23",
  tree_pine_tall: ".......................2223.2024.1f25.1f25.1f26.1e26.1d26.1d27.1d27.1d28.1d29.1c28.1d29.1b29.1a29.1929.1a29.1a2a.192b.192b.192b.182b.182c.172d.172d.172e.152f.162f.162f.162f.162f.162e.172e.172d.182b.192b.1b2a.1d28.1d1e2227",
  tree_birch: "................................1c24.1c26.1c27.1728.1629.162a.162a.162a.172a.192b.1d2c.1e2d.1d2d.1d22232d.1d28.2027.2027.2026.20222426.20222426.20232426.20232426.20232426.20232427.1f27.1f232428.1f232427.1f22",
  tree_autumn: "..................................2329.1d2a.1c2b.191a1c2a.162a.1529.1629.152a.162a.182b.1a2b.192a.192a.1928.1a1e2024.2024.2124.2124.2124.2124.2124.2125.1d26.1d27.1e26.2021",
  forest_grove: ".................................1a1b1c23.1925.1826.1826.1827.1829.1829.1829.1929.1928.1a2b.1a30.1931.1931.1931.192b2c2f.192a.182a.1929.1928.1b232428.1929.1923242a.18212223262a.19212629.1a2123252628.1e212229.1e272829.2125.2224",
  forest_broadleaf: "............................1f24.1e26.1c29.191a1c29.172b.162d.152d.132e.122e.1131.1032.1032.1032.1033.1033.1133.1234.1434.1634.1433.142e.142c.142c.19272a2c.19262a2c.181d1e2021262a2d.171d20262a2d.161d1f27292d.161d1e25292d.161a1b1d2026292e.161a1b1d2026282e.16191a26272d.1a2d.1c2a.2125262a.22252829",
  forest_dense: "...........................1b1e1f23.1a26.152b.142d.142f.1432.1432.11121333.0f34.0e34.0d35.0d36.0e37.0e38.0f38.0f38.1137.1137.1235.1133.1133.1232.1330.162f.162f.162f.1525262f.141c1d2f.151c1d292c2f.151c1e2a2c2f.151b1e2a2b31.151c1e31.161c1e212631.1725262e3031.192e.192e.1c1d1e24262a.1e1f2021262b",
  forest_pine: "........................2224.2125.1d26.1c26.1c27.1c27.1c28.1b27.16191b282a2e.151a1b2e.152f.152f.1430.1330.1331.1331.1232.1232.1232.1131.1132.1132.1033.0f33.0f33.0f34.0f34.0f35.1036.1036.1036.1136.1135.1234.1434.1333.1432.1430.162c2e2f.17191a2b.1b1f2029",
  mountain_hill: "...............................2224.2125.2026.2026.2026.2027.1f28.1f28.1e29.1c29.1b29.1a29.192b.182c.162e.142f.132f.1230.1031.0e32.0e33.0d33.0e33.0e34.0f35.0f35.1036.1035.1134.1134.1134.1134.1234.1333.1832.1e32.2331",
  mountain_peak: "........................2326.2327.2228.2028.1f28.1f29.1f2a.1d2b.1c2b.1b2c.1a2c.192c.192d.182d.172e.162e.162f.132f.1230.1230.1131.1131.1131.1032.1032.1033.0f34.0f34.0e34.0c35.0c37.0c39.0c39.0c39.0c39.0c39.0c39.0f39.1138.1436.1734.1a31.1d2f.212d.262b",
  mountain_alpine: "................2325.2226.2126.2027.2028.2028.1f29.1d2a.1c2a.1c2b.1b2b.1b2b.1b2c.1b2c.192d.182c.182b.182c.182e.172f.1630.1331.1231.1231.1230.122f.1130.1131.1131.1032.1032.1033.0f35.0e35.0d36.0b36.0b36.0b36.0c37.0c38.0d39.0d3a.0e3b.0e3a.0f3a.103a.113a.1239.1338.1536.1632.1830.192d.1b2b.2329",
  mountain_range: ".....................2425.2326.2326.2227.2128.2128.181a2028.181b2029.171c1f2a.161c1f2a.161d1f2b.151d1e2b.142b.132b.132b.132c.132d.112e.102e.0f2f.0f2f.0e2f.0d30.0d30.0d30.0d31.0c31.0c32.0c32.0c33.0c33.0b34.0a34.0a34.0b34.0c35.0d36.0e37.0e38.0f39.113a.143b.163b.183a.1b3a.1d3a.1f3a.2135.232b",
  rock_small: "....................................................2123.1f24.1b25.1b27.1b28.1b27.1c27.2028.2128.2326",
  rock_boulder: ".............................................2123.1f24.1e25.1d26.1d27.1c27.1b28.162a.152a.152a.152b.152c.162c.182c.1a2b.1c2a.1f2b.212b.212a.232a",
  rock_crag: ".................................2325.2325.2126.2026.1f27.1f28.1e29.1d29.1d29.1c29.1c2a.1a2b.192b.182c.172c.162c.162c.152c.142c.142d.142d.132d.132d.132d.142d.162c.192d.1b2e.1b2e.1c2e.212d.222d.232c.2528",
  cave_entrance: "................................292c.252d.242e.242f.222f.1c21222f.181a1b30.1730.1630.1631.1631.1531.1530.1430.1431.1432.1433.1333.1333.1333.1333.1234.1234.1336.1336.1237.1237.1337.1537.1536.162f.172f.1a2f.1e23242d.262a",
  cave_mine: ".................................2629.242a.232b.222c.1e21222c.181a1c2d.171a1b2d.172d.162e.162e.162f.1530.1530.1531.1431.1431.1431.1332.1332.1332.1333.1333.1235.1235.1235.1235.1135.1235.1535.16232430.1823242f.1b2f.1f23252d",
  cave_ruin: "...............................262a.252b.242b.232c.232d.17191e2d.16191c2e.162e.152f.152f.1530.1430.1431.1431.1332.1333.1233.1234.1234.1234.1234.1236.1236.1236.1237.1336.1336.1337.1437.1537.1435.14313234.1531.1630.1a1d1e202123252f.272e",
  bridge_wood: ".............................................1d23.1d26.1d1f2127.1a29.1623242a.162b.152c.132d.132e.132f.152f.162f.162f.1731.1732.1832.1a32.1c30.1e2e.232c.282b",
  bridge_stone: "..........................................1c1e.1c1e.1b1f2021.1a25.14161827.1428.142a.132b.122c.122d.1231.1231.1331.1531.1631.1633.1633.1733.1733.1933.1b32.1c30.202e.282c",
  river_segment: "..............................................1f22.1d24.1b26.1b28.192a.172c.1314152d.1130.0f31.0e33.0e35.0f37.1137.1336.1534.1732.1931.1b2f.1c2d.1e2b.2029.2227.2425",
  river_bend: "..............................................1c22.1b25.1b27.1a28.172a.142d.132e.1232.1134.1134.1235.1336.1336.1436.1436.1535.1632.1730.192e.1c2c.202a",
  pond: "...............................................1d1f.1c21.1c21272a.172a.162a.152d.132e.122f.1232.1232.1232.1232.1231.1430.1630.182f.1a2e.1d2c.2229",
  ruin_arch: "....................................1a1f.1a20.1b22.1a22.1a23.1a25.1a27.1a29.1a29.1a202229.1a20242b.1a20242b.1a20252b.1a20252b.1a21252b.1a21252b.1a21252b.1722252b.1624252b.162b.192b.1b2b.1d2c.1f2d.212d.232b.2329.2428.2427",
  signpost: "........................................2124.2124.2124.2124.1c1e1f26.1c27.1c28.1d242528.20242628.2124.2124.2124.2124.2124.2124.1e1f2025.1d26.1d27.1e26.2026",
  camp: "............................................2526.2426.2226.2026.1f27.1d27.1d27.1c28.1c28.18191b28.1729.172b.1a2b.1c27282b.1e26282b.1e27282b.1d28.1e28.1f28.2027",
};
