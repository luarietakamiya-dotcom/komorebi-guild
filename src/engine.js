// Shared by the file:// application and the Node self-tests.
const Guild = (() => {
  "use strict";
  const jobs = {
    sword: { name: "剣士", hp: 40, atk: 12, def: 8, spd: 9, face: "mina", next:"fencer", skills:["rally","slash","parry"], tier:1, specialty:"片手剣での攻防" },
    guard: { name: "盾役", hp: 55, atk: 7, def: 14, spd: 5, face: "gald", next:"knight", skills:["brace","shield","counter"], tier:0, specialty:"盾による防御" },
    healer: { name: "治癒術師", hp: 28, atk: 5, def: 6, spd: 8, face: "popo", next:"cleric", skills:["renew","aid","focus"], tier:1, specialty:"仲間の回復" },
    hunter: { name: "狩人", hp: 32, atk: 10, def: 6, spd: 12, face: "shion", next:"ranger", skills:["scout","aim","hide"], forage:true, tier:1, specialty:"弓と素材採集" },
    mage: { name:"魔術師", hp:26, atk:8, def:4, spd:8, face:"popo", next:"wizard", skills:["ember","ward","focus"], tier:1, specialty:"攻撃魔術" },
    warrior: {name:"戦士", hp:48, atk:14, def:9, spd:6, face:"gald", skills:["cleave","brace","counter"], tier:1, specialty:"戦斧での重打" },
    fighter: {name:"格闘家", hp:40, atk:11, def:7, spd:12, face:"mina", skills:["strike","footwork","focus"], tier:1, specialty:"連撃と身のこなし" },
    bard: {name:"楽士", hp:32, atk:7, def:6, spd:11, face:"shion", skills:["song","aid","focus"], tier:1, specialty:"演奏による行動支援" },
    apothecary: {name:"薬師", hp:34, atk:6, def:7, spd:9, face:"popo", skills:["salve","aid","scout"], tier:1, specialty:"薬による手当て" },
    sage: { name:"賢者", hp:30, atk:11, def:6, spd:9, face:"popo", skills:["flare","prayer"], tier:3, specialty:"攻撃魔術と回復の両立", family:"mage", from:["wizard","cleric","alchemist"] },
    fencer: { name:"フェンサー", hp:42, atk:14, def:8, spd:12, face:"mina", skills:["lunge","footwork"], tier:2, specialty:"細剣による速攻", family:"sword", from:["sword"] },
    knight: { name:"ナイト", hp:60, atk:9, def:16, spd:5, face:"gald", skills:["bastion","bash"], tier:2, specialty:"盾での持久戦", family:"warrior", from:["sword","warrior","guard"] },
    cleric: { name:"回復術師", hp:32, atk:6, def:7, spd:9, face:"popo", skills:["prayer","ward"], tier:2, specialty:"祈りによる回復", family:"healer", from:["healer","apothecary"] },
    swordmaster: { name:"剣豪", hp:46, atk:18, def:9, spd:15, face:"shusai", skills:["iai","parry"] },
    princess: { name:"姫騎士", hp:58, atk:11, def:18, spd:8, face:"yuria", skills:["royalWard","aid"] },
    exorcist: { name:"退魔忍", hp:38, atk:11, def:7, spd:17, spirit:20, curseWard:true, face:"riina", skills:["sealStrike","footwork","ward"] },
    miko: { name:"巫女", hp:32, atk:6, def:7, spd:9, magic:17, spirit:22, purifies:true, face:"yukina", skills:["shrinePrayer","ward","ember"] },
    overlord: { name:"覇王", hp:56, atk:19, def:12, spd:7, face:"jobava", skills:["warCry","cleave","brace"] },
    salaryman: { name:"サラリーマン", hp:43, atk:9, def:9, spd:10, dex:16, face:"tanaka", skills:["appraise","aid","focus"] },
    idol: { name:"アイドル", hp:33, atk:7, def:6, spd:14, spirit:16, face:"shiina", skills:["encore","song","footwork"] },
    chef: { name:"料理人", hp:42, atk:10, def:8, spd:8, dex:14, face:"goto", skills:["hotSoup","cleave","salve"] },
    dancer: { name:"踊り子", hp:35, atk:8, def:6, spd:18, dex:17, face:"meniya", family:"fighter", skills:["fanFeint","circleDance","footwork"] },
    thief: {name:"盗賊", hp:30, atk:10, def:5, spd:14, face:"shion", skills:["scout","hide","slash"], detect:true, tier:1, specialty:"罠の感知と先手" },
    druid: {name:"ドルイド", hp:32, atk:7, def:7, spd:9, face:"popo", skills:["renew","ward","focus"], detect:true, tier:2, specialty:"自然の加護と罠の感知", family:"healer", from:["healer","mage"] },
    beastmaster: {name:"獣使い", hp:38, atk:10, def:8, spd:10, face:"gald", skills:["scout","aim","rally"], detect:true, tier:2, specialty:"獣との連携と罠の感知", family:"hunter", from:["hunter"] },
    ranger: { name:"レンジャー", hp:36, atk:12, def:7, spd:14, face:"shion", skills:["volley","wind"], forage:true, tier:2, specialty:"弓の連射と採集", family:"hunter", from:["hunter","thief"] },
    berserker: {name:"狂戦士", tier:2, from:["warrior","fighter"], family:"warrior", specialty:"大戦斧の一撃",
      hp:54, atk:17, def:7, spd:8, face:"gald", skills:["fury","cleave"]},
    assassin: {name:"アサシン", tier:2, from:["thief"], family:"thief", specialty:"短剣での先制攻撃",
      hp:34, atk:13, def:6, spd:17, face:"shion", skills:["ambush","hide"], dex:13},
    wizard: {name:"魔法使い", tier:2, from:["mage"], family:"mage", specialty:"魔導書による火炎術",
      hp:30, atk:10, def:5, spd:9, face:"popo", skills:["flare","focus"], magic:14, spirit:18},
    monk: {name:"モンク", tier:2, from:["fighter"], family:"fighter", specialty:"手甲での連撃",
      hp:44, atk:13, def:9, spd:13, face:"mina", skills:["palm","footwork"]},
    minstrel: {name:"吟遊詩人", tier:2, from:["bard"], family:"bard", specialty:"竪琴による行動支援",
      hp:36, atk:8, def:7, spd:13, face:"shion", skills:["ballad","song"], spirit:17},
    alchemist: {name:"錬金術師", tier:2, from:["apothecary"], family:"apothecary", specialty:"薬液での治療",
      hp:36, atk:8, def:8, spd:10, face:"popo", skills:["elixir","salve"], magic:12, dex:12},
    paladin: {name:"聖騎士", tier:3, from:["knight"], family:"warrior", specialty:"大盾での防御と回復",
      hp:64, atk:13, def:19, spd:7, face:"gald", skills:["aegis","prayer"], spirit:16},
    darkKnight: {name:"暗黒騎士", tier:3, from:["berserker","knight"], family:"warrior", specialty:"重装での両手剣攻撃",
      hp:58, atk:19, def:13, spd:8, face:"gald", skills:["darkBlade","bastion"]},
    executioner: {name:"執行者", tier:3, from:["assassin","berserker"], family:"warrior", specialty:"大鎌による強打",
      hp:47, atk:20, def:9, spd:12, face:"gald", skills:["reap","counter"]},
    saint: {name:"聖者", tier:3, from:["cleric"], family:"healer", specialty:"聖杖での回復と守護",
      hp:38, atk:7, def:10, spd:10, face:"popo", skills:["benediction","ward"], magic:18, spirit:22, names:{female:"聖女",male:"聖人"}},
    samurai: {name:"侍", tier:3, from:["fencer","monk"], family:"sword", specialty:"刀による居合",
      hp:48, atk:17, def:10, spd:15, face:"mina", skills:["drawCut","parry"]},
    ninja: {name:"忍者", tier:3, from:["assassin"], family:"thief", specialty:"暗器による速攻",
      hp:39, atk:15, def:8, spd:20, face:"shion", skills:["shuriken","hide"], dex:17},
    archmage: {name:"大魔導師", tier:3, from:["wizard"], family:"mage", specialty:"宝珠による攻撃魔術",
      hp:34, atk:13, def:6, spd:10, face:"popo", skills:["starfire","flare"], magic:20, spirit:20},
    summoner: {name:"召喚士", tier:3, from:["druid","beastmaster"], family:"mage", specialty:"召喚獣による攻守",
      hp:40, atk:11, def:9, spd:11, face:"popo", skills:["spiritFang","ward"], magic:16, spirit:18},
    fistSaint: {name:"拳聖", tier:3, from:["monk"], family:"fighter", specialty:"鉄甲による連撃",
      hp:49, atk:17, def:11, spd:16, face:"mina", skills:["ironFist","palm"]},
    bowSaint: {name:"弓聖", tier:3, from:["ranger"], family:"hunter", specialty:"大弓での精密射撃",
      hp:41, atk:15, def:8, spd:16, face:"shion", skills:["piercingArrow","volley"], dex:18, forage:true},
    diva: {name:"楽聖", tier:3, from:["minstrel"], family:"bard", specialty:"大竪琴による支援と回復",
      hp:39, atk:9, def:9, spd:15, face:"shion", skills:["hymn","ballad"], spirit:20, names:{female:"歌姫",male:"楽聖"}},
    hero: {name:"勇者", tier:4, from:["paladin"], family:"sword", specialty:"剣と盾での攻防",
      hp:68, atk:20, def:18, spd:13, face:"mina", skills:["heroicBlade","aegis"], otherAdvanced:true},
    demon_lord: {name:"魔王", tier:4, from:["darkKnight","executioner","archmage"], family:"mage", specialty:"魔術と重打",
      hp:58, atk:21, def:13, spd:12, face:"popo", skills:["abyss","darkBlade"], magic:21, spirit:20},
    bladeSaint: {name:"剣聖", tier:4, from:["samurai"], family:"sword", specialty:"大太刀の一閃",
      hp:52, atk:22, def:12, spd:18, face:"mina", skills:["crescent","drawCut"], requires:["fencer"]},
    dragonKnight: {name:"竜騎士", tier:4, from:["paladin"], family:"warrior", specialty:"突撃槍と重装防御",
      hp:65, atk:20, def:17, spd:12, face:"gald", skills:["skyLance","bastion"], requires:["beastmaster"]},
    greatSage: {name:"大賢者", tier:4, from:["sage","archmage"], family:"mage", specialty:"攻撃魔術と大回復",
      hp:42, atk:15, def:10, spd:13, face:"popo", skills:["astralLight","benediction"], magic:23, spirit:24, requires:["sage","archmage"]},
    spirit_lord: {name:"精霊王", tier:4, from:["summoner"], family:"healer", specialty:"精霊の守護と召喚",
      hp:46, atk:13, def:12, spd:15, face:"popo", skills:["spiritVeil","spiritFang"], magic:20, spirit:24, requires:["druid"], names:{female:"精霊女王",male:"精霊王"}},
    divineBow: {name:"神弓", tier:4, from:["bowSaint"], family:"hunter", specialty:"翼弓での遠距離攻撃",
      hp:46, atk:18, def:10, spd:19, face:"shion", skills:["skyArrow","wind"], dex:23, forage:true},
    conqueror: {name:"覇王", tier:4, from:["fistSaint"], family:"fighter", specialty:"闘気を込めた拳撃",
      hp:58, atk:22, def:14, spd:17, face:"mina", skills:["sovereignFist","ironFist"]},
    savior: {name:"救世主", tier:4, from:["saint","diva"], family:"healer", specialty:"聖鐘による回復と加護",
      hp:46, atk:10, def:12, spd:15, face:"popo", skills:["salvation","hymn"], magic:21, spirit:24},
    magatsu: {name:"禍津刀神", tier:4, from:["samurai"], family:"sword", specialty:"刀と采配による先陣指揮",
      hp:56, atk:20, def:15, spd:16, face:"mina", skills:["warBanner","drawCut"]},
    agito: {name:"アギト", tier:4, from:["ninja"], family:"thief", specialty:"暗器と分身による奇襲",
      hp:44, atk:19, def:9, spd:24, face:"shion", skills:["shadowFang","shuriken"], dex:22}
  };
  const regularJobs = ["sword","guard","healer","hunter","mage","thief","druid","beastmaster"];
  const startingJobs = ["sword","warrior","thief","healer","mage","fighter","hunter","bard","apothecary"];
  const tierNames = ["従来職","下位職","中級職","上級職","レジェンド職"];
  const tierLevels = [1,1,2,5,10];
  const treeJobs = Object.keys(jobs).filter(id => jobs[id].tier > 0);
  const variantJobs = treeJobs;
  const jobName = (id,sex) => jobs[id].names?.[sex] || jobs[id].name;
  // Before branching, the Academy offered just these five advanced courses.
  const academyCourses = {sword:"fencer",guard:"knight",healer:"cleric",hunter:"ranger",mage:"sage"};
  const hairColors = {gold:"金", silver:"銀", black:"黒", brown:"茶"};
  function variantJob(job) {
    // The legacy shield bearer shares the sword-and-shield knight artwork.
    return job === "guard" ? "knight" : variantJobs.includes(job) ? job : undefined;
  }
  const hairKeys = Object.keys(hairColors);
  function hasSignatureArt(id) {
    return ["mina","gald","popo","shion"].includes(id) || Object.hasOwn(uniqueGuests,id);
  }
  function artAppearance(p) {
    const serial = /^(?:guest|child)-(\d+)$/.exec(p.id);
    const index = serial ? Number(serial[1]) : 0;
    const female = serial ? index % 2 === 1 : ["mina","yuria","riina","yukina","shiina","meniya","custom"].includes(p.id);
    const defaultSex = female ? "female" : "male";
    const sex = ["female","male"].includes(p.sex) ? p.sex : defaultSex;
    // Rotate the four colors across pairs and across repeats of the eight guest jobs.
    const colorIndex = (Math.floor(index/2) + Math.floor(index/8)) % hairKeys.length;
    const hair = Object.hasOwn(hairColors,p.hair) ? p.hair : hairKeys[colorIndex];
    return {sex,hair};
  }
  function restoreAppearance(p) {
    const {sex,hair} = artAppearance(p);
    // Custom characters can keep an unspecified sex while using the default artwork.
    if (p.id !== "custom" || p.sex !== "unspecified") p.sex = sex;
    if (!hasSignatureArt(p.id)) p.hair = hair;
  }
  function characterArt(p) {
    if (hasSignatureArt(p.id)) return {stack:p.id, portrait:p.id};
    const {sex,hair} = artAppearance(p);
    const stack = [variantJob(p.job),sex,hair].join("_");
    return {stack, portrait:"portrait_"+stack};
  }
  const abilities = {
    cleave: {name:"斧の一撃", atk:4}, strike: {name:"連拳", atk:3},
    song: {name:"行進の調べ", spd:3}, salve: {name:"軟膏手当", heal:6},
    ember: {name:"火の矢", atk:3}, flare: {name:"火炎術", atk:5},
    rally: {name:"切り返し", atk:4, round:2}, slash: {name:"踏み込み斬り", atk:2},
    brace: {name:"踏ん張り", def:8, round:2}, shield: {name:"盾構え", def:4},
    renew: {name:"癒しの余韻", heal:8, round:2}, aid: {name:"応急手当", heal:4},
    scout: {name:"先読み", spd:2}, aim: {name:"狙い撃ち", atk:3},
    parry: {name:"受け流し", def:4}, counter: {name:"反撃の構え", atk:5, round:2},
    focus: {name:"精神統一", spd:3}, hide: {name:"身隠し", def:4},
    lunge: {name:"鋭い突き", atk:4}, footwork: {name:"軽業", spd:4},
    bastion: {name:"鉄壁", def:8}, bash: {name:"盾打ち", atk:4},
    prayer: {name:"癒しの祈り", heal:8}, ward: {name:"護身結界", def:6},
    iai: {name:"燕返し", atk:8}, royalWard: {name:"白百合の守護", def:12},
    sealStrike: {name:"破邪の印", atk:4},
    shrinePrayer: {name:"鈴の祈り", heal:9},
    warCry: {name:"覇王の号令", spd:5}, appraise: {name:"弱点の見積もり", atk:3},
    encore: {name:"とっておきの応援歌", def:7}, hotSoup: {name:"まかないスープ", heal:7},
    fanFeint: {name:"霞扇の舞", atk:2, feint:4}, circleDance: {name:"誘いの輪舞", spd:5},
    fury: {name:"激昂斬", atk:5},
    ambush: {name:"影突き", atk:5},
    palm: {name:"双掌打", atk:5},
    ballad: {name:"旅人のバラード", spd:5},
    elixir: {name:"練薬手当", heal:8},
    aegis: {name:"聖盾の誓い", def:10},
    darkBlade: {name:"暗黒斬", atk:7},
    reap: {name:"断罪の大鎌", atk:7},
    benediction: {name:"祝福の祈り", heal:10},
    drawCut: {name:"抜刀一閃", atk:7},
    shuriken: {name:"手裏剣", atk:5},
    starfire: {name:"星炎術", atk:7},
    spiritFang: {name:"召喚獣の牙", atk:6},
    ironFist: {name:"金剛拳", atk:7},
    piercingArrow: {name:"貫きの矢", atk:6},
    hymn: {name:"聖歌", heal:9},
    heroicBlade: {name:"勇気の剣", atk:9},
    abyss: {name:"深淵の炎", atk:8},
    crescent: {name:"月輪斬", atk:10},
    skyLance: {name:"飛竜突き", atk:9},
    astralLight: {name:"星界の光", atk:8},
    spiritVeil: {name:"精霊の帳", def:11},
    skyArrow: {name:"天翔の矢", atk:8},
    sovereignFist: {name:"覇王拳", atk:10},
    salvation: {name:"救済の鐘", heal:12},
    warBanner: {name:"采配の風", spd:8},
    shadowFang: {name:"影牙", atk:8},
    volley: {name:"連射", atk:5}, wind: {name:"風読み", spd:5}
  };
  const skillLimit = 3, promotionLevel = tierLevels[2], resetCost = 30;
  const statGains = {hp:4, atk:1, def:1, spd:1};
  // Birthdays and workshop practice use the original 52-position calendar.
  const calendarUnits = 52, weeksPerYear = 4, yearLengths = [1,4,13,52];
  const newCalendar = length => ({length, anchorWeek:1, anchorDate:1});
  function calendarDate(s, week = s.week) {
    const c = s.calendar;
    return c.anchorDate + (week-c.anchorWeek)*(calendarUnits/c.length);
  }
  function setYearLength(s,length) {
    check(yearLengths.includes(length),"1年の長さを選んでください。");
    s.calendar = {length, anchorWeek:s.week, anchorDate:calendarDate(s)};
  }
  function anniversaryPassed(s,anniversary) {
    const yearAt = week => Math.floor((calendarDate(s,week)-anniversary)/calendarUnits);
    return yearAt(s.week) > yearAt(s.week-1);
  }
  // Growth multiplies level gains. Inborn bonuses also apply outside a favored job.
  const species = {
    human:{name:"人間", adult:18, lifespan:90, decline:55, annualLoss:2, trainingYears:9, learning:1,
      growth:{hp:1,atk:1,def:1,spd:1,magic:1,spirit:1,dex:1}, innate:{}, favored:[], description:"どの能力も均等に伸びる。"},
    elf:{name:"エルフ", adult:25, lifespan:700, decline:null, annualLoss:0, trainingYears:32, learning:.96,
      growth:{hp:.85,atk:.8,def:.85,spd:1.2,magic:1.5,spirit:1.5,dex:1.4}, innate:{spd:2,magic:3,spirit:3,dex:3,resist:2},
      favored:["mage","sage","healer","cleric","hunter","ranger","wizard","archmage","greatSage","saint","savior","bowSaint","divineBow","summoner","spirit_lord"], description:"魔力・精神・器用が伸びる。どの職でも俊足で、詠唱攻撃に耐性がある。"},
    dwarf:{name:"ドワーフ", adult:22, lifespan:240, decline:145, annualLoss:1, trainingYears:17, learning:.95,
      growth:{hp:1.4,atk:1.35,def:1.3,spd:.85,magic:.8,spirit:1,dex:1}, innate:{hp:3,atk:1,def:1},
      favored:["guard","knight","sword","fencer","warrior","berserker","paladin","darkKnight","dragonKnight","hero"], description:"力と体力に優れ、守りが堅い。老年期の衰えは緩やか。"},
    halfling:{name:"小人族", adult:16, lifespan:65, decline:38, annualLoss:3, trainingYears:6, learning:1.08,
      growth:{hp:.9,atk:.9,def:.9,spd:1.4,magic:1,spirit:1,dex:1.5}, innate:{spd:1,dex:3},
      favored:["hunter","ranger","fencer","thief","assassin","ninja","agito","bowSaint","divineBow"], description:"足が速く手先が器用。若いうちに伸び、早く老年期を迎える。"}
  };
  const raceOf = p => species[p.species] || species.human;
  const ageYears = week => Math.floor((week-1)/calendarUnits);
  const weekOfYear = week => 1 + (week-1)%calendarUnits;
  function growthRate(p) {
    const r = raceOf(p);
    const years = Math.max(0,p.age-r.adult-3);
    const ageFactor = Math.max(.3,1-years/(r.lifespan-r.adult));
    const familyBonus = p.jobAffinity && familyJob(p) === p.jobAffinity ? 1.05 : 1;
    return ageFactor * r.learning * familyBonus * (r.favored.includes(p.job) ? 1.15 : 1);
  }
  // Sorted parent keys keep inheritance independent of parent order.
  const mixedSpecies = {"elf|human":["elf","human"], "dwarf|human":["dwarf","human"]};
  function inheritSpecies(a,b) {
    const pair = [a,b].sort();
    const options = mixedSpecies[pair.join("|")] || pair;
    return options[Math.floor(Math.random()*options.length)];
  }
  const traits = { bold: "大胆", kind: "仲間思い", shy: "臆病", careful: "慎重" };
  const policies = { safe: "安全第一", gather: "素材優先", bold: "大胆に進む" };
  const priorities = {safe:"安全", reward:"報酬", herb:"薬草", ore:"鉱石", depth:"探索の深さ", shortage:"倉庫の不足資源"};
  const departureDelay = 12000, deathLimit = 3, lossPenalty = 15;
  const emblemShapes = { shield:"盾", circle:"円", banner:"旗", hexagon:"六角", diamond:"菱形", laurel:"月桂冠", tower:"塔" };
  const emblemSymbols = {
    leaf:"葉", sword:"剣", star:"星", moon:"月", wing:"翼", key:"鍵", flame:"炎", drop:"水滴",
    bolt:"雷", book:"魔導書", gear:"歯車", crown:"冠", flower:"花", fox:"狐", paw:"獣の足跡", fish:"魚"
  };
  const emblemFrames = { line:"縁取り", plain:"装飾なし", stitches:"点線の縁", sash:"斜め帯" };
  // Limit the encoded image as well as its dimensions so each profile has a predictable save cost.
  const emblemImageLimit = 32 * 1024;
  const validEmblemImage = image => typeof image === "string" && image.length <= emblemImageLimit &&
    /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(image);
  const partySymbols = ["sword", "star", "moon", "wing", "key"];
  const partyColors = ["#45667a", "#905334", "#635480", "#427a71", "#7c6339"];

  // Slot zero belongs to the guild, followed by the numbered expedition parties.
  function profileFor(slot, data) {
    const emblem = data?.emblem;
    const text = (value, fallback) => typeof value === "string" ? value.trim() : fallback;
    const color = (value, fallback) => typeof value === "string" && /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
    const defaultName = slot ? `第${slot}隊` : "木もれびギルド";
    const profile = {
      name: text(data?.name, defaultName) || defaultName,
      emblem: {
        shape: typeof emblem?.shape === "string" && Object.hasOwn(emblemShapes, emblem.shape) ? emblem.shape : "shield",
        symbol: typeof emblem?.symbol === "string" && Object.hasOwn(emblemSymbols, emblem.symbol) ? emblem.symbol : (partySymbols[slot - 1] ?? "leaf"),
        ground: color(emblem?.ground, slot ? partyColors[slot - 1] : "#456449"),
        ink: color(emblem?.ink, "#f4dfa4")
      }
    };
    if (typeof emblem?.frame === "string" && emblem.frame !== "line" && Object.hasOwn(emblemFrames, emblem.frame))
      profile.emblem.frame = emblem.frame;
    if (validEmblemImage(emblem?.image)) {
      profile.emblem.image = emblem.image;
      if (emblem.mode === "upload") profile.emblem.mode = "upload";
    }
    if (!slot) {
      profile.purpose = text(data?.purpose, "木もれびの里の暮らしを守る");
      profile.policy = text(data?.policy, "安全第一");
    }
    return profile;
  }

  function setProfile(s, slot, data) {
    const team = parties(s)[slot - 1];
    check(Number.isInteger(slot) && (slot === 0 || team), "設定する隊を選んでください。");
    check(typeof data?.name === "string" && data.name.trim(), "名前を入力してください。");
    if (!slot && data.tributeRate !== undefined)
      check(validRate(data.tributeRate), `上納率は0〜${maxTributeRate}%の整数で指定してください。`);
    if (slot === 0 && data.rankNames !== undefined) setRankPolicy(s, data.rankNames, data.examFocus, data.examStrictness);
    if (slot === 0) {
      s.guildProfile = profileFor(slot, data);
      s.tributeRate = data.tributeRate ?? s.tributeRate;
    }
    else team.partyProfile = profileFor(slot, data);
  }
  const items = { herb: { name: "薬草", price: 10 }, ore: { name: "鉱石", price: 24 } };
  const landmarks = {
    castle:{name:"お城", effect:"騎士団が街道で自動迎撃。行方不明者の捜索や捕虜の救出に、派遣から1手で到着。"},
    cathedral:{name:"大聖堂", effect:"交戦のたびに守備隊のHPを3回復。消失までの死亡回数が3回から5回に。120 Gで欠損や呪いを完治。精神崩壊の治療と妊娠の療養短縮も可能。"},
    academy:{name:"大図書館・学院", effect:"守備隊の攻撃オーダーの威力＋4。上位職の技を転職前から習得でき、昇級試験の合格率が20ポイント上昇。出発前に古地図で分岐の先を読める。"},
    observatory:{name:"天文台", effect:"防衛施設の射程＋40。襲撃を前週から観測し、進路・敵数・ヌシの有無を特定。吉の週には宝箱から鉱石を追加回収。どの職業でも罠を感知できる。"},
    manufactory:{name:"大工房", effect:"各施設に襲撃ごと1回、耐久8の応急修理。営業中の全工房に毎週1点の技術経験。注文品の品質と主効果が2段階上がり、義肢の補正も向上。"},
    memorial:{name:"英雄廟", effect:"守備隊の攻撃威力＋3。消失時の信用減点を15から5に軽減。毎週、所属全員の士気＋6。引退者の歩みを顕彰する。"},
    baths:{name:"大浴場・温泉", effect:"守備隊の被ダメージを2軽減し、術の消費MPを半減。町での休息・休暇のHP・MP回復率＋35ポイント、士気＋8。湯治で怪我の療養が毎週さらに1週進む。"},
    exchange:{name:"交易会館", effect:"広場に傭兵を派遣し、被害時に修理専用資金72 Gを支給。素材の売値が25％上昇、素材込み注文の仕入れが25％引き。毎週の交易収入24 G、一般冒険者の来訪枠＋3。"}
  };
  const landmarkPrice = s => s.town.landmark ? 5400 : 3600;
  function buildLandmark(s,kind) {
    check(!s.raids.active,"丘の建築は襲撃が終わってから行います。");
    check(Object.hasOwn(landmarks,kind) && kind !== s.town.landmark,"丘に建てる別の建造物を選んでください。");
    spend(s,null,landmarkPrice(s));
    s.town.landmark = kind;
    if (kind === "observatory") {
      if (s.raids.warning) s.raids.warning.observed = true;
      else forecastIfDue(s);
    }
  }
  const deathThreshold = s => deathLimit + (s.town.landmark === "cathedral" ? 2 : 0);
  const salePrice = (s,key) => Math.floor(items[key].price * (s.town.landmark === "exchange" ? 1.25 : 1));
  const craftSupport = s => s.town.landmark === "manufactory" ? 2 : 0;
  const debuffs = {
    arm:{name:"腕の欠損", axes:["atk","dex"], limb:"義手"},
    leg:{name:"脚の欠損", axes:["atk","spd"], limb:"義足"},
    eye:{name:"目の欠損", axes:["dex","def"], limb:"義眼"},
    curse:{name:"封印の呪い", axes:["magic","spirit"]},
    burden:{name:"鈍重の呪い", axes:["spd","dex"]},
    breakdown:{name:"精神崩壊", axes:["spirit","magic"], treatmentWeeks:4},
    pregnancy:{name:"妊娠", axes:[], duration:12, treatmentWeeks:4}
  };
  const cureCost = 120, limbCost = 25;
  const prosthesisQuality = s => {
    const shop = s.town.workshops.hall;
    return shop.level + craftBonus(shop) + craftSupport(s);
  };
  function prosthesisBonus(s) {
    const smith = s.town.workshops.hall;
    return Math.min(80,5 + 10*(prosthesisQuality(s)-1) + 5*(smith.level-1) + 6*smith.skills.length);
  }
  function treatDebuff(s,id,kind,prosthesis = false) {
    const p = trainingMember(s,id);
    check(Object.hasOwn(debuffs,kind) && Object.hasOwn(p.debuffs,kind),"治療する症状を選んでください。");
    if (prosthesis) {
      const smith = workshop(s,"hall");
      const bonus = prosthesisBonus(s);
      check(debuffs[kind].limb && bonus > p.debuffs[kind],"今の工房ではこれ以上の義肢を作れません。");
      spend(s,null,limbCost);
      p.debuffs[kind] = bonus;
      train(smith,1);
      record(p,s.week,debuffs[kind].limb+"を装着。補正＋"+bonus+"％。");
    } else {
      check(s.town.landmark === "cathedral","治療には大聖堂が必要です。");
      const weeks = debuffs[kind].treatmentWeeks;
      check(!weeks || !p.treatment[kind],"すでに治療を受けています。");
      spend(s,null,cureCost);
      if (weeks) {
        p.treatment[kind] = kind === "pregnancy" ? p.recovery[kind] - debuffs[kind].duration + weeks : s.week + weeks;
        p.recovery[kind] = p.treatment[kind];
        record(p,s.week,"大聖堂で"+debuffs[kind].name+"の治療を開始。");
        finishRecovery(p,s.week);
      } else {
        delete p.debuffs[kind];
        record(p,s.week,"大聖堂で"+debuffs[kind].name+"が完治。");
      }
    }
  }
  function finishRecovery(p,week) {
    for (const [kind,due] of Object.entries(p.recovery || {})) {
      if (week < due) continue;
      delete p.recovery[kind];
      delete p.treatment[kind];
      delete p.debuffs[kind];
      record(p,week,debuffs[kind].name+"の療養を終えた。");
    }
  }

  // Parcel edges are surveyed in ref-land-empty.png coordinates; both maps use them.
  // size controls farm prices and yields; radius and pairCenters position the artwork.
  const plots = [
    { id: "orchard", name: "果樹の丘", size: 4, center:[430,165], pairCenters:[[415,169],[467,145]], radius:49, edge:[
      [349,175],[355,153],[384,141],[427,132],[467,120],[497,133],[519,145],
      [518,153],[505,165],[497,180],[496,195],[450,197],[415,194],[397,185],[375,178]] },
    { id: "birch", name: "白樺の丘", size: 3, center:[243,285], pairCenters:[[243,285],[311,217]], radius:31, edge:[
      [183,307],[201,278],[222,251],[249,225],[282,206],[313,191],[338,185],
      [364,185],[392,193],[398,198],[385,207],[354,222],[323,236],[301,253],
      [284,273],[272,294],[259,307],[239,311],[188,311]] },
    { id: "dawn", name: "朝日の丘", size: 3, center:[324,348], pairCenters:[[324,348],[360,262]], radius:53, edge:[
      [264,379],[260,360],[261,334],[269,313],[283,296],[299,266],[311,253],
      [339,236],[358,230],[378,240],[414,253],[424,260],[399,271],[379,284],
      [365,301],[360,315],[362,328],[372,344],[392,358],[378,364],[293,385],[275,390]] },
    { id: "wind", name: "風見の丘", size: 4, center:[650,258], pairCenters:[[628,241],[716,258]], radius:58, edge:[
      [542,214],[563,208],[589,207],[625,210],[664,216],[694,220],[725,230],
      [759,245],[789,260],[797,266],[752,278],[716,288],[680,293],[652,295],
      [622,288],[600,276],[584,260],[565,237]] },
    { id: "west", name: "西の街道", size: 3, center:[209,362], radius:33, edge:[
      [177,320],[229,321],[247,320],[249,330],[245,351],[248,374],[258,390],
      [245,398],[215,408],[186,414],[177,400],[169,378],[169,351],[171,333]] },
    { id: "east", name: "東の街道", size: 3, center:[1136,372], pairCenters:[[1136,372],[1054,340]], radius:67, edge:[
      [992,289],[1008,282],[1032,292],[1065,305],[1116,323],[1160,338],
      [1196,355],[1224,375],[1241,398],[1245,420],[1241,440],[1229,456],
      [1204,473],[1175,459],[1139,436],[1102,411],[1067,391],[1026,367],
      [986,345],[962,332],[950,323],[957,308],[975,302]] },
    { id: "brook", name: "小川のほとり", size: 5, center:[758,385], pairCenters:[[743,346],[843,410]], radius:69, edge:[
      [670,387],[663,371],[663,352],[670,334],[687,319],[716,310],[746,303],
      [771,316],[803,336],[838,356],[870,374],[901,394],[932,417],[960,434],
      [977,453],[942,446],[916,442],[883,443],[840,449],[806,453],[791,451],
      [777,437],[760,426],[737,416],[707,405],[684,400]] },
    { id: "square", name: "広場の脇", size: 1, center:[405,416], pairCenters:[[353,405],[443,437]], radius:42, edge:[
      [294,399],[339,386],[386,375],[410,371],[428,375],[432,393],[444,411],
      [463,425],[495,438],[502,445],[495,458],[462,459],[423,459],[393,454],
      [366,442],[339,423],[313,407]] },
    { id: "linden", name: "菩提樹通り", size: 3, center:[504,281], pairCenters:[[504,281],[444,304]], radius:48, edge:[
      [377,303],[388,287],[413,275],[440,263],[483,250],[525,240],[540,238],
      [557,255],[574,276],[591,290],[568,297],[533,304],[495,314],[471,324],
      [450,339],[435,353],[414,356],[397,348],[382,335],[374,320]] },
    { id: "mill", name: "風車通り", size: 4, center:[919,498], pairCenters:[[888,490],[977,524]], radius:68, edge:[
      [801,466],[835,461],[875,455],[914,454],[946,458],[983,469],[1010,478],
      [1030,492],[1044,509],[1049,529],[1042,541],[1024,551],[999,558],[973,560],
      [950,548],[927,537],[898,528],[858,517],[819,510],[794,506],[798,491]] },
    { id: "clover", name: "クローバー平原", size: 5, center:[385,505], pairCenters:[[282,453],[400,508]], radius:70, edge:[
      [200,431],[215,420],[245,411],[272,404],[294,411],[327,430],[353,451],
      [377,464],[400,471],[435,472],[494,470],[495,485],[500,503],[474,513],
      [442,525],[414,538],[385,555],[366,561],[346,558],[308,540],[276,518],
      [244,494],[222,473],[208,453]] },
    { id: "south", name: "南門前", size: 2, center:[523,568], pairCenters:[[480,559],[558,587]], radius:64, edge:[
      [402,574],[415,558],[442,541],[480,526],[510,518],[529,525],[552,536],
      [584,546],[606,555],[619,569],[625,590],[624,609],[617,622],[600,625],
      [560,621],[515,612],[470,600],[428,585]] },
    { id: "sunny", name: "ひなた原", size: 4, center:[804,578], pairCenters:[[751,593],[869,574]], radius:75, edge:[
      [675,607],[674,582],[682,566],[694,556],[722,547],[749,537],[777,522],
      [800,520],[842,528],[881,539],[916,551],[939,565],[949,577],[943,586],
      [921,599],[891,611],[855,621],[815,628],[772,632],[721,631],[690,624]] }
  ];
  // The watercolor survey ends at the original thirteen parcels.
  const outerPlots = [
    {id:"westPass", name:"西の切通し", size:3, road:"west", center:[-210,313], radius:38},
    {id:"westBend", name:"榛の曲がり角", size:4, road:"west", center:[-50,450], radius:49},
    {id:"eastRidge", name:"東の岩狭間", size:3, road:"east", center:[1530,280], radius:43},
    {id:"eastTurn", name:"峠下の曲がり角", size:3, road:"east", center:[1415,408], radius:44},
    {id:"upperBridge", name:"上流の橋詰", size:3, road:"north", center:[928,-26], radius:44},
    {id:"northSaddle", name:"北の鞍部", size:4, road:"north", center:[468,12], radius:50},
    {id:"reedBank", name:"葦原の河岸段丘", size:3, road:"riverside", center:[1202,742], radius:42},
    {id:"riverTurn", name:"川沿いの折返し", size:3, road:"riverside", center:[1008,693], radius:40},
    {id:"southRise", name:"南の見晴らし台", size:3, road:"south", center:[510,851], radius:43},
    {id:"southFork", name:"南門の坂下", size:4, road:"south", center:[644,751], radius:48}
  ];
  const territoryPlots = [...plots,...outerPlots];
  const defenseSpots = [
    ["westGate","西の木戸","west",-288,294], ["westNarrows","西の隘路","west",-103,379],
    ["eastGate","東の木戸","east",1660,247], ["eastNarrows","岩峡の出口","east",1483,348],
    ["northGate","北の橋頭","north",984,-90], ["northNarrows","鞍部の関","north",605,-45],
    ["riverGate","河岸の木戸","riverside",1250,805], ["riverNarrows","浅瀬の関","riverside",1084,730],
    ["southGate","南の木戸","south",449,894], ["southNarrows","坂道の関","south",566,782]
  ].map(([id,name,road,x,y])=>({id,name,road,center:[x,y],radius:12,size:1,defenseOnly:true}));
  for (const plot of [...outerPlots,...defenseSpots]) {
    const [x,y] = plot.center;
    plot.edge = [[-1,-.22],[-.48,-.56],[.50,-.56],[1,-.22],[1,.22],
      [.48,.56],[-.50,.56],[-1,.22]].map(([u,v])=>[x+plot.radius*u,y+plot.radius*v]);
  }
  const allPlots = [...territoryPlots,...defenseSpots];
  // Original pad geometry is also used for defense range and pointer picking.
  const twinPads = {
    orchard:[[390,160],[474,161],31], wind:[[599,233],[723,258],33],
    brook:[[720,352],[848,406],43], mill:[[850,484],[983,512],42],
    clover:[[273,456],[391,505],45], sunny:[[737,588],[866,573],44]
  };
  function pairedPads(plot) {
    const [x,y] = plot.center, r = plot.radius;
    if (plot.road) return [[x-r*.54,y],[x+r*.54,y],r*.4];
    return twinPads[plot.id];
  }
  function defenseCenter(site,built) {
    const plot = plotForSite(site);
    if (plot.sites.length === 1 || !built[plot.sites[1]]) return plot.center;
    return (pairedPads(plot) || plot.pairCenters)[plot.sites.indexOf(site)];
  }
  // 8,000 map pixels² keeps the smallest previously expandable meadow (orchard).
  const twoSiteArea = 8000;
  const sitePlots = new Map();
  for (const plot of allPlots) {
    let twiceArea = 0;
    for (let i=0,j=plot.edge.length-1; i<plot.edge.length; j=i++) {
      const [x,y] = plot.edge[j], [a,b] = plot.edge[i];
      twiceArea += x*b-a*y;
    }
    plot.area = Math.abs(twiceArea)/2;
    // Older saves could use a second key on any 4×4 or larger farm plot.
    plot.sites = plot.area >= twoSiteArea || plot.size >= 4 ? [plot.id,plot.id+"-2"] : [plot.id];
    for (const site of plot.sites) sitePlots.set(site,plot);
  }
  function plotCapacity(plot,built) {
    return plot.area >= twoSiteArea || (plot.sites.length === 2 && built[plot.sites[1]]) ? 2 : 1;
  }
  const plotForSite = site => sitePlots.get(site);
  const buildings = {
    forge:  { name: "鍛冶屋", group: "生産・生活", cost: 100, ore:1 },
    inn:    { name: "宿屋", group: "生産・生活", cost: 90, income:9, recovery:5 },
    tavern: { name: "酒場", group: "生産・生活", cost: 65, income:6, morale:10 },
    shop:   { name: "商店", group: "生産・生活", cost: 75, income:8 },
    school: { name: "訓練所", group: "生産・生活", cost: 80, strength:1, experience:2 },
    bow:    { name: "バリスタ台", group: "防衛", cost: 1800, defense:6 },
    watch:  { name: "見張り塔", group: "防衛", cost: 1200, defense:3 },
    magic:  { name: "魔法塔", group: "防衛", cost: 2200, defense:10 },
    wall:   { name: "バリケード", group: "防衛", cost: 900, defense:4 },
    farm:   { name: "畑", group: "畑", cost: 8, perTile: true, food:1 }
  };
  const commercialBuildings = {
    florist:   {name:"花屋", cost:160, appearance:"florist", townSatisfaction:1, attraction:2},
    cafe:      {name:"喫茶店", cost:220, appearance:"cafe", townSatisfaction:2, recovery:6},
    boutique:  {name:"洋服屋", cost:280, appearance:"boutique", boutiques:1},
    souvenir:  {name:"土産物屋", cost:320, appearance:"souvenir", attraction:1, souvenirSpend:6},
    guide:     {name:"観光案内所", cost:450, appearance:"guide", attraction:10},
    market:    {name:"市場", cost:550, appearance:"market", marketStalls:1},
    spaInn:    {name:"温泉宿", cost:780, appearance:"spaInn", attraction:15, recovery:8},
    theater:   {name:"劇場", cost:960, appearance:"theater", theaters:1, townSatisfaction:3}
  };
  for (const facility of Object.values(commercialBuildings)) facility.group = "商業施設";
  const buildingCatalog = {...buildings,...commercialBuildings};
  // Each workshop owns its specialty and progress. Buildings keep their original
  // save keys, prices and weekly yields, including older general stores and taverns.
  const shopTypes = {
    forge: {
      name:"鍛冶屋", artisan:"トト", building:"forge", material:"ore", slot:"weapon",
      lines:["火の色、ちゃんと見ててね！","刃先まで、いい色に焼けたよ！","きみに合う一本を打つよ！"],
      recipes:[
        {id:"knife", name:"旅の小刀", cost:1, effects:{atk:2}},
        {id:"blade", name:"鍛鋼の武器", level:2, cost:2, effects:{atk:4}},
        {id:"sabre", name:"街道の長剣", skill:"sword", cost:2, effects:{atk:3, spd:1}},
        {id:"hatchet", name:"山越えの戦斧", skill:"axe", cost:2, effects:{atk:5, spd:-1}}
      ],
      skills:[
        {id:"sword", name:"剣づくり", finish:"剣仕立て", effects:{spd:2}},
        {id:"light", parent:"sword", name:"薄刃研ぎ", finish:"軽量剣仕立て", effects:{spd:4, atk:1}},
        {id:"axe", name:"斧づくり", finish:"斧仕立て", effects:{atk:2}},
        {id:"cleaver", parent:"axe", name:"割鉄打ち", finish:"重斧仕立て", effects:{atk:5, spd:-1}}
      ]
    },
    armor: {
      name:"防具屋", artisan:"ベルタ", building:"shop", material:"ore", slot:"armor",
      lines:["まずは体に合う寸法を取ろうか。","留め金までぴたりと揃ったね。","ひと山越えても肩が凝らないよ。"],
      recipes:[
        {id:"vest", name:"旅の胴衣", cost:1, effects:{def:2}},
        {id:"coat", name:"裏打ちの外套", level:2, cost:2, effects:{def:4}},
        {id:"mail", name:"守衛の板金鎧", skill:"plate", cost:2, effects:{def:5, spd:-1}},
        {id:"jacket", name:"斥候の革鎧", skill:"leather", cost:2, effects:{spd:3, def:1}}
      ],
      skills:[
        {id:"plate", name:"重装", finish:"鋼板張り", effects:{def:3, spd:-1}},
        {id:"rivet", parent:"plate", name:"重ね鋲", finish:"二重鋼板", effects:{def:5, hp:3, spd:-1}},
        {id:"leather", name:"軽装", finish:"革合わせ", effects:{spd:2}},
        {id:"weave", parent:"leather", name:"細糸編み", finish:"風通し編み", effects:{spd:3, def:2}}
      ]
    },
    alchemy: {
      name:"錬金術師", artisan:"リゼ", building:"shop", material:"herb",
      lines:["薬草を一葉ずつ量りましょう。","一滴で色が変わりますよ。","蒸留を重ねて、澄んだお薬になりました。"],
      recipes:[
        {id:"vial", name:"薬草の小瓶", cost:2, effects:{medicine:1}},
        {id:"distill", name:"蒸留薬の組", level:2, cost:3, effects:{medicine:2}},
        {id:"balm", name:"携帯救急箱", skill:"remedy", cost:3, effects:{medicine:3}},
        {id:"elixir", name:"強壮エキス", skill:"boost", cost:2, effects:{tonic:1}},
        {id:"bomb", name:"火花玉", skill:"blast", cost:2, effects:{spark:1}}
      ],
      skills:[
        {id:"remedy", name:"回復薬学", finish:"回復処方", effects:{medicine:1}},
        {id:"extract", parent:"remedy", name:"精密抽出", finish:"濃縮処方", effects:{medicine:2}},
        {id:"boost", name:"強化薬学", finish:"強壮剤つき", effects:{tonic:1}},
        {id:"mature", parent:"boost", name:"熟成法", finish:"熟成強壮剤つき", effects:{tonic:2}},
        {id:"blast", name:"攻撃錬金", finish:"火花玉つき", effects:{spark:1}},
        {id:"flare", parent:"blast", name:"連星の調合", finish:"連星玉つき", effects:{spark:2}}
      ]
    },
    magic: {
      name:"魔法具屋", artisan:"ユノ", building:"shop", material:"ore", slot:"charm",
      lines:["耳をすませて。石にも声があるの。","この石、よく響くでしょう？","星の巡りを紋に写したわ。"],
      recipes:[
        {id:"charm", name:"石のお守り", cost:1, effects:{hp:3}},
        {id:"ring", name:"星紋の指輪", level:2, cost:2, effects:{hp:6}},
        {id:"pin", name:"羽根の髪留め", skill:"wind", cost:2, effects:{spd:3}},
        {id:"bead", name:"岩守の腕輪", skill:"earth", cost:2, effects:{def:3}}
      ],
      skills:[
        {id:"wind", name:"風の紋", finish:"風刻み", effects:{spd:2}},
        {id:"gale", parent:"wind", name:"疾風の刻印", finish:"疾風刻み", effects:{spd:4}},
        {id:"earth", name:"大地の紋", finish:"石刻み", effects:{def:2}},
        {id:"ward", parent:"earth", name:"守護結界", finish:"守護刻み", effects:{def:3, ward:2}}
      ]
    },
    kitchen: {
      name:"食べ物屋", artisan:"マルタ", building:"tavern", material:"food", canReset:true, effectsPerLevel:{recovery:5, satisfaction:1},
      lines:["畑の恵みを包んであげるよ。","歩きながらでも食べやすいだろ？","帰ってきたら、またお腹いっぱいにしておやり！"],
      recipes:[
        {id:"bread", name:"野菜の包み焼き", cost:2, effects:{ration:1}},
        {id:"biscuit", name:"旅人の堅焼きパン", level:2, cost:4, effects:{ration:3}},
        {id:"pack", name:"峠越えの保存食", skill:"dry", cost:3, effects:{ration:3}},
        {id:"stew", name:"根菜の力鍋", skill:"meal", cost:3, effects:{tonic:1, ration:1}}
      ],
      skills:[
        {id:"dry", name:"保存食", finish:"干し野菜添え", effects:{ration:1}},
        {id:"salt", parent:"dry", name:"塩蔵", finish:"塩漬け詰合せ", effects:{ration:3}},
        {id:"meal", name:"滋養食", finish:"活力スープ添え", effects:{tonic:1}},
        {id:"broth", parent:"meal", name:"煮込み料理", finish:"濃厚煮込み添え", effects:{tonic:2}}
      ]
    }
  };
  const shopRanks = ["見習い", "一人前", "親方"];
  const effectNames = {atk:"攻撃", def:"防御", spd:"速さ", hp:"HP", ward:"結界設置で町の防衛",
    medicine:"回復薬", ration:"保存食", tonic:"強壮食薬", spark:"火花玉"};
  const defaultSpecialty = {forge:"forge", shop:"armor", tavern:"kitchen"};
  const defaultTributeRate = 25, maxTributeRate = 50;
  const partyWalletCap = 100;
  const validRate = rate => Number.isInteger(rate) && rate >= 0 && rate <= maxTributeRate;
  const supplyCounts = () => ({medicine:0, ration:0, tonic:0, spark:0});
  function restorePurse(team) {
    team.wallet ??= 0;
    team.bag ??= {};
    // Legacy stock already includes every party’s share. Release the allocation once.
    delete team.bag.materials;
    team.bag.supplies ??= supplyCounts();
    team.bag.lots ??= [];
  }
  // Gold includes party wallets. All settled materials belong to the guild.
  const guildGold = s => s.gold - parties(s).reduce((sum,t) => sum + t.wallet,0);
  const balance = (s,team) => team ? team.wallet : guildGold(s);
  function materialAvailable(s,key) {
    if (key === "food") return s.town.food;
    return s.stock[key];
  }
  function spend(s,team,amount) {
    check(balance(s,team) >= amount, "支払い元の資金が足りません。");
    if (team) team.wallet -= amount;
    s.gold -= amount;
  }
  function useMaterial(s,key,amount) {
    check(materialAvailable(s,key) >= amount, "素材が足りません。");
    if (key === "food") s.town.food -= amount;
    else s.stock[key] -= amount;
  }
  function addSupply(store,key,quality,count) {
    store.supplies[key] += count;
    if (quality === 1) return;
    const lot = store.lots.find(l => l.key === key && l.quality === quality);
    if (lot) lot.count += count;
    else store.lots.push({key,quality,count});
  }
  function packSupplies(s,team,key,count) {
    const packed = [];
    for (const [owner,store] of (team ? [["party",team.bag],["guild",s]] : [["guild",s]])) {
      while (packed.length < count && store.supplies[key] > 0) {
        const lot = store.lots.filter(l => l.key === key).sort((a,b) => b.quality-a.quality)[0];
        packed.push({owner,quality:lot?.quality || 1});
        if (lot && --lot.count === 0) store.lots.splice(store.lots.indexOf(lot),1);
        store.supplies[key]--;
      }
    }
    return packed;
  }
  const supplyPower = (key,quality) => ({medicine:16+4*(quality-1), spark:6+2*(quality-1),
    tonic:3+quality-1, ration:2*(quality-1)})[key];
  function useMedicine(t) {
    t.meds--;
    return supplyPower("medicine",t.packed?.medicine.shift()?.quality || 1);
  }
  const workshopFounders = {
    forge:["dwarf",23], armor:["dwarf",62], alchemy:["human",42], magic:["elf",79], kitchen:["human",48]
  };
  function workshopLineage(type,week = 1) {
    const [species,age] = workshopFounders[type];
    return {species,age, generation:1, anniversary:weekOfYear(week), apprenticeAge:raceOf({species}).adult, apprenticeYears:0, lessons:0, craftYears:0, practiceWeeks:0};
  }
  function newWorkshop(type,week) {
    return {type, level:1, xp:0, points:1, skills:[], lineage:workshopLineage(type,week)};
  }
  const craftBonus = shop => Math.min(8,Math.floor(shop.lineage.craftYears/4));
  const artisanName = shop => (shop.lineage.generation > 1 ? shop.lineage.generation+"代目" : "") + shopTypes[shop.type].artisan;
  function advanceWorkshop(s,id,shop) {
    const line = shop.lineage, r = raceOf(line);
    if (!s.town.repairs[id] && !(id === "hall" && s.town.smithReadyWeek > s.week-1)) {
      if (s.town.landmark === "manufactory") train(shop,1);
      line.practiceWeeks += calendarUnits/s.calendar.length;
      if (line.practiceWeeks >= calendarUnits) {
        line.practiceWeeks -= calendarUnits;
        line.apprenticeYears++;
        line.craftYears++;
      }
    }
    if (!anniversaryPassed(s,line.anniversary)) return;
    line.age++;
    line.apprenticeAge++;
    // A trained apprentice takes over before both generations reach old age.
    const ready = line.apprenticeYears >= (line.lessons >= 6 ? 3 : 4);
    const retiring = line.age >= (r.decline ?? r.lifespan/2) || line.apprenticeYears >= 20;
    if (line.age >= r.lifespan || (ready && retiring)) {
      line.age = line.apprenticeAge;
      line.apprenticeAge = r.adult;
      line.apprenticeYears = 0;
      line.lessons = 0;
      line.generation++;
      s.milestones.unshift({week:s.week,message:artisanName(shop)+"が師の技と道具を継ぎ、"+shopTypes[shop.type].name+"を引き継いだ。"});
    }
  }
  function train(shop, amount) {
    shop.lineage.lessons = Math.min(6,shop.lineage.lessons+amount);
    if (shop.level >= shopRanks.length) return;
    shop.xp += amount;
    if (shop.xp >= 3 * shop.level) {
      shop.xp -= 3 * shop.level;
      shop.level++;
      shop.points++;
      if (shop.level === shopRanks.length) shop.xp = 0;
    }
  }
  function restoreWorkshops(s) {
    if (!validRate(s.tributeRate) || (!s.tributeRateMigrated && s.tributeRate === 10))
      s.tributeRate = defaultTributeRate;
    s.tributeRateMigrated = true;
    s.lots ??= [];
    parties(s).forEach(restorePurse);
    s.supplies ??= {medicine:0, ration:0, tonic:0, spark:0};
    s.equipment ??= [];
    for (const item of s.equipment) {
      item.owner ??= 0;
      item.quality ??= item.level || 1;
    }
    if (s.weapon) {
      s.weaponOwner ??= 0;
      s.weaponQuality ??= 1;
    }
    s.town.workshops ??= {};
    if (!s.town.workshops.hall) {
      const hall = s.town.workshops.hall = newWorkshop("forge");
      if (s.research) train(hall, 1);
      if (s.weapon) train(hall, 2);
    }
    for (const [id, kind] of Object.entries(s.town.plots)) {
      if (defaultSpecialty[kind]) s.town.workshops[id] ??= newWorkshop(defaultSpecialty[kind]);
    }
    for (const shop of Object.values(s.town.workshops)) shop.lineage ??= workshopLineage(shop.type);
  }
  const workshopClosed = (s,id) => s.town.repairs?.[id] || (id === "hall" && s.town.smithReadyWeek > s.week);
  function workshop(s, id) {
    check(Object.hasOwn(s.town.workshops, id), "営業中の店を選んでください。");
    check(!workshopClosed(s,id),"この工房は復旧・療養中です。");
    return s.town.workshops[id];
  }
  function materialStock(s, type) {
    return type.material === "food" ? s.town : s.stock;
  }
  function deliverMaterial(s, id) {
    const shop = workshop(s, id), type = shopTypes[shop.type];
    check(shop.level < shopRanks.length, "店レベルを確認してください。");
    useMaterial(s,type.material,1);
    train(shop, 1);
  }
  function skillStatus(shop, node) {
    if (shop.skills.includes(node.id)) return "習得済み";
    const tree = shopTypes[shop.type].skills;
    if (!node.parent && tree.some(n => !n.parent && shop.skills.includes(n.id))) return "別の専門を選択済み";
    if (node.parent && !shop.skills.includes(node.parent)) return "前提の技が必要";
    if (node.parent && shop.level < 3) return "店 Lv.3 で開放";
    if (shop.points < (node.parent ? 2 : 1)) return "育成ポイント不足";
    return "";
  }
  function learnSkill(s, id, skillId) {
    const shop = workshop(s, id), node = shopTypes[shop.type].skills.find(n => n.id === skillId);
    check(node, "この店の技を選んでください。");
    const reason = skillStatus(shop, node);
    check(!reason, reason);
    shop.points -= node.parent ? 2 : 1;
    shop.skills.push(node.id);
  }
  function resetSkills(s, id) {
    const shop = workshop(s, id);
    check(shopTypes[shop.type].canReset && shop.skills.length, "この店の専門は変更できません。");
    shop.skills = [];
    shop.points = shop.level;
  }
  function recipeRequirement(shop, recipe) {
    if (shop.level < (recipe.level || 1)) return "店 Lv." + recipe.level;
    if (recipe.skill && !shop.skills.includes(recipe.skill)) {
      return shopTypes[shop.type].skills.find(n => n.id === recipe.skill).name + "の習得";
    }
    return "";
  }
  function orderQuote(s, id, recipeId, finishId = "plain") {
    const shop = workshop(s, id), type = shopTypes[shop.type];
    const recipe = type.recipes.find(r => r.id === recipeId);
    check(recipe && !recipeRequirement(shop,recipe), "この品はまだ注文できません。");
    const finish = type.skills.find(n => n.id === finishId);
    check(finishId === "plain" || (finish && shop.skills.includes(finishId)), "習得した仕上げを選んでください。");
    const effects = {...recipe.effects};
    const mainEffect = Object.keys(recipe.effects)[0];
    effects[mainEffect] += shop.level - 1 + craftBonus(shop) + craftSupport(s);
    for (const [key, value] of Object.entries(finish?.effects || {})) effects[key] = (effects[key] || 0) + value;
    const quality = shop.level + craftBonus(shop) + craftSupport(s) + (finish?.parent ? 2 : finish ? 1 : 0);
    const fee = 2 * recipe.cost;
    const discount = Math.min(4,facilityTotals(s.town).marketStalls);
    const materials = recipe.cost * ((items[type.material]?.price || 5) - discount);
    const price = fee + Math.ceil(materials * (s.town.landmark === "exchange" ? .75 : 1));
    const order = {name:recipe.name + (finish ? "・" + finish.finish : ""), effects, cost:recipe.cost, level:shop.level, quality, fee, price};
    if (!type.slot) {
      // A finish can bundle a different supply with the main recipe.
      order.supplyQuality = Object.fromEntries(Object.keys(effects).map(key =>
        [key,Object.hasOwn(recipe.effects,key) ? quality : shop.level]));
    }
    return order;
  }
  function placeOrder(s, id, recipeId, finishId, team = null, buyMaterials = false) {
    const shop = workshop(s, id), type = shopTypes[shop.type];
    const order = orderQuote(s, id, recipeId, finishId);
    check(!team || (partyNumber(s,team) && team.phase !== "explore"), "町にいる隊を選んでください。");
    check(buyMaterials || materialAvailable(s,type.material) >= order.cost, "注文に使う素材が足りません。");
    spend(s,team,buyMaterials ? order.price : order.fee);
    if (!buyMaterials) useMaterial(s,type.material,order.cost);
    if (type.slot) {
      if (order.effects.ward) s.town.ward = (s.town.ward || 0) + order.effects.ward;
      s.equipment.push({...order, owner:partyNumber(s,team), shopId:id, slot:type.slot, wearer:null});
    } else {
      for (const [key, count] of Object.entries(order.effects))
        addSupply(team?.bag || s,key,order.supplyQuality[key],count);
    }
    train(shop, 2);
    return order;
  }
  function wearOrder(s, index, id) {
    const item = s.equipment[index];
    check(Number.isInteger(index) && item && (!id || person(s,id)), "装備と装備者を確認してください。");
    check(!awayMember(s,item.wearer) && !awayMember(s,id), "遠征中の装備は変更できません。");
    const owner = parties(s)[item.owner-1];
    check(!owner || (owner.phase !== "explore" && (!id || owner.party.includes(id))), "所有している隊のメンバーを選んでください。");
    if (id) {
      for (const other of s.equipment) if (other.slot === item.slot && other.wearer === id) other.wearer = null;
      if (item.slot === "weapon" && s.wielder === id) s.wielder = null;
    }
    item.wearer = id || null;
  }
  function preferredSlot(job) {
    if (["guard","knight","princess","paladin","darkKnight","dragonKnight","hero"].includes(job)) return "armor";
    if (["healer","cleric","mage","sage","druid"].includes(job) || (jobs[job]?.tier && jobs[job].magic >= 12)) return "charm";
    return "weapon";
  }
  // Compare personal combat bonuses (3 HP count as one point).
  function gearValue(effects = {}) {
    return (effects.atk || 0) + (effects.def || 0) + (effects.spd || 0) + (effects.hp || 0)/3;
  }
  function outfitOffers(s,team,budget) {
    const offers = [];
    for (const [index,item] of s.equipment.entries()) {
      if (item.owner === partyNumber(s,team) && !item.wearer && item.shopId)
        offers.push({index,slot:item.slot,value:gearValue(item.effects),price:0});
    }
    for (const [site,shop] of Object.entries(s.town.workshops)) {
      const type = shopTypes[shop.type];
      if (!type.slot || workshopClosed(s,site)) continue;
      for (const recipe of type.recipes) {
        if (recipeRequirement(shop,recipe)) continue;
        for (const finish of ["plain",...shop.skills]) {
          const order = orderQuote(s,site,recipe.id,finish);
          if (order.price <= budget)
            offers.push({site,recipe:recipe.id,finish,slot:type.slot,value:gearValue(order.effects),price:order.price});
        }
      }
    }
    return offers;
  }
  function shopForParty(s,team) {
    const receipts = [];
    if (team.phase === "explore" || team.wallet <= partyWalletCap) return receipts;
    const members = team.party.map(id => person(s,id)).filter(p => p && !awayMember(s,p.id));
    const policySlot = {safe:"armor",bold:"weapon",gather:"charm"}[team.policy];
    // One upgrade per member per visit. Requote after each order as artisans gain experience.
    while (members.length) {
      const choices = [];
      for (const offer of outfitOffers(s,team,team.wallet-partyWalletCap)) {
        for (const member of members) {
          const worn = s.equipment.find(item => item.wearer === member.id && item.slot === offer.slot);
          let current = gearValue(worn?.effects);
          if (offer.slot === "weapon" && s.wielder === member.id)
            current = stat(member,"atk") * (bladeMultiplier(s.weaponQuality)-1);
          if (offer.value <= current) continue;
          const priority = Number(offer.slot === policySlot) + Number(offer.slot === preferredSlot(member.job));
          choices.push({offer,member,current,priority});
        }
      }
      const best = choices.sort((a,b) => b.priority-a.priority || a.current-b.current ||
        b.offer.value-a.offer.value || a.offer.price-b.offer.price)[0];
      if (!best) break;
      const {offer,member} = best;
      let index = offer.index;
      if (index === undefined) {
        placeOrder(s,offer.site,offer.recipe,offer.finish,team,true);
        index = s.equipment.length-1;
      }
      wearOrder(s,index,member.id);
      const item = s.equipment[index];
      const source = offer.price ? shopTypes[s.town.workshops[offer.site].type].name+"に"+offer.price+" Gを支払い" : "隊の持ち物から";
      receipts.push({price:offer.price,message:member.name+"が"+source+"「"+item.name+"」を装備しました。"});
      members.splice(members.indexOf(member),1);
    }
    return receipts;
  }
  function outfittedStat(s, p, key) {
    const equipped = stat(p, key) + s.equipment.reduce((sum, item) => sum + (item.wearer === p.id ? item.effects[key] || 0 : 0), 0);
    return Math.round(equipped * moraleMultiplier(p));
  }
  function townPrice(plot, building) {
    return building.cost * (building.perTile ? plot.size ** 2 : 1);
  }
  function build(s, site, kind, specialty = defaultSpecialty[kind]) {
    const plot = plotForSite(site);
    check(plot && Object.hasOwn(buildingCatalog, kind), "区画と建物を選んでください。");
    check(!plot.defenseOnly || buildingCatalog[kind].defense,"ここには防衛施設を建築できます。");
    if (buildingCatalog[kind].defense) check(!s.raids.active,"防衛施設の建築は平時に行います。");
    check(site === plot.sites.slice(0,plotCapacity(plot,s.town.plots)).find(id => !s.town.plots[id]), "この建築枠は選べません。");
    const price = townPrice(plot, buildingCatalog[kind]);
    check(guildGold(s) >= price, "建築資金が足りません。");
    if (specialty !== undefined) {
      check(Object.hasOwn(shopTypes, specialty) && shopTypes[specialty].building === kind, "建物に合う専門店を選んでください。");
      s.town.workshops[site] = newWorkshop(specialty,calendarDate(s));
    }
    s.gold -= price;
    s.town.plots[site] = kind;
    if (buildingCatalog[kind].defense) s.town.defenses[site] = newDefense(kind);
    if (plot.road) s.town.outerTerritory = true;
  }
  const hasInn = s => Object.entries(s.town.plots).some(([id,kind]) => kind==="inn" && !s.town.repairs?.[id]);
  const hasWorkingShop = (s,type) => Object.entries(s.town.workshops).some(([id,shop]) =>
    shop.type===type && !s.town.repairs?.[id]);
  const facilityEffectText = {
    defense:n => `防衛値 ＋${n}`, food:n => `毎週、食料 ＋${n}`,
    income:n => `毎週、収入 ＋${n} G`, ore:n => `毎週、鉱石 ＋${n}`,
    strength:n => `毎週、実力 ＋${n}（上限100）`,
    morale:n => `町にいる冒険者の士気 ＋${n} / 週`,
    recovery:n => `休息・休暇で最大HP・MPの${n}％を追加回復`,
    satisfaction:n => `町で食事をすると満足度 ＋${n} / 週`,
    experience:n => `遠征から帰った冒険者の経験値 ＋${n}`,
    attraction:n => `観光客 ＋${n}人 / 週（町の発展でさらに増加）`,
    souvenirSpend:n => `観光客1人の土産代 ＋${n} G（売上の2割が税収）`,
    marketStalls:n => `市場税 ＋${3*n} G / 週。工房の素材購入費が1個につき${n} G引き（最大4 G引き）`,
    townSatisfaction:n => `住人の満足度 ＋${n} / 週`,
    boutiques:n => `町にいる女性の士気 ＋${7*n}、利用者がいれば町の満足度 ＋${n} / 週`,
    theaters:n => `町にいる住人の士気 ＋${9*n} / 週。シイナ・メニーヤが出演すると各人につき士気 ＋${4*n}・満足度 ＋${n}`
  };
  function facilityEffects(kind, plot, shop) {
    const building = buildingCatalog[kind];
    const effects = {};
    for (const key of Object.keys(facilityEffectText)) {
      if (building[key]) effects[key] = building[key] * (building.perTile ? plot.size ** 2 : 1);
    }
    const type = shopTypes[shop?.type ?? defaultSpecialty[kind]];
    for (const [key,n] of Object.entries(type?.effectsPerLevel || {}))
      effects[key] = (effects[key] || 0) + n * (shop?.level ?? 1);
    return effects;
  }
  function facilityTotals(town) {
    const total = Object.fromEntries(Object.keys(facilityEffectText).map(key => [key,0]));
    for (const [site,kind] of Object.entries(town.plots)) {
      const plot = plotForSite(site);
      if (!plot || !Object.hasOwn(buildingCatalog,kind) || town.repairs?.[site]) continue;
      const effects = facilityEffects(kind,plot,town.workshops?.[site]);
      for (const [key,n] of Object.entries(effects)) total[key] += n * (key === "defense" ? town.defenses?.[site]?.level || 1 : 1);
    }
    if (town.landmark === "exchange") total.income += 24;
    if (town.landmark === "baths") {
      total.recovery += 35;
      total.morale += 8;
    }
    total.defense += town.ward || 0;
    return total;
  }
  function tourismReport(s, yields = facilityTotals(s.town)) {
    const size = Object.keys(s.town.plots).filter(site =>
      !plotForSite(site)?.defenseOnly && !s.town.repairs[site]).length;
    const visitors = yields.attraction ? yields.attraction + Math.floor(size / 3)
      + Math.floor(fame(s) / 10) + 3 * s.guildProgress.grade : 0;
    const visitorTax = visitors * 2; // 10 G spent in town per visitor, taxed at 20%.
    const souvenirSales = visitors * yields.souvenirSpend;
    const souvenirTax = Math.floor(souvenirSales / 5);
    const marketTax = 3 * yields.marketStalls;
    return {week:s.week, visitors, visitorTax, souvenirSales, souvenirTax, marketTax,
      total:visitorTax + souvenirTax + marketTax};
  }
  function townTotals(town) {
    const {defense, food, income, ore, strength} = facilityTotals(town);
    return {defense, food, income, ore, strength};
  }
  const questKinds = { gather:"採取", delivery:"配達", hunt:"討伐", escort:"護衛" };
  const quests = {
    herb: {kind:"gather", name: "木もれびの薬草採集", item: "herb", count: 2, reward: 200, risk: "低", note: "道具屋に届ける、新鮮な薬草を集めよう。" },
    ore: {kind:"gather", rank:1, name: "洞窟のきらめき鉱石", item: "ore", count: 2, reward: 360, risk: "高", note: "岩場の近道で、青く光る鉱石を採ろう。" },
    provisions: {kind:"delivery", name: "宿屋の薬草仕入れ", item: "herb", count: 3, reward: 220, risk: "低", note: "旅人のために、宿屋へ薬草を届けよう。" },
    tools: {kind:"delivery", name: "工房の道具修理", item: "ore", count: 1, reward: 180, risk: "低", note: "修理に使う鉱石をひとつ持ち帰ろう。" },
    garden: {kind:"gather", name: "薬草園の植え替え", item: "herb", count: 4, reward: 260, risk: "低", note: "採集路で、薬草園に植える株を集めよう。" },
    survey: {kind:"gather", rank:2, name:"薬師会の標本採取", item:"herb", count:4, reward:450, risk:"中", note:"薬師会に、群生地の標本を届けよう。"},
    vault: {kind:"gather", rank:3, name:"王立工房の晶鉱調達", item:"ore", count:4, reward:720, risk:"高", note:"遠征装備のため、晶鉱をまとめて持ち帰ろう。"},
    crown: {kind:"delivery", rank:4, name:"王都の秘薬調達", item:"herb", count:6, reward:900, risk:"高", note:"王都の調薬師へ、深層に育つ薬草を届けよう。"},
    waystation: {kind:"delivery", rank:1, name:"街道の救護所へ", item:"herb", count:3, reward:320, risk:"低", note:"街道の救護所に傷薬の材料を届けよう。"},
    townworks: {kind:"delivery", rank:2, name:"町を守る門の補修", item:"ore", count:2, reward:520, risk:"中", note:"町の門を補強する鍛冶職人に鉱石を届けよう。"},
    hunt: {kind:"hunt", name:"鉱夫を脅かす魔物", item:"ore", count:1, reward:380, risk:"高", note:"魔物との戦闘に1回勝利し、坑道から鉱石を1個持ち帰ろう。"},
    escort: {kind:"escort", name:"薬師の道案内", item:"herb", count:2, reward:280, risk:"中", note:"薬師を出口まで護衛し、採れた薬草を2個届けよう。"},
    order: {kind:"delivery", rank:1, name: "マルタの特別注文", item: "ore", count: 3, reward: 600, risk: "高", note: "トトの工房に、まとめて鉱石を届けよう。" }
  };
  // Coordinates locate rooms on a map sheet. The surface exit has no depth.
  function room(name, event, depth, x, y, next = []) {
    return {name, event, depth, sheet:depth || 1, x, y, next};
  }
  const nodes = {
    gate: room("森の入口", "gate", 0, 8, 50, ["meadow"]),
    meadow: room("薬草の野原", "herb", 1, 25, 50, ["fork"]),
    fork: room("森の分かれ道", "fork", 2, 42, 50, ["grove", "pass", "vein"]),
    grove: room("木漏れ日の採集路", "grove", 3, 64, 20, ["home"]),
    pass: room("岩場の近道", "fight", 3, 58, 75, ["vein"]),
    vein: room("水晶の鉱脈", "fight", 4, 76, 75, ["home"]),
    home: room("ギルドへ帰還", "exit", 0, 92, 50)
  };
  for (const n of Object.values(nodes)) n.sheet = 1;
  const dungeons = {
    moss: {distance:1, name:"苔むす森の洞", level:1, floors:4, pattern:"森の分かれ道", rooms:nodes},
    hollow: {distance:2, name:"鈴蘭の隠れ沢", level:1, floors:3, pattern:"沢沿いの採集路と獣道", rooms:{
      gate:room("沢の降り口","fork",1,9,50,["flowers","den"]),
      flowers:room("鈴蘭の岸","herb",2,32,20,["spring"]),
      den:room("獣の水飲み場","fight",2,53,75,["spring"]),
      spring:room("薬草の湧き水","grove",3,72,35,["home"]),
      home:room("沢の出口","exit",0,92,50)
    }},
    canal: {distance:2, name:"銀泉の地下水路", level:2, floors:5, lanes:3, pattern:"支流と合流", requires:"moss",
      landmarks:["水門", "水草の岸", "崩れた水管", "舟着き場", "沈んだ薬棚"]},
    mine: {distance:3, name:"琥珀の廃鉱", level:2, floors:6, lanes:3, pattern:"鉱車道と置き去りの鉱箱",
      landmarks:["巻き上げ場","苔の坑口","魔物の掘り跡","鉱車の軌道","琥珀の鉱箱"]},
    archive: {distance:3, name:"星灯りの大書庫", level:3, floors:8, lanes:4, pattern:"交差する回廊", requires:"canal",
      landmarks:["螺旋階段", "薬師の書架", "番獣の抜け穴", "封印書庫", "星図の小箱"]},
    spire: {distance:4, name:"霜天の観星塔", level:4, floors:9, lanes:4, pattern:"外階段が結ぶ九層の観測所",
      landmarks:["凍った踊り場","霜花の温室","番獣のねぐら","観測回廊","暦師の道具箱","空中歩廊","風見の間","月晶の保管室"]},
    caldera: {distance:5, name:"紅蓮の鋳造殿", level:5, rank:3, floors:4, requires:"spire", material:"emberglass",
      pattern:"溶鉱炉の両岸が炉心で合流する。灰の祭壇は恒常の呪い、崩れた鋳型は欠損の危険。最奥の炉守との戦闘は必須",
      rooms:{
        gate:room("火口の桟橋","fork",1,8,50,["herbs","sentry"]),
        herbs:room("火口ヨモギの岸","herb",2,32,20,["kiln"]),
        sentry:room("鉱滓の番小屋","fight",2,32,75,["kiln"]),
        kiln:room("灰の祭壇","passage",3,54,50,["heart"]),
        heart:room("鋳型が崩れる炉心","fight",4,76,50,["home"]),
        home:room("熔岩橋の出口","exit",0,92,50)}},
    eclipse: {distance:6, name:"無明の星喰宮", level:6, rank:4, floors:5, requires:"caldera", material:"nightstone",
      pattern:"黒曜の刃を越え、門衛と星喰竜の連戦へ。上位装備と回復手段を整えたい。瀕死の累積や罠による死亡に注意",
      rooms:{
        gate:room("宵の参道","fork",1,8,50,["herbs","vault"]),
        herbs:room("月草の庭","herb",2,30,20,["blades"]),
        vault:room("落星の宝庫","treasure",2,30,75,["blades"]),
        blades:room("黒曜の刃廊","passage",3,49,50,["guard"]),
        guard:room("蝕の門衛","fight",4,64,50,["throne"]),
        throne:room("星のない玉座","fight",5,79,50,["home"]),
        home:room("夜明けの門","exit",0,92,50)}}
  };
  function makeFloors(d) {
    const rooms = {};
    const [stairs, garden, danger, gallery, cache, bridge="渡り廊下", index="索引の間", vault="星銀の宝物庫"] = d.landmarks;
    for (let f = 1; f <= d.floors; f++) {
      const id = key => f + "-" + key;
      const entry = f === 1 ? "gate" : id("stairs");
      const onward = f === d.floors ? "home" : (f+1) + "-stairs";
      const lanes = ["bank", "cut", "gallery"];
      if (d.lanes === 4) lanes.push("bridge");
      rooms[entry] = room(stairs, "fork", f, 9, 50, lanes.map(id));
      rooms[id("bank")] = room(garden, "herb", f, 33, 17, [id("grove"), id("cache")]);
      rooms[id("cut")] = room(danger, "fight", f, 55, 40, [onward]);
      rooms[id("gallery")] = room(gallery, "passage", f, 32, 64, [id("cache")]);
      rooms[id("grove")] = room("薬草の群生地", "grove", f, 69, 16, [onward]);
      rooms[id("cache")] = room(cache, "treasure", f, 69, 64, [onward]);
      if (d.lanes === 4) {
        rooms[id("bridge")] = room(bridge, "shortcut", f, 22, 83, [id("index"), id("cache")]);
        rooms[id("index")] = room(index, "passage", f, 49, 83, [id("grove"), id("vault")]);
        rooms[id("vault")] = room(vault, "treasure", f, 78, 83, [onward]);
        rooms[id("gallery")].next.push(id("index"));
        if (f % 2 === 0) rooms[id("bank")].next.push(id("index"));
        if (f % 3 === 0) rooms[id("bridge")].next = [id("vault"), onward];
      }
    }
    rooms.home = room("地上への出口", "exit", 0, 92, 50);
    rooms.home.sheet = d.floors;
    return rooms;
  }
  dungeons.hollow.rooms.home.sheet = dungeons.hollow.floors;
  for (const d of Object.values(dungeons)) d.rooms ??= makeFloors(d);
  const dynamicFloorsCache = new Map();
  function roomsForSpec(spec) {
    if (!spec) return dungeons.moss.rooms;
    const key = [spec.floors, spec.lanes || 3, (spec.landmarks || []).join(",")].join("|");
    let rooms = dynamicFloorsCache.get(key);
    if (!rooms) {
      rooms = makeFloors(spec);
      dynamicFloorsCache.set(key, rooms);
      if (dynamicFloorsCache.size > 48) dynamicFloorsCache.delete(dynamicFloorsCache.keys().next().value);
    }
    return rooms;
  }
  function getDungeon(s, id) {
    if (Object.hasOwn(dungeons, id)) return dungeons[id];
    const em = s?.monsterEvents?.dungeons?.[id];
    if (!em) return null;
    return { ...em, emergent: true, rooms: roomsForSpec(em) };
  }
  function allDungeonIds(s) {
    return [...Object.keys(dungeons), ...Object.keys(s?.monsterEvents?.dungeons || {})];
  }
  function dungeonInfo(s, id) {
    const base = getDungeon(s, id);
    if (!base) return null;
    const growth = s?.monsterEvents?.growth?.[id];
    const stage = base.emergent ? (base.stage || 0) : (growth?.stage || 0);
    const scalable = !!(base.emergent || base.lanes);
    const floors = scalable ? (base.baseFloors ?? base.floors) + stage : base.floors;
    const rooms = base.emergent
      ? roomsForSpec({ ...base, floors })
      : (scalable && stage > 0 ? roomsForSpec({ ...base, floors }) : base.rooms);
    return { ...base, stage, floors, level: base.level + (stage >= 2 ? 1 : 0), rooms, growth: growth || null };
  }
  function dungeonOpen(s,id) {
    if (Object.hasOwn(dungeons,id)) {
      const previous = dungeons[id].requires;
      return id === "moss" || Object.hasOwn(s.discoveries || {},id) ||
        !!previous && s.history.some(r => r.dungeon === previous && r.cleared);
    }
    const em = s?.monsterEvents?.dungeons?.[id];
    return !!em && !em.collapsed && Object.hasOwn(s.discoveries || {}, id);
  }
  function discover(s,id,reason,trip,rumor = false,extra = null) {
    if (dungeonOpen(s,id)) return;
    const d = getDungeon(s,id);
    if (!d) return;
    const message = "新しい場所「"+d.name+"」を発見！ "+reason;
    s.discoveries[id] = {week:s.week,message,rumor,...(extra || {})};
    if (trip) log(trip,message,{discovery:id});
  }
  function traceDungeon(s,t) {
    const depth = tripRooms(t)[t.node].depth;
    if (t.dungeon === "moss" && depth >= 2 && !dungeonOpen(s,"hollow")) {
      const scout = t.unit.filter(u => u.state === "ok").map(u => person(s,u.id))
        .find(p => familyJob(p) === "hunter" || jobs[p.job].detect);
      if (scout) discover(s,"hollow",scout.name+"が偵察中に獣の足跡を追い、沢への小道を見つけました。",t);
      else if (depth >= 4) discover(s,"hollow","森の洞の水晶の鉱脈で、沢に続く地下の流れを見つけました。",t);
    }
    if (t.dungeon === "archive" && depth >= 6)
      discover(s,"spire","大書庫の第6層で見つけた星図に、雪山の塔へ続く道が描かれていました。",t);
  }
  function restoreDiscoveries(s) {
    if (s.discoveries) return;
    s.discoveries = {};
    // An old destination can also be stored on a prepared party or a guest away on a job.
    const known = [...s.history.map(r => r.dungeon), ...parties(s).flatMap(t => [t.dungeon,t.trip?.dungeon]),
      ...s.registry.map(p => p.mission?.dungeon)];
    for (const [id,d] of Object.entries(dungeons)) {
      if (known.includes(id) || (d.requires && dungeonOpen(s,id))) s.discoveries[id] = null;
    }
  }
  const tripRooms = t => t?.dungeonSpec ? roomsForSpec(t.dungeonSpec) : dungeons[t.dungeon || "moss"].rooms;
  const nextRoom = t => {
    const routes = tripRooms(t)[t.node].next;
    return routes.length > 1 ? t.route : routes[0];
  };
  function tripResult(dungeon, path, rooms = null) {
    const map = rooms || dungeons[dungeon]?.rooms || dungeons.moss.rooms;
    return {dungeon, path:[...path], depth:Math.max(...path.map(id => map[id]?.depth || 0)), cleared:path.at(-1) === "home"};
  }
  // Old saves contain the step count and the chosen arm of the original fork.
  function oldPath(steps, rocky) {
    return ["gate","meadow","fork", ...(rocky ? ["pass","vein"] : ["grove"]), "home"].slice(0, steps+1);
  }
  const enemy = { name: "苔イノシシ", hp: 13, atk: 31, def: 4, spd: 10, note:"残りHPの低い仲間に突進する。" };
  const tones = { polite: "です", normal: "だ", casual: "だよ", rough: "だぜ" };
  const dialogue = {
    fork: {
      bold: "{マ}！ 近道の鉱石は{私}の狙い{断}",
      kind: "{マ}、{仲間}も一緒だ。{私}は歩きやすい道が安心{断}",
      shy: "{マ}…岩場から物音が。{私}は採集路のほうが安心{断}",
      careful: "{マ}、採集路には薬草、岩場には鉱石。{私}の見立てではどちらも候補{断}"
    },
    crisis: {
      bold: "{マ}！ {仲間}が倒れた。ここからは{私}の踏ん張りどころ{断}",
      kind: "{マ}、{仲間}が動けない。{私}には仲間が一番大事{断}",
      shy: "{マ}…{仲間}のHPがゼロに。{私}、もう心配でいっぱい{断}",
      careful: "{マ}、{仲間}が戦闘不能。{私}の判断では退路の確保が先決{断}"
    }
  };
  const chatterRates = {
    quiet:{name:"控えめ", town:15000, dungeon:4100},
    rare:{name:"少なめ", town:24000, dungeon:7500},
    often:{name:"多め", town:8500, dungeon:2500},
    off:{name:"オフ"}
  };
  // Each entry is a pool for one scene and personality. End on a noun before {断}
  // so the character's own copula (including custom endings) fits the line.
  const chatter = {
    start:{
      bold:["先頭は{私}の出番{断}","一番乗りは{私}の役目{断}"],
      kind:["{私}はしんがり{断}。足元に気をつけて"],
      shy:["{私}、ちょっと緊張気味{断}"], careful:["地図は{私}の手元{断}"]
    },
    fork:{
      bold:["{私}は近道に一票{断}"], kind:["{私}は歩きやすい道に一票{断}"],
      shy:["{私}は明るい方が好き{断}"], careful:["ここが地図の分かれ道{断}"]
    },
    gather:{
      bold:["この茂みは{私}の狙い通り{断}"], kind:["これはみんなのお土産{断}"],
      shy:["{私}にも摘めそうな薬草{断}"], careful:["この葉の形は薬草の印{断}"]
    },
    treasure:{
      bold:["おっ、{私}の大発見{断}！"], kind:["みんなで見つけた宝物{断}"],
      shy:["本当に宝箱……夢みたい{断}"], careful:["留め金は無事。次は中身の確認{断}"]
    },
    fight:{
      bold:["先手は{私}のもの{断}！"], kind:["背中は{私}の受け持ち{断}"],
      shy:["{私}も覚悟はできたつもり{断}"], careful:["まずは相手の動きを見る番{断}"]
    },
    victory:{
      bold:["よし、{私}たちの勝ち{断}！"], kind:["みんな、ひと息つく時間{断}"],
      shy:["ふう……やっとひと安心{断}"], careful:["次は装備の点検{断}"]
    },
    hurt:{
      bold:["{私}はまだ踏ん張りどころ{断}"], kind:["{私}も少し手当てが必要{断}"],
      shy:["{私}、もうふらふら{断}……"], careful:["傷が深い。{私}は後退が先決{断}"]
    },
    home:{
      bold:["さあ、胸を張って凱旋{断}！"], kind:["いっしょに帰る時間{断}"],
      shy:["帰り道が見えてほっとしたところ{断}"], careful:["収穫も確認済み。次は帰還{断}"]
    },
    greet:{
      bold:["やあ、{仲間}！ 今日もいい天気{断}"], kind:["{仲間}、元気そうで何より{断}"],
      shy:["あ、{仲間}……奇遇{断}"], careful:["{仲間}、この先は人通りが多め{断}"]
    },
    chat:{
      bold:["{仲間}、次は宝探しに行くつもり{断}！"], kind:["{仲間}、次の遠征も楽しみ{断}"],
      shy:["{仲間}、森で聞いたあの音がまだ心配{断}"], careful:["{仲間}、次の持ち物はもう確認済み{断}"]
    },
    town:{
      bold:["今日は{私}が広場へ一番乗り{断}","坂の上まで競走{断}！"],
      kind:["{私}は広場で待ち合わせ{断}","焼きたてのパンの匂い{断}"],
      shy:["この木陰が{私}のお気に入り{断}"], careful:["{私}は道具の買い出し中{断}"]
    },
    shop:{
      bold:["今日の刃は会心の出来{断}！"], kind:["刃こぼれの手当ては{私}の仕事{断}","道具の手入れなら今が狙い目{断}"],
      shy:["これ、{私}の自信作{断}"], careful:["研ぎ直しなら今が空き時間{断}"]
    }
  };
  function voiceLine(person, template, friend) {
    const tags = { マ: person.master, 私: person.pronoun || "私", 仲間: friend, 断: person.ending || tones[person.tone] || tones.normal };
    return template.replace(/\{(マ|私|仲間|断)\}/gu, (_, tag) => tags[tag]);
  }
  function speak(person, type, friend) {
    return voiceLine(person, dialogue[type][person.trait], friend);
  }
  function chatterLine(person, scene, friend) {
    const lines = chatter[scene][person.trait] || chatter[scene].careful;
    return voiceLine(person, lines[Math.floor(Math.random()*lines.length)], friend);
  }
  const boundedScore = n => Math.max(0,Math.min(100,n));
  const moraleBand = p => p.morale >= 70 ? 1 : p.morale <= 30 ? -1 : 0;
  const moraleMultiplier = p => (10 + moraleBand(p)) / 10;
  function restoreMorale(p) {
    p.morale = Number.isFinite(p.morale) ? boundedScore(Math.round(p.morale)) : 50;
  }
  const clean = (v, max) => [...String(v ?? "").trim()].slice(0, max).join("");
  const nameLimits = {nickname:12, epithet:24};
  const formalName = p => p.epithet ? "〈" + p.epithet + "〉" + p.name : p.name;
  const familiarName = p => p.nickname || p.name;
  function setCharacterNames(p, {nickname, epithet}) {
    p.nickname = clean(nickname, nameLimits.nickname);
    p.epithet = clean(epithet, nameLimits.epithet);
  }
  function origin(id) {
    if (uniqueGuests[id]) return uniqueGuests[id];
    if (id.startsWith("guest-")) {
      const index = Number(id.slice(6)), races = Object.keys(species);
      const race = races[index % races.length];
      if (race) return {species:race, age:species[race].adult + (index % 6)*species[race].trainingYears};
    }
    return {species:"human", age:id === "gald" ? 21 : 18};
  }
  function restoreAge(p) {
    const defaults = origin(p.id);
    if (!Object.hasOwn(species,p.species) || uniqueGuests[p.id]) p.species = defaults.species;
    if (!Number.isInteger(p.age) || p.age < 0) p.age = p.species === defaults.species ? defaults.age : raceOf(p).adult;
    p.frailty ??= 0;
    p.birthdayWeek ??= 1;
    p.xpRemainder ??= 0;
  }
  // Old saves have plain Japanese journal entries instead of job IDs. Read only
  // the two messages the former job-change actions wrote, leaving the journal intact.
  function restoreJobHistory(p) {
    if (!jobs[p.job]) return;
    if (!p.jobHistory) {
      const previous = [];
      for (const entry of p.career || []) {
        const match = /^(.+?)から(.+?)に(?:転職|職業を変更)。$/.exec(entry.message);
        if (!match) continue;
        for (const name of match.slice(1)) {
          const id = Object.keys(jobs).find(key => jobs[key].name === name);
          if (id) previous.push(id);
        }
      }
      p.jobHistory = [...new Set(previous)];
    }
    if (!p.jobHistory.includes(p.job)) p.jobHistory.push(p.job);
  }
  function restoreCharacter(p) {
    restoreAge(p);
    restoreMorale(p);
    setCharacterNames(p, p);
    p.rank ??= 1;
    p.missingHP ??= 0;
    p.spentMP ??= 0;
    p.deaths ??= 0;
    p.debuffs ??= {};
    p.recovery ??= {};
    p.treatment ??= {};
    restoreAppearance(p);
    p.injury ??= null;
    p.leaveWeek ??= 0;
    p.gambits = Array.isArray(p.gambits) ? p.gambits.slice(0,gambitLimit) : [];
    p.backstory ??= "";
    p.memo ??= "";
    p.career ??= [];
    for (const entry of p.career) {
      // Older journals recorded these outcomes in the event text only.
      const message = entry.message || "";
      if (/^「.+」達成。$/.test(message) || (entry.quest && message.endsWith("から帰還。"))) entry.questSuccess = true;
      if (!entry.bossWin && message.endsWith("を討伐。")) {
        const enemies = /で(.+)を討伐。$/.exec(message)?.[1].split("と") || [];
        if (enemies.some(name => bossNames.has(name))) entry.bossWin = true;
      }
      if (message.startsWith(huntBoss.name+"の合同討伐に参加し、")) entry.huntParticipation = true;
    }
    restoreJobHistory(p);
    p.allocation ??= {hp:0, atk:0, def:0, spd:0};
    p.skills ??= [jobs[p.job].skills[0]];
    return p;
  }
  function entryTraining(job,race,age,firstSkill = jobs[job].skills[0]) {
    const r = species[race];
    const experience = Math.max(0,age-r.adult-3) / r.trainingYears;
    const level = 1 + Math.floor(experience);
    const xp = Math.floor((experience % 1)*20*level**2);
    const slots = Math.min(skillLimit,1+Math.floor(experience/2));
    const skills = [firstSkill,...jobs[job].skills.filter(id => id !== firstSkill)].slice(0,slots);
    return {level,xp,skills};
  }
  function makePerson(id, name, job, trait, pronoun, tone, master = "マスター", ending = "", background = origin(id), firstSkill) {
    const {species,age} = background;
    return restoreCharacter({id, name, job, trait, pronoun, tone, master, ending, species, age,
      ...entryTraining(job,species,age,firstSkill), portrait:"", readyWeek:1});
  }
  function record(p, week, message, fields) {
    // Future feats can award an epithet alongside their career entry.
    if (fields?.epithet) setCharacterNames(p, {nickname:p.nickname, epithet:fields.epithet});
    p.career.push({week, message, ...fields});
  }
  const recordJoining = (p, week) => record(p, week, jobName(p.job,p.sex) + "として入団し、" + p.skills.map(id => abilities[id].name).join("・") + "を習得。");
  const recruit = s => s?.candidate || makePerson("shion", "シオン", "hunter", "careful", "私", "polite");
  const defaultRanks = ["見習い","一人前","熟練","達人","英雄"];
  const examFocuses = {practice:"実技", knowledge:"知識", record:"実績審査", escort:"同行審査"};
  const examLines = {gentle:"緩やか", standard:"標準", strict:"厳格"};
  const examStandards = {gentle:{line:35, renown:1}, standard:{line:55, renown:3}, strict:{line:75, renown:6}};
  const rankName = (s,p) => s.ranks.names[Math.min(p.rank, s.ranks.names.length - 1)];
  const rankLabel = (s,n = 0) => s.ranks.names[n] ?? "第" + (n+1) + "階級（設定で段の追加が必要）";
  const qualifies = (s,p,n = 0) => !!p && Math.min(p.rank,s.ranks.names.length-1) >= n;
  const partyQualifies = (s,ids,n) => ids.length > 0 && ids.every(id => qualifies(s,person(s,id),n));
  const dungeonRank = (id, s = null) => {
    const d = getDungeon(s, id) || dungeons.moss;
    return d.rank ?? d.level - 1;
  };
  function setRankPolicy(s, names, focus, strictness) {
    check(Array.isArray(names) && names.length && names.every(n => typeof n === "string" && n.trim()),
      "階級名を低い順に1行ずつ入力してください。");
    const trimmed = names.map(n => n.trim());
    check(new Set(trimmed).size === trimmed.length, "階級ごとに異なる名前を付けてください。");
    check(Object.hasOwn(examFocuses,focus) && Object.hasOwn(examLines,strictness), "試験の重点と厳しさを選んでください。");
    Object.assign(s.ranks,{names:trimmed,focus,strictness});
    checkGuildPromotion(s);
  }
  const guildGrades = [
    {name:"E"},
    {name:"D", points:8, members:1, score:25, quest:"waystation"},
    {name:"C", points:20, members:2, score:40, quest:"townworks"}
  ];
  const featValues = {clear:5, boss:6, repel:4, raidBoss:6, exam:3, deepBoss:12, starThrone:24, grandHunt:32, subjugation:4, hyakki:14, dungeonSuppress:8, fortBuilt:4, fortRepel:3};
  const seniorRank = 2;
  function recordFeat(s, kind, message, week = s.week) {
    s.guildProgress.feats.unshift({week, kind, message, points:featValues[kind]});
  }
  function guildStanding(s) {
    const progress = s.guildProgress;
    const points = progress.feats.reduce((total,e) => total + e.points, 0);
    const members = s.roster.filter(p => qualifies(s,p,seniorRank)).length;
    const minimum = Math.min(...s.metrics);
    const bonus = Math.min(20,points) + 4*Math.min(2,members);
    return {grade:guildGrades[progress.grade].name, points, members, minimum, bonus,
      score:Math.min(100,minimum+bonus), next:guildGrades[progress.grade+1]};
  }
  function checkGuildPromotion(s) {
    const standing = guildStanding(s);
    for (const grade of guildGrades.slice(s.guildProgress.grade+1)) {
      if (standing.points < grade.points || standing.members < grade.members || standing.score < grade.score) break;
      s.guildProgress.grade++;
      const message = "ギルドランク"+grade.name+"に昇格！ 新しい依頼「"+quests[grade.quest].name+"」が届きました。";
      s.milestones.unshift({week:s.week,guildGrade:grade.name,message});
    }
    discoverByGrade(s);
  }
  function discoverByGrade(s) {
    if (s.guildProgress.grade >= 2)
      discover(s,"spire","ギルドランクCの証を見た王立天文官が、観星塔への登山図を託してくれました。");
  }
  function recordRaidFeats(s,r) {
    const road = roadNames[r.road];
    if (r.repelled) recordFeat(s,"repel",road+"の襲撃を撃退",r.week);
    if (r.hyakki && r.repelled) recordFeat(s,"hyakki",road+"の百鬼夜行を撃退",r.week);
    if (r.herb) recordFeat(s,"raidBoss",road+"の"+(foes[r.bossKind]?.name || "襲撃のヌシ")+"を討伐",r.week);
  }
  function restoreGuildProgress(s) {
    if (s.guildProgress) return;
    s.guildProgress = {grade:0, feats:[]};
    // Reports and active trips are disjoint. A victory at the final fight room
    // identifies a defeated warden even after the unique relic was claimed.
    const trips = [...s.history, ...parties(s).filter(t => t.phase === "explore").map(t => t.trip)];
    for (const trip of trips) {
      const dungeon = dungeons[trip.dungeon];
      if (!dungeon) continue;
      if (trip.cleared) recordFeat(s,"clear",dungeon.name+"を踏破",trip.week);
      if (trip.dungeon === "moss") continue;
      for (const e of trip.log || []) {
        const room = dungeon.rooms[trip.path[e.step]];
        if (room?.event === "fight" && room.depth === dungeon.floors && e.message === "勝利。鉱石2個を回収。")
          recordFeat(s,"boss",dungeon.name+"の"+foes.warden.name+"を討伐",trip.week);
      }
    }
    for (const r of s.raids.reports) recordRaidFeats(s,r);
    for (const p of [...s.roster,...s.registry,...s.alumni])
      for (const e of p.career || [])
        if (e.exam) recordFeat(s,"exam",p.name+"："+e.message,e.week);
    s.guildProgress.feats.sort((a,b) => b.week-a.week);
    checkGuildPromotion(s);
  }
  const fame = s => s.metrics[0] + s.ranks.renown + Math.max(0,Math.floor((s.metrics[1]-50)/5));
  const uniqueVisitInterval = 12;
  const uniqueGuests = {
    shusai:{species:"human", age:58, name:"シュウサイ", job:"swordmaster", trait:"careful", pronoun:"拙者", tone:"normal", ending:"でござる",
      rank:3, level:4, story:"諸国の道場を巡る剣豪。立ち合う前に、相手の足運びを見る。", invitation:"名声12以上で特別な来訪の候補になります。討伐勝利を記録した隊に力を貸します。",
      letter:"剣豪シュウサイが道場からの帰りに立ち寄った。「この町の剣筋、拙者にも見せてくだされ」",
      meet:s => fame(s) >= 12, join:s => s.history.some(r => r.wins > 0)},
    yuria:{species:"elf", age:86, name:"ユーリア", job:"princess", trait:"kind", pronoun:"わたくし", tone:"polite", ending:"ですわ",
      rank:3, level:4, story:"領民を守るため旅に出た姫騎士。盾には故郷の白百合を刻んでいる。", invitation:"名声20以上で特別な来訪の候補になります。宿屋を備え、信用70以上のギルドへの所属を望んでいます。",
      letter:"姫騎士ユーリアから白百合の封書が届いた。「領民を託せるギルドと聞き、参りましたわ」",
      meet:s => fame(s) >= 20, join:s => s.metrics[1] >= 70 && hasInn(s)},
    riina:{species:"human", age:27, name:"リィナ", job:"exorcist", trait:"careful", pronoun:"私", tone:"polite", ending:"です",
      rank:3, level:4, story:"封じ札を携え、街道の祠を巡る忍び。足が速く、鍛えた精神で詠唱攻撃に耐え、封印の呪いを祓う。",
      invitation:"名声16以上で特別な来訪の候補になります。「苔むす森の洞」を踏破したギルドに力を貸します。",
      letter:"退魔忍リィナがホールを訪れた。「森の祠に魔の気配があります。苔むす森の洞を踏破した方に、封じ札を託したいのです」",
      pledge:"苔むす森の洞を踏破した隊とともに、森の祠を守ると誓った。",
      meet:s => fame(s) >= 16, join:s => dungeonOpen(s,"canal")},
    yukina:{species:"human", age:25, name:"ユキナ", job:"miko", trait:"kind", pronoun:"私", tone:"polite", ending:"です",
      rank:2, level:4, story:"山の社から里へ薬草を届ける巫女。魔力を鈴の音にのせて傷を癒やす。呪いの祭壇では御幣を振り、MPを2使って仲間ひとりの封印や鈍重の呪いを防ぐ。",
      invitation:"名声18以上で特別な来訪の候補になります。錬金術師の店が営業している町で専属契約に応じます。",
      letter:"巫女ユキナが薬草を携えてホールを訪れた。「山の社で摘んだ薬草です。錬金術師さんのお店が開いたら、私もここで旅の方々の傷を癒やしたいのです」",
      pledge:"町の錬金術師に薬草を届け、隊の癒やし手を務めることになった。",
      meet:s => fame(s) >= 18, join:s => hasWorkingShop(s,"alchemy")},
    jobava:{species:"human", age:45, name:"ジョバヴァ", job:"overlord", trait:"bold", pronoun:"余", tone:"normal", ending:"",
      rank:3, level:5, story:"かつて大軍を率いた王。今も自分の足で隊を率い、無事に指揮を終えると帰還した隊員の士気を4上げる。戦場では号令で仲間の足を速める。",
      invitation:"名声22以上で特別な来訪の候補になります。町への襲撃を一度でも撃退すると契約できます。",
      letter:"覇王ジョバヴァが広場に立った。「余が見たいのは城壁の高さではない。この町を守り抜いた者たちの顔だ」",
      pledge:"襲撃を退けた守備隊と肩を並べ、町の明日を守ると誓った。",
      meet:s => fame(s) >= 22, join:s => s.raids.reports.some(r => r.repelled)},
    tanaka:{species:"human", age:36, name:"タナカ", job:"salaryman", trait:"careful", pronoun:"私", tone:"polite", ending:"です",
      rank:2, level:3, story:"見積もりと交渉を任されてきた会社員。付箋だらけの帳簿はいつも正確。町で働ける間は、来訪者との契約交渉の評価に15を加える。",
      invitation:"名声14以上で特別な来訪の候補になります。依頼を一件でも達成したギルドと契約します。",
      letter:"サラリーマンのタナカから名刺が届いた。「初めまして。達成済みの依頼書を一枚拝見できますか。次の契約からお手伝いします」",
      pledge:"達成済みの依頼書に目を通し、ギルドの交渉役を引き受けた。",
      meet:s => fame(s) >= 14, join:s => s.history.some(r => r.success)},
    shiina:{species:"human", age:23, name:"シイナ", job:"idol", trait:"bold", pronoun:"私", tone:"casual", ending:"",
      rank:2, level:3, story:"街角を舞台に変える歌い手。町で活動できる週は広場で歌い、町にいる所属冒険者の士気を5、ギルドの満足度を2上げる。",
      invitation:"名声19以上で特別な来訪の候補になります。満足度70以上の町で専属契約に応じます。",
      letter:"アイドルのシイナが広場で歌っている。「みんなの好きな歌を教えて！　笑顔の集まるこの町を、私の舞台にしたいな」",
      pledge:"広場に集まった笑顔に迎えられ、この町で歌い続けることにした。",
      meet:s => fame(s) >= 19, join:s => s.metrics[3] >= 70},
    goto:{species:"human", age:42, name:"ゴトウ", job:"chef", trait:"kind", pronoun:"俺", tone:"normal", ending:"",
      rank:2, level:3, story:"旅の厨房を渡り歩いた料理人。町で働ける週は営業中の宿屋か食べ物屋でまかないを作る。町にいる所属冒険者のHP・MP回復率を10ポイント、満足度を2上げる。",
      invitation:"名声10以上で特別な来訪の候補になります。宿屋か食べ物屋が営業していれば契約できます。",
      letter:"料理人ゴトウが木のおたまを提げてやってきた。「宿か食堂のかまどを貸してくれ。帰ってきた連中に温かいものを出したいんだ」",
      pledge:"町のかまどを預かり、冒険者の帰りをまかないで迎えることになった。",
      meet:s => fame(s) >= 10, join:s => hasInn(s) || hasWorkingShop(s,"kitchen")},
    meniya:{species:"human", age:28, name:"メニーヤ", job:"dancer", trait:"bold", pronoun:"私", tone:"casual", ending:"",
      rank:2, level:3, story:"旅の一座で扇の舞を磨いた踊り子。扇先で敵の視線を誘い、仲間に踏み込む隙を作る。",
      invitation:"名声17以上で特別な来訪の候補になります。同じ遠征から2人以上が無事に帰った記録があれば契約できます。",
      letter:"踊り子メニーヤから朱い扇が届いた。「帰ってくる隊の足音って、広場の向こうからでも分かるの。今度は私もその輪に入れてくれる？」",
      pledge:"隊の帰還を広場で迎え、次は仲間と足並みをそろえて踊ると約束した。",
      meet:s => fame(s) >= 17, join:s => s.history.some(r => r.unit?.filter(u => u.state === "ok").length >= 2)}
  };
  const regularNames = ["ナギ","ベルタ","カイ","リタ","アオ","リゼ","ダン","エマ","ソラ","ユノ","レン","ネネ","トワ","イオ","メル","ジン","アニカ","セナ","キリ","ロイ"];
  function createRegistry(s) {
    const otherGuilds = [["海灯ギルド","波の子","潮読み","灯守"],["銀峰ギルド","山の芽","尾根歩き","峰守"]];
    const people = regularNames.map((name,i) => {
      const p = makePerson("guest-"+i,name,regularJobs[i%regularJobs.length],Object.keys(traits)[Math.floor(i/3)%4],"私","normal");
      p.rank = i%3;
      p.level = Math.max(p.level,p.rank+1);
      const guild = otherGuilds[i%otherGuilds.length];
      p.backstory = guild[0]+"で「"+guild[p.rank+1]+"」の階級を授かった。";
      return p;
    });
    return people.filter(p => !knownPerson(s,p.id));
  }
  function restoreGuildRegister(s) {
    s.ranks ??= {names:[...defaultRanks], focus:"practice", strictness:"standard", renown:0};
    s.registry ??= createRegistry(s);
    for (const [id,d] of Object.entries(uniqueGuests)) {
      if (knownPerson(s,id) || s.registry.some(p => p.id === id)) continue;
      const p = makePerson(id,d.name,d.job,d.trait,d.pronoun,d.tone,"マスター",d.ending);
      Object.assign(p,{rank:d.rank, level:Math.max(p.level,d.level), backstory:d.story});
      if (p.job === "dancer") p.gambits = preset(p,"attack");
      s.registry.push(p);
    }
    s.registry.forEach(restoreCharacter);
    s.market ??= {gold:0, herb:0, ore:0, returns:[]};
    s.milestones ??= [];
    if (!s.uniqueVisitWeeks) {
      s.uniqueVisitWeeks = {};
      // Earlier saves recorded first letters and guest missions, but not each arrival.
      for (const p of [...s.registry,...s.roster,...s.alumni]) {
        if (!uniqueGuests[p.id]) continue;
        if (s.visitors?.includes(p.id)) s.uniqueVisitWeeks[p.id] = s.week;
        else {
          for (const e of p.career) {
            const joined = e.message?.startsWith(p.name+"が仲間になった。");
            if (e.firstVisit || e.quest || joined) s.uniqueVisitWeeks[p.id] = e.week;
            if (joined) break; // Later quests belong to a guild member, not a visitor.
          }
        }
      }
    }
    if (!s.visitors) welcomeVisitors(s);
  }
  function welcomeVisitors(s) {
    const previous = new Set(s.visitors);
    const regulars = s.registry.filter(p => !uniqueGuests[p.id]);
    const count = Math.min(regulars.length, 1 + Math.floor(fame(s)/8) + (s.town.landmark === "exchange" ? 3 : 0));
    const newcomers = regulars.filter(p => !previous.has(p.id));
    const familiar = regulars.filter(p => previous.has(p.id));
    const duty = s.raids?.active?.assignments || s.raids?.warning?.assignments || {};
    s.visitors = regulars.filter(p=>previous.has(p.id) && duty[p.id]).map(p=>p.id);
    const returning = familiar.filter(p=>!s.visitors.includes(p.id));
    while (s.visitors.length < count) {
      const pool = newcomers.length ? newcomers : returning;
      const [p] = pool.splice(Math.floor(Math.random()*pool.length),1);
      s.visitors.push(p.id);
    }
    const guide = regulars.find(p => s.visitors.includes(p.id) && !previous.has(p.id));
    if (s.discoveries && guide && fame(s) >= 18)
      discover(s,"mine","ギルドの評判を聞いて訪れた"+guide.name+"が、琥珀を運んだ古い鉱車道を教えてくれました。",null,true);
    // A guest assigned to guard duty stays until relieved. This is the same visit.
    const guards = s.registry.filter(p => uniqueGuests[p.id] && previous.has(p.id) && duty[p.id]);
    if (guards.length) {
      s.visitors.push(...guards.map(p => p.id));
      return;
    }
    const visits = s.uniqueVisitWeeks;
    if (s.week - Math.max(0,...Object.values(visits)) < uniqueVisitInterval) return;
    const candidates = s.registry.filter(p => uniqueGuests[p.id]?.meet(s));
    candidates.sort((a,b) => (visits[a.id] || 0) - (visits[b.id] || 0));
    const guest = candidates[0];
    if (!guest) return;
    const first = !visits[guest.id];
    const message = first ? uniqueGuests[guest.id].letter : jobName(guest.job,guest.sex) + guest.name + "が再びホールを訪れました。";
    s.visitors.push(guest.id);
    visits[guest.id] = s.week;
    if (first) record(guest,s.week,message,{firstVisit:true});
    s.morningMail.unshift({week:s.week,sender:guest.name,message,specialVisit:guest.id});
    queueNotice(s,"visit",guest,jobName(guest.job,guest.sex)+"の"+guest.name+"が"+(first ? "初めて" : "再び")+"町を訪れました。");
  }
  function queueNotice(s,kind,p,message) {
    s.eventNotices.push({kind,personId:p.id,week:s.week,message});
  }
  const visitorList = s => s.registry.filter(p => s.visitors.includes(p.id));
  function startGuestMissions(s) {
    if (s.town.repairs?.hall) return false;
    let changed = false;
    for (const p of visitorList(s)) {
      if (p.mission || p.injury || s.raids?.active || s.raids?.warning?.assignments?.[p.id]) continue;
      if (assignGuestSubjugation(s,p)) {
        changed = true;
        continue;
      }
      const eligible = postedQuests(s,false).filter(id => qualifies(s,p,quests[id].rank));
      const quest = eligible[Math.floor(Math.random()*eligible.length)];
      const dungeon = Object.keys(dungeons).filter(id => !dungeons[id].material && dungeonOpen(s,id) && qualifies(s,p,dungeonRank(id,s))).at(-1);
      p.mission = {week:s.week, quest, dungeon};
      changed = true;
    }
    return changed;
  }
  function settleGuestMissions(s) {
    startGuestMissions(s);
    s.market.returns = [];
    for (const p of visitorList(s)) {
      if (!p.mission) continue;
      if (p.mission.subjugationId) {
        resolveGuestSubjugation(s,p);
        delete p.mission;
        continue;
      }
      const {quest,dungeon} = p.mission, q = quests[quest];
      const gold = Math.floor(q.reward/10);
      s.market.gold += gold;
      s.market[q.item]++;
      s.market.returns.push({name:p.name, quest, dungeon, gold});
      const dName = getDungeon(s,dungeon)?.name || dungeon;
      record(p,s.week,"「"+q.name+"」を終え、"+dName+"から帰還。",{quest,questSuccess:true});
      p.contacts = (p.contacts || 0)+1;
      delete p.mission;
    }
  }
  function collectMarket(s) {
    const m = s.market;
    check(m.gold || m.herb || m.ore, "受け取れる分け前がありません。");
    s.gold += m.gold;
    s.stock.herb += m.herb;
    s.stock.ore += m.ore;
    m.gold = m.herb = m.ore = 0;
  }
  function seniorExam(s,p,next) {
    const tier = next-2; // 達人 = 1、英雄 = 2。追加した段位も同じ順で評価する。
    const questsWon = p.career.filter(e => e.questSuccess).length;
    const bossWins = p.career.filter(e => e.bossWin).length;
    const hunts = p.career.filter(e => e.huntParticipation).length;
    const defenses = s.raids.reports.filter(r => {
      const c = r.contributions?.[p.id];
      return c && (c.damage > 0 || c.support > 0 || c.delay > 0);
    }).length;
    const feats = bossWins + defenses + hunts;
    const specialty = Math.max(...["atk","magic","dex"].map(key => outfittedStat(s,p,key)));
    const power = specialty + outfittedStat(s,p,"def");
    const levelNeeded = 4*tier, powerNeeded = 22+12*(tier-1);
    const requirements = [
      {label:"レベル",current:p.level,needed:levelNeeded},
      {label:"戦力",current:power,needed:powerNeeded},
      {label:"個人功績",current:2*questsWon+4*feats,needed:6*tier*(tier+1)},
      {label:"最深到達層",current:deepest(p),needed:Math.min(9,5+3*(tier-1))}
    ];
    if (tier > 1) requirements.push({label:"ボス討伐・襲撃防衛への貢献・合同討伐参加の合計",current:feats,needed:2*(tier-1)});
    return {requirements, margin:power-powerNeeded+2*(p.level-levelNeeded)-5*tier};
  }
  function examStatus(s,p) {
    const next = p.rank+1, experience = p.career.filter(e => e.quest).length;
    const weights = {
      practice:stat(p,"atk") + stat(p,"def"),
      knowledge:p.skills.length*6 + maxMP(p),
      record:experience*6, escort:deepest(p)*4 + stat(p,"def")
    };
    const {line,renown} = examStandards[s.ranks.strictness];
    const senior = next >= 3 && next < s.ranks.names.length ? seniorExam(s,p,next) : null;
    const requirements = senior?.requirements || [];
    const qualified = requirements.every(r => r.current >= r.needed);
    const score = senior ? 55 + senior.margin + Math.min(15,Math.floor(weights[s.ranks.focus]/3))
      : 36 + 7*p.level + weights[s.ranks.focus] - 5*next;
    const chance = qualified ? Math.max(5, Math.min(95,50+score-line+(s.town.landmark === "academy" ? 20 : 0))) : 0;
    let reason = "";
    if (next >= s.ranks.names.length) reason = "現在の最高階級です。";
    else if (p.mission || awayMember(s,p.id) || !available(s,p)) reason = "町で活動できる週に受験できます。";
    else if (p.examWeek === s.week) reason = "再受験は翌週からです。";
    else if (!qualified) reason = "受験条件をすべて満たすと受験できます。";
    else if (!senior && p.level < next && experience < next-1) reason = "Lv."+next+" または依頼参加"+(next-1)+"回で受験できます。";
    return {reason,next,chance,renown,requirements};
  }
  function takeExam(s,id) {
    const p = person(s,id) || visitorList(s).find(v => v.id === id);
    check(p,"受験者が町にいません。");
    const {reason,next,chance,renown} = examStatus(s,p);
    check(!reason,reason);
    const pass = Math.random()*100 < chance;
    p.examWeek = s.week;
    if (pass) { p.rank = next; s.ranks.renown += renown; }
    const message = rankLabel(s,next)+"への昇級試験（"+examFocuses[s.ranks.focus]+"・"+examLines[s.ranks.strictness]+"）に"+(pass?"合格。":"不合格。");
    record(p,s.week,message,{exam:pass});
    if (pass) {
      recordFeat(s,"exam",p.name+"："+message);
      checkGuildPromotion(s);
    }
    return message;
  }
  const offers = {basic:{name:"支度金",gold:30}, generous:{name:"厚遇の支度金",gold:75}, premium:{name:"特別支度金",gold:150}};
  function recruitmentPremium(p) {
    // Shion's starting rank is 一人前. Her initial offer stays at 50G.
    const rank = Math.max(0,(p.rank || 0) - (p.id === "shion" ? 1 : 0));
    const career = p.career || [];
    const completed = Math.max(p.contacts || 0, career.filter(e => e.quest).length);
    const exams = career.filter(e => e.exam).length;
    return 8*rank**2 + 3*(p.level-1)**2 + 6*(completed+exams) + (uniqueGuests[p.id] ? 60 : 0);
  }
  const recruitmentAllowance = p => Math.ceil(recruitmentPremium(p)/11);
  const weeklyWage = (p,allowance = p.contractAllowance || 0) => 10 + 2*p.level + allowance;
  const offerPrice = (p,offer) => offers[offer].gold + recruitmentPremium(p);
  const hireCost = p => p.level*50 + recruitmentPremium(p);
  const payroll = s => s.roster.reduce((sum,p) => sum + weeklyWage(p),0);
  const weeklyAllowances = s => s.roster.reduce((sum,p) => sum + (p.contractAllowance || 0),0);
  const wagesQuoted = s => parties(s).some(t => t.trip?.week === s.week);
  function hireStatus(s,p) {
    const price = hireCost(p);
    let reason = "";
    if (knownPerson(s,p.id)) reason = "すでに入団した冒険者です。";
    else if (weekStarted(s)) reason = "雇用はその週の最初の出発前にできます。";
    else if (guildGold(s) < price) reason = "雇用費があと"+(price-guildGold(s))+"G必要です。";
    return {price,wage:weeklyWage(p,recruitmentAllowance(p)),reason};
  }
  const workingInTown = (s,id) => available(s,person(s,id)) && !awayMember(s,id);
  function scoutStatus(s,p,offer) {
    const unique = uniqueGuests[p.id];
    const price = offerPrice(p,offer);
    const negotiation = workingInTown(s,"tanaka") ? 15 : 0;
    const storyBonus = s.characterEvents?.visitBonus?.[p.id] || 0;
    const score = offers[offer].gold + Math.floor(s.metrics[1]/2) + Math.min(40,fame(s)) + 8*(p.contacts || 0) + negotiation + storyBonus;
    const required = 65 + p.rank*18 + Math.min(12,p.level-1) + (unique ? 30 : 0);
    const refusal = score < required ? "交渉評価があと"+(required-score)+"点必要です。提示額を上げるか、町での依頼実績やギルドの信用・名声を積みましょう。" : "";
    const qualified = !unique || unique.join(s);
    let reason = "";
    if (p.mission) reason = "依頼で遠征中です。";
    else if (!qualified) reason = unique.invitation;
    else if (guildGold(s) < price) reason = "支度金があと"+(price-guildGold(s))+"G必要です。";
    return {reason,accepts:!refusal,refusal,qualified,price,wage:weeklyWage(p,recruitmentAllowance(p)),negotiation,storyBonus};
  }
  function scout(s,id,offer) {
    const p = visitorList(s).find(p => p.id === id);
    check(p && Object.hasOwn(offers,offer),"来訪中の一般冒険者と契約条件を選んでください。");
    const {reason,refusal,price,wage} = scoutStatus(s,p,offer);
    check(!reason,reason);
    if (refusal) {
      record(p,s.week,"支度金"+price+"Gの提示を辞退。"+refusal);
      return false;
    }
    s.gold -= price;
    p.contractAllowance = recruitmentAllowance(p);
    s.visitors = s.visitors.filter(v => v !== id);
    s.registry = s.registry.filter(v => v.id !== id);
    s.roster.push(p);
    const message = p.name+"が仲間になった。"+(uniqueGuests[id]?.pledge || "専属契約を結び、所属冒険者になった。")+" 支度金"+price+"G、契約時の週給"+wage+"G。";
    record(p,s.week,message);
    s.milestones.unshift({week:s.week,message});
    checkGuildPromotion(s);
    return true;
  }
  function initial() {
    const s = {
      clock:{elapsed:0,paused:false,speed:1}, chatterRate:"quiet", alumni:[], morningMail:[], eventNotices:[], priority:"safe", decisionWeek:0, leaveWeek:0,
      guildProfile: profileFor(0), partyProfile: profileFor(1), allowStatReset:true,
      extraParties: [], selectedParty: 1, town: { plots: {}, food: 0, landmark:null, taxHistory:[] }, week: 1, phase: "prep", gold: 240, roster: [
        makePerson("mina", "ミナ", "sword", "bold", "あたし", "casual"),
        makePerson("gald", "ガルド", "guard", "kind", "俺", "normal", "マスター", "だな"),
        makePerson("popo", "ポポ", "healer", "shy", "ぼく", "polite", "マスターさん", "ですぅ…")
      ], party: ["mina", "gald", "popo"], leader: "mina", quest: "herb", dungeon:"moss", policy: "safe", meds: 0,
      stock: { herb: 0, ore: 0 }, research: 0, weapon: false, wielder: null,
      discoveries:{moss:null}, guildProgress:{grade:0,feats:[]}, unlocked: false, outcomes: [], metrics: [0, 50, 100, 60], trip: null, history: []
    };
    s.children = [];
    s.bonds = {};
    s.marriages = [];
    s.calendar = newCalendar(weeksPerYear);
    s.candidate = recruit();
    s.roster.forEach(p => recordJoining(p, s.week));
    restoreWorkshops(s);
    restoreRaids(s);
    restoreGuildRegister(s);
    restoreEndgame(s);
    restoreTerritories(s);
    restoreMonsterEvents(s);
    restoreForts(s);
    restoreCharacterEvents(s);
    return s;
  }
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const prep = s => check(s.phase === "prep", "準備中に操作できます。");
  const person = (s, id) => s.roster.find(p => p.id === id);
  const knownPerson = (s,id) => person(s,id) || s.alumni.find(p => p.id === id);
  const maxMP = p => stat(p,"spirit");
  const currentHP = (s,p) => Math.max(0, outfittedStat(s,p,"hp") - p.missingHP);
  const currentMP = p => Math.max(0, maxMP(p) - p.spentMP);
  function stat(p,key) {
    const r = raceOf(p), job = jobs[p.job];
    const caster = ["healer","cleric","mage","sage","druid"].includes(p.job);
    const base = job[key] ?? ({magic:caster ? 10 : 5, spirit:caster ? 16 : 10, dex:job.forage ? 10 : 6})[key];
    const step = key === "spirit" ? 2 : base/10;
    const trained = base + (p.level-1)*step*r.growth[key];
    const inherited = p.aptitude === key ? statGains[key] || 1 : 0;
    const value = trained + inherited + (r.innate[key] || 0) + (p.allocation?.[key] || 0)*(statGains[key] || 0);
    let modifier = 1;
    for (const [kind,bonus] of Object.entries(p.debuffs || {}))
      if (debuffs[kind]?.axes.includes(key)) modifier *= (.5 + bonus/100);
    return Math.max(1,Math.floor(value * (100-(p.frailty || 0))/100 * modifier));
  }
  const skillAxis = {ember:"magic",flare:"magic",renew:"magic",aid:"magic",prayer:"magic",ward:"spirit",
    aim:"dex",volley:"dex",scout:"dex",wind:"dex",sealStrike:"spirit",shrinePrayer:"magic",
    appraise:"dex",encore:"spirit",hotSoup:"dex",fanFeint:"dex",elixir:"dex",benediction:"magic",shuriken:"dex",
    starfire:"magic",spiritFang:"magic",piercingArrow:"dex",hymn:"spirit",abyss:"magic",astralLight:"magic",
    spiritVeil:"spirit",skyArrow:"dex",salvation:"magic",shadowFang:"dex"};
  function abilityPower(p,id,effect) {
    const power = abilities[id]?.[effect] || 0;
    const axis = skillAxis[id];
    return power && axis ? power + Math.max(0,Math.floor((stat(p,axis)-10)/3)) : power;
  }
  const spellDefense = p => (raceOf(p).innate.resist || 0) + Math.max(0,Math.floor((stat(p,"spirit")-16)/3));
  const spentPoints = p => Object.values(p.allocation).reduce((total, n) => total + n, 0);
  const freePoints = p => 2 * p.level - spentPoints(p);
  function trainingMember(s, id) {
    const p = person(s, id);
    check(p && !awayMember(s,id), "育成はギルドにいる仲間が対象です。");
    return p;
  }
  function allocate(s, id, key) {
    const p = trainingMember(s,id);
    check(Object.hasOwn(statGains,key) && freePoints(p) > 0, "能力と残りポイントを確認してください。");
    p.allocation[key]++;
  }
  function resetAllocation(s, id) {
    const p = trainingMember(s,id);
    check(s.allowStatReset && spentPoints(p) && guildGold(s) >= resetCost, "振り直しの設定・配分・資金を確認してください。");
    s.gold -= resetCost;
    for (const key of Object.keys(statGains)) p.allocation[key] = 0;
  }
  function learnableSkills(p,s) {
    const advanced = s?.town.landmark === "academy" ? jobs[academyCourses[p.job]]?.skills || [] : [];
    return [...new Set([...jobs[p.job].skills, ...advanced, ...(p.skillTalent ? [p.skillTalent] : [])])];
  }
  function learnAbility(s, id, skill) {
    const p = trainingMember(s,id);
    check(learnableSkills(p,s).includes(skill) && !p.skills.includes(skill) && p.skills.length < skillLimit, "現在の職業・習得済みスキル・空き枠を確認してください。");
    p.skills.push(skill);
    record(p, s.week, abilities[skill].name + "を習得。");
  }
  function promotionStatus(p, target) {
    const job = jobs[target], history = p.jobHistory || [p.job];
    if (jobs[p.job].tier == null || job?.tier == null)
      return {missing:["固有職は転職できません。"]};
    if (p.job === target) return {missing:["現在の職業です。"]};
    if (history.includes(target) || job.tier === 1) return {missing:[]};
    if (!job.from) return {missing:["経験済みの職業だけ復職できます。"]};

    const missing = [], name = id => jobName(id,p.sex);
    const level = tierLevels[job.tier];
    if (p.level < level) missing.push(`Lv.${level}まであと${level-p.level}`);
    if (!job.from.includes(p.job)) missing.push(job.from.map(name).join("／")+"から転職する");
    for (const id of job.requires || []) {
      if (!history.includes(id)) missing.push(name(id)+"を経験する");
    }
    if (job.otherAdvanced && !history.some(id => jobs[id]?.tier === 3 && id !== "paladin"))
      missing.push("聖騎士以外の上級職を1職経験する");
    return {missing};
  }
  function changeJob(s,p,target,verb) {
    const old = p.job;
    p.job = target;
    if (!p.jobHistory.includes(target)) p.jobHistory.push(target);
    record(p,s.week,jobName(old,p.sex)+"から"+jobName(target,p.sex)+"に"+verb+"。");
  }
  function promote(s, id, target) {
    const p = trainingMember(s,id);
    target ??= jobs[p.job].next;
    check(target && Object.hasOwn(jobs,target),"転職先を選んでください。");
    const {missing} = promotionStatus(p,target);
    check(!missing.length,"転職条件を満たしていません。"+missing.join(" ／ "));
    changeJob(s,p,target,"転職");
  }
  const fitWeek = p => Math.max(p.readyWeek,p.recovery?.pregnancy || 0);
  const available = (s, p) => !!p && !p.departure && fitWeek(p) <= s.week && p.leaveWeek !== s.week && p.scoutWeek !== s.week && !isGarrisoned(s, p.id);
  const damage = (atk, factor, def) => Math.max(1, Math.floor(atk * factor - def * 0.5));
  // The original top-level party remains party 1, including in existing saves.
  const maxParties = 5;
  const parties = s => [s, ...(s.extraParties || [])];
  const partyNumber = (s, team) => parties(s).indexOf(team) + 1;
  const anyAway = s => parties(s).some(team => team.phase === "explore");
  const weekStarted = s => parties(s).some(team => team.phase !== "prep");
  const unlockCost = s => 50 * parties(s).length;
  function postedQuests(s, includeSpecial = true) {
    return [...(s.unlocked ? ["order", "survey", "vault", "crown"] : []), "herb", "ore",
      ...["provisions", "tools", "garden"].slice(0, Math.max(0, parties(s).length - 2)),
      ...guildGrades.slice(1,s.guildProgress.grade+1).map(grade => grade.quest),
      ...(includeSpecial && s.unlocked ? ["hunt","escort"] : [])];
  }
  const claimed = (s, id, team) => parties(s).some(other =>
    other !== team && other.phase !== "prep" && other.trip.quest === id);
  function unlockParty(s) {
    const count = parties(s).length, price = unlockCost(s);
    check(count < maxParties && guildGold(s) >= price, "増隊に必要な資金または編成枠を確認してください。");
    const team = { partyProfile:profileFor(count + 1), priority:"safe", decisionWeek:0, leaveWeek:0, phase:"prep", party:[], leader:null, policy:"safe", meds:0, quest:"herb", dungeon:"moss", trip:null };
    const existing = parties(s);
    restorePurse(team);
    (s.extraParties ??= []).push(team);
    team.quest = postedQuests(s).find(id => !existing.some(other => other.quest === id)) || "herb";
    s.gold -= price;
    return count + 1;
  }
  // Each turn in a daily save becomes the same numbered week. This keeps
  // relative deadlines, past reports and partially completed turns together.
  const legacyDates = {day:"week", readyDay:"readyWeek", leaveDay:"leaveWeek", morningDay:"decisionWeek",
    dispatchedDay:"dispatchedWeek", expiresDay:"expiresWeek", answeredDay:"answeredWeek"};
  function migrateDailyDates(entry) {
    if (!entry || typeof entry !== "object") return;
    for (const [key, value] of Object.entries(entry)) {
      if (Object.hasOwn(legacyDates,key) && Number.isInteger(value)) {
        entry[legacyDates[key]] = value;
        delete entry[key];
      } else if (typeof value === "object") migrateDailyDates(value);
    }
  }
  // Only rename generated order labels in old journals, keeping character names intact.
  function restoreOrderMessages(entries) {
    for (const entry of entries || []) {
      if (entry.combat?.rule || entry.rule)
        entry.message = entry.message.replace(/^ガンビット(?=\d+「)/, "戦術オーダー");
      entry.message = entry.message.replace(/のガンビットで撤退(?=。(?:未達のため納品なし|.+個を自動納品)。$)/, "の戦術オーダーで撤退");
    }
  }
  function restore(s) {
    if (s?.week == null && Number.isInteger(s?.day)) migrateDailyDates(s);
    check(s && Array.isArray(s.roster) && Array.isArray(s.history) && Number.isInteger(s.week), "保存データを確認してください。");
    s.clock ??= {elapsed:0,paused:false};
    if (!Object.hasOwn(chatterRates,s.chatterRate)) s.chatterRate = "quiet";
    if (!weekSpeeds.includes(s.clock.speed)) s.clock.speed = 1;
    // Older saves without a mailbox may already be past this week's departure.
    if (!s.morningMail && s.clock.elapsed >= departureDelay) s.clock.dispatchedWeek = s.week;
    s.children ??= [];
    s.bonds ??= {};
    s.marriages ??= [];
    s.calendar ??= newCalendar(calendarUnits);
    s.alumni ??= [];
    for (const p of [...s.children,...s.roster,...s.alumni]) {
      if (/^child-\d+$/.test(p.id)) s.nextChildId = Math.max(s.nextChildId || 1,Number(p.id.slice(6))+1);
    }
    s.morningMail ??= [];
    s.eventNotices ??= [];
    s.extraParties ??= [];
    s.allowStatReset ??= true;
    const legacyMembers = new Set(s.roster.filter(p => !p.career).map(p => p.id));
    if (knownPerson(s,"shion")) delete s.candidate;
    else s.candidate = restoreCharacter(s.candidate || recruit());
    s.roster.forEach(restoreCharacter);
    s.children.forEach(restoreCharacter);
    for (const p of s.alumni) {
      restoreAppearance(p);
      restoreAge(p);
      restoreJobHistory(p);
      if (p.departure?.kind === "retired") p.retiredWeek ??= p.departure.week;
      p.career ??= [];
      p.rank ??= 1;
      restoreMorale(p);
      setCharacterNames(p, p);
    }
    s.town ??= {plots:{},food:0};
    s.town.taxHistory ??= [];
    if (!Object.hasOwn(landmarks,s.town.landmark)) s.town.landmark = null;
    restoreGuildRegister(s);
    check(Array.isArray(s.extraParties) && parties(s).length <= maxParties && parties(s).every(team =>
      team && Array.isArray(team.party) && ["prep","explore","report"].includes(team.phase) &&
      (team.phase === "prep" || team.trip)), "遠征の保存データを確認してください。");
    s.selectedParty = Number.isInteger(s.selectedParty) && parties(s)[s.selectedParty - 1] ? s.selectedParty : 1;
    restoreWorkshops(s);
    restoreRaids(s);
    s.guildProfile = profileFor(0, s.guildProfile);
    for (const [index, team] of parties(s).entries()) {
      team.partyProfile = profileFor(index + 1, team.partyProfile);
      team.priority ??= "safe";
      team.decisionWeek ??= 0;
      team.leaveWeek ??= 0;
      const t = team.trip, c = t?.pending;
      team.dungeon ??= "moss";
      if (t && !t.path) {
        t.dungeon = "moss";
        t.path = oldPath(t.steps, t.route === "pass");
      }
      if (team.phase === "explore") {
        if (t.quote.tributeRate === undefined) {
          t.quote.tributeRate = s.tributeRate;
          t.quote.tribute = Math.floor(t.quote.reward * s.tributeRate / 100);
          t.quote.partyReward = t.quote.reward - t.quote.tribute;
        }
        for (const u of t.unit) u.mp ??= currentMP(person(s,u.id));
        for (const u of t.unit.filter(u => legacyMembers.has(u.id))) {
          const p = person(s, u.id);
          recordDeparture(p, t);
          recordDepth(p, t);
        }
      }
      if (team.phase === "report") {
        for (const u of t.unit) {
          const p = person(s,u.id);
          if (p && u.mp == null) {
            p.missingHP = Math.max(0,outfittedStat(s,p,"hp") - u.hp);
            u.mp = currentMP(p);
          }
        }
      }
      if (t?.fight && !t.fight.enemies) {
        const f = t.fight, e = newFoe("enemy","boar");
        e.hp = f.hp;
        Object.assign(f,{enemies:[e],guards:{},haste:{},shaken:{}});
        delete f.hp;
      }
      if (t?.fight) t.fight.covers ??= {};
      restoreOrderMessages(t?.log);
      restoreOrderMessages(t?.effects);
      if (!c) continue;
      c.priority ??= c.type === "crisis" ? "urgent" : "normal";
      c.expiresWeek ??= s.week + 1;
      const entry = t.log.findLast(e => e.message.endsWith(c.line));
      if (entry) entry.letter = { ...c };
    }
    for (const r of s.history) {
      if (r.reason) r.reason = r.reason.replace(/のガンビットで撤退$/, "の戦術オーダーで撤退");
      restoreOrderMessages(r.log);
      r.partyNumber ??= 1;
      if (!r.path) {
        const steps = r.log.at(-1)?.step || 0;
        const rocky = r.log.some(e => e.message.includes(" → 岩場の近道へ。"));
        Object.assign(r, tripResult("moss", oldPath(steps, rocky)));
      }
    }
    restoreDiscoveries(s);
    restoreGuildProgress(s);
    restoreEndgame(s);
    restoreTerritories(s);
    restoreMonsterEvents(s);
    restoreForts(s);
    restoreCharacterEvents(s);
    discoverByGrade(s);
    expireCalls(s);
    applyReadyFormations(s);
    return s;
  }
  const reportFor = (s, team) => s.history.find(r => r.week === s.week && (r.partyNumber ?? 1) === partyNumber(s, team));
  function setQuest(s, id, team = s, ids = team.party) {
    prep(team);
    validateQuest(s,id,team,ids);
    team.quest = id;
  }
  function validateQuest(s,id,team,ids) {
    check(postedQuests(s).includes(id) && !claimed(s, id, team), "この依頼は受注できません。");
    check(!ids.length || partyQualifies(s,ids,quests[id].rank), "この依頼には全員の階級が足りている必要があります。");
  }
  function configure(s, ids, leader, policy, meds, team = s, dungeon = team.dungeon) {
    prep(team);
    check(team.leaveWeek !== s.week, "休暇中の隊は翌週まで編成を休みます。");
    validateFormation(s,ids,leader,policy,meds,dungeon);
    check(ids.every(id => available(s,person(s,id)) && currentHP(s,person(s,id)) > 0), "療養中は出発できません。");
    check(!ids.some(id => awayMember(s,id)), "他隊の遠征メンバーは編成できません。");
    check(!team.pendingFormation && !ids.some(id => reservedBy(s,id,team)), "予約編成の反映を待ってください。");
    applyFormation(s,team,{party:ids,leader,policy,meds,dungeon});
  }
  function validateFormation(s,ids,leader,policy,meds,dungeon) {
    check(dungeonOpen(s, dungeon), "このダンジョンはまだ解放されていません。");
    check(ids.length >= 1 && ids.length <= 3 && new Set(ids).size === ids.length, "1〜3人を選んでください。");
    check(ids.every(id => person(s,id)), "所属している冒険者を選んでください。");
    check(!ids.some(id => isGarrisoned(s, id)), "砦に配置中の冒険者は配置を解除してから編成してください。");
    check(partyQualifies(s, ids, dungeonRank(dungeon, s)), "このダンジョンには全員の階級が足りている必要があります。");
    check(ids.includes(leader), "出撃するリーダーを選んでください。");
    check(Object.hasOwn(policies, policy) && Number.isInteger(meds) && meds >= 0 && meds <= 3, "方針または薬の本数を確認してください。");
  }
  const reservedBy = (s,id,team) => parties(s).find(other => other !== team && other.pendingFormation?.party.includes(id));
  const waitsForReturn = (s,team,ids) => team.phase === "explore" || ids.some(id => awayMember(s,id));
  function saveFormation(s,team,{party,leader,policy,meds,dungeon}) {
    validateFormation(s,party,leader,policy,meds,dungeon);
    check(!party.some(id => reservedBy(s,id,team)), "他隊で予約済みの冒険者がいます。先にその隊の予約を変更してください。");
    const plan = {party:[...party],leader,policy,meds,dungeon};
    if (waitsForReturn(s,team,party)) team.pendingFormation = plan;
    else applyFormation(s,team,plan);
  }
  function applyReadyFormations(s) {
    for (const team of parties(s)) {
      const plan = team.pendingFormation;
      if (plan && !waitsForReturn(s,team,plan.party)) applyFormation(s,team,plan);
    }
  }
  function applyFormation(s,team,{party:ids,leader,policy,meds,dungeon}) {
    for (const other of parties(s)) {
      if (other === team || other.phase === "explore") continue;
      other.party = other.party.filter(id => !ids.includes(id));
      if (!other.party.includes(other.leader)) other.leader = other.party[0] || null;
    }
    delete team.pendingFormation;
    Object.assign(team, { party: [...ids], leader, policy, meds, dungeon });
    for (const item of s.equipment) {
      if (item.owner && !parties(s)[item.owner-1].party.includes(item.wearer)) item.wearer = null;
    }
    if (s.weaponOwner && !parties(s)[s.weaponOwner-1].party.includes(s.wielder)) s.wielder = null;
  }
  function hire(s) {
    const p = recruit(s), {price,wage,reason} = hireStatus(s,p);
    check(!reason,reason);
    p.contractAllowance = recruitmentAllowance(p);
    recordJoining(p, s.week);
    record(p,s.week,"雇用費"+price+"G、契約時の週給"+wage+"Gで契約。");
    s.gold -= price; s.roster.push(p); delete s.candidate;
  }
  function setAppearance(p, data) {
    const sex = data.sex ?? p.sex, hair = data.hair ?? p.hair;
    check(["male","female","unspecified"].includes(sex),"性別を選んでください。");
    check(hair === "" || Object.hasOwn(hairColors,hair),"髪色を選んでください。");
    Object.assign(p,{sex,hair});
    restoreAppearance(p);
  }
  function editCustomAppearance(s, data) {
    const p = trainingMember(s,"custom");
    check(data.job === p.job || (startingJobs.includes(p.job) && startingJobs.includes(data.job)),
      "現在の職業または登録できる下位職を選んでください。");
    setAppearance(p,data);
    if (p.job !== data.job) {
      changeJob(s,p,data.job,"職業を変更");
    }
    if (p.portrait) p.useJobPortrait = !!data.useJobPortrait;
  }
  function register(s, data) {
    check(!knownPerson(s, "custom"), "自作冒険者は1人までです。");
    const name = clean(data.name, 8);
    // Legacy registration templates also used guard, druid and beastmaster.
    check(name && (startingJobs.includes(data.job) || regularJobs.includes(data.job)) && Object.hasOwn(traits, data.trait) && Object.hasOwn(tones, data.tone), "名前・職業・性格・口調を確認してください。");
    const race = data.species ?? "human";
    check(Object.hasOwn(species,race), "種族を選んでください。");
    const age = Number(data.age ?? species[race].adult);
    check(Number.isInteger(age) && age >= species[race].adult && age < species[race].lifespan, "種族に合った成人年齢から寿命未満の年齢を入力してください。");
    const skill = data.initialSkill ?? jobs[data.job].skills[0];
    check(jobs[data.job].skills.includes(skill), "職業の初期スキルを選んでください。");
    const p = makePerson("custom", name, data.job, data.trait, clean(data.pronoun, 12) || "私", data.tone, clean(data.master, 16) || "マスター", clean(data.ending, 12), {species:race,age}, skill);
    setAppearance(p,data);
    p.birthdayWeek = weekOfYear(calendarDate(s));
    p.backstory = String(data.backstory ?? "");
    setCharacterNames(p, data);
    recordJoining(p, s.week);
    if (data.portrait) {
      check(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(data.portrait), "PNG・JPEG・WebPを選んでください。");
      p.portrait = data.portrait;
    }
    s.roster.push(p);
  }
  const giftCost = 10;
  const pairKey = (a,b) => [a,b].sort().join("|");
  const affinity = (s,a,b) => s.bonds[pairKey(a,b)]?.score || 0;
  function bondTime(s,a,b,amount) {
    const bond = s.bonds[pairKey(a,b)] ??= {score:0};
    bond.score = boundedScore(bond.score + amount);
    return bond;
  }
  function eachPair(ids,visit) {
    ids.forEach((a,i) => ids.slice(i+1).forEach(b => visit(a,b)));
  }
  const livingAdult = p => p && p.age >= raceOf(p).adult && p.age < raceOf(p).lifespan &&
    (!p.departure || p.departure.kind === "retired");
  const homeAdult = (s,id) => livingAdult(knownPerson(s,id)) && !awayMember(s,id);
  function canGift(s,a,b) {
    return a !== b && homeAdult(s,a) && homeAdult(s,b) && guildGold(s) >= giftCost &&
      affinity(s,a,b) < 100 && s.bonds[pairKey(a,b)]?.giftWeek !== s.week;
  }
  function giveGift(s,a,b) {
    check(canGift(s,a,b),"贈り物は町にいる二人に週1回、金庫から10Gを使います。");
    s.gold -= giftCost;
    bondTime(s,a,b,12).giftWeek = s.week;
  }
  function spouseOf(s,id) {
    const marriage = s.marriages.findLast(m => m.partners.includes(id) && m.partners.every(key => livingAdult(knownPerson(s,key))));
    return marriage && knownPerson(s,marriage.partners.find(key => key !== id));
  }
  function ancestors(s,p) {
    const found = new Set(), pending = [...(p.parents || [])];
    while (pending.length) {
      const id = pending.pop();
      if (found.has(id)) continue;
      found.add(id);
      pending.push(...(knownPerson(s,id)?.parents || []));
    }
    return found;
  }
  function canMarry(s,a,b) {
    if (a === b || affinity(s,a,b) !== 100 || !homeAdult(s,a) || !homeAdult(s,b) || spouseOf(s,a) || spouseOf(s,b)) return false;
    const first = knownPerson(s,a), second = knownPerson(s,b);
    return !ancestors(s,first).has(b) && !ancestors(s,second).has(a) && !first.parents?.some(id => second.parents?.includes(id));
  }
  function familyEvent(s,people,message) {
    for (const p of people) record(p,s.week,message);
    s.milestones.unshift({week:s.week,message});
    return message;
  }
  function marry(s,a,b) {
    check(canMarry(s,a,b),"結婚には町にいる独身の成人二人と、最大の好感度が必要です。");
    const first = knownPerson(s,a), second = knownPerson(s,b);
    s.marriages.push({partners:[a,b],week:s.week});
    return familyEvent(s,[first,second],first.name+"と"+second.name+"が結婚。広場で仲間に祝福され、町に二人の家を構えた。");
  }
  function childStage(p) {
    const adult = raceOf(p).adult;
    if (p.age >= adult) return "成人";
    if (p.age >= Math.ceil(adult*2/3)) return "見習い";
    return p.age >= Math.ceil(adult/3) ? "少年期" : "幼年期";
  }
  const sample = values => values[Math.floor(Math.random()*values.length)];
  function familyJob(p) {
    if (p.job === "knight" && (p.jobHistory?.includes("guard") || p.jobAffinity === "guard")) return "guard";
    if (p.job === "guard" || p.jobAffinity === p.job) return p.job;
    return jobs[p.job]?.family || (startingJobs.includes(p.job) && p.job) ||
      ({swordmaster:"sword", princess:"guard", exorcist:"thief", miko:"healer",
        overlord:"warrior",salaryman:"thief",idol:"bard",chef:"apothecary"})[p.job] || "sword";
  }
  function familyAptitude(p) {
    const trained = Object.keys(statGains).filter(key => p.allocation?.[key] > 0);
    return trained.sort((a,b) => p.allocation[b]-p.allocation[a])[0] || p.aptitude ||
      ({sword:"atk",guard:"def",healer:"spirit",hunter:"dex",mage:"magic",thief:"dex",druid:"spirit",beastmaster:"atk",warrior:"atk",fighter:"spd",bard:"spirit",apothecary:"dex"})[familyJob(p)];
  }
  function growFamilies(s) {
    for (const marriage of s.marriages) {
      const [a,b] = marriage.partners;
      if (!homeAdult(s,a) || !homeAdult(s,b) || marriage.week >= s.week) continue;
      if (marriage.lastBirthDate && calendarDate(s)-marriage.lastBirthDate < 2*calendarUnits) continue;
      const young = s.children.filter(p => p.parents.includes(a) && p.parents.includes(b) && p.age < raceOf(p).adult);
      if (young.length >= 2 || Math.random() >= .18) continue;
      const names = ["アサ","ヒナ","ハル","ミオ","ナツ","トワ","ユキ","ツキ","スイ","カナ"];
      const id = s.nextChildId ?? 1;
      const name = names[(id-1)%names.length] + (id > names.length ? Math.ceil(id/names.length) : "");
      welcomeChild(s,a,b,name);
      marriage.lastBirthDate = calendarDate(s);
    }
  }
  // Also used to register births from the original town records, which predate marriages.
  function welcomeChild(s,firstId,secondId,name) {
    const parents = [firstId,secondId].map(id => knownPerson(s,id));
    check(firstId !== secondId && parents.every(livingAdult), "存命の成人を両親として選んでください。");
    const childName = clean(name,8);
    check(childName, "子供の名前を入力してください。");
    const species = inheritSpecies(parents[0].species,parents[1].species);
    const id = "child-"+(s.nextChildId ?? 1);
    const job = familyJob(sample(parents)), mentor = sample(parents);
    const child = makePerson(id,childName,job,mentor.trait,"私",mentor.tone,"マスター","",{species,age:0});
    child.jobAffinity = job;
    child.aptitude = familyAptitude(sample(parents));
    const talents = [...new Set(parents.flatMap(p => p.skills || []))].filter(skill => !child.skills.includes(skill));
    if (talents.length && Math.random() < .35) child.skillTalent = sample(talents);
    child.birthdayWeek = weekOfYear(calendarDate(s));
    child.parents = [firstId,secondId];
    const message = parents.map(p => p.name).join("と")+"の子、"+childName+"が生まれた。";
    familyEvent(s,[...parents,child],message);
    s.nextChildId = (s.nextChildId ?? 1)+1;
    s.children.push(child);
    return child;
  }
  function enlistChild(s,id) {
    const child = s.children.find(p => p.id === id);
    check(!weekStarted(s) && child && child.age >= raceOf(child).adult,"成人後、週の最初の出発前に入団できます。");
    s.children = s.children.filter(p => p !== child);
    recordJoining(child,s.week);
    s.roster.push(child);
    familyEvent(s,[child],child.name+"が"+child.parents.map(id => knownPerson(s,id).name).join("と")+"の家からギルドに入団した。");
  }
  function advanceAges(s) {
    // Process each living person once, before the new week's visitors and departures.
    const living = [...s.roster,...s.registry,...s.children,...s.alumni.filter(p => p.departure.kind === "retired")];
    if (s.candidate && !knownPerson(s,s.candidate.id)) living.push(s.candidate);
    const growing = new Set(s.children);
    for (const p of living) {
      if (!anniversaryPassed(s,p.birthdayWeek)) continue;
      const r = raceOf(p);
      if (p.awaitingLastReturn) continue;
      const previous = growing.has(p) && childStage(p);
      p.age++;
      if (previous && previous !== childStage(p)) familyEvent(s,[p],p.name+"が"+p.age+"歳になり、"+childStage(p)+"を迎えた。");
      if (p.age >= r.lifespan) {
        if (awayMember(s,p.id)) p.awaitingLastReturn = true;
        else endLifespan(s,p);
      } else if (r.decline !== null && p.age >= r.decline && !p.departure) {
        const before = p.frailty;
        p.frailty = Math.min(75,before+r.annualLoss);
        if (p.frailty === before) continue;
        record(p,s.week,p.age+"歳。加齢で基礎能力が低下（累計 −"+p.frailty+"％）。");
        const team = parties(s).find(t => t.phase === "explore" && t.party.includes(p.id));
        if (team) {
          const unit = team.trip.unit.find(u => u.id === p.id);
          unit.hp = Math.min(unit.hp,outfittedStat(s,p,"hp"));
          unit.mp = Math.min(unit.mp,maxMP(p));
        }
      }
    }
    for (const [id,shop] of Object.entries(s.town.workshops)) advanceWorkshop(s,id,shop);
  }
  function endLifespan(s,p) {
    const message = p.name+"は"+p.age+"歳で天寿を全うした。";
    delete p.awaitingLastReturn;
    if (person(s,p.id)) leaveRoster(s,p,"lifespan",message);
    else {
      record(p,s.week,message);
      if (!s.alumni.includes(p)) s.alumni.push(p);
      s.registry = s.registry.filter(q => q !== p);
      s.visitors = s.visitors.filter(id => id !== p.id);
      s.children = s.children.filter(q => q !== p);
      if (s.candidate === p) delete s.candidate;
      p.departure = {kind:"lifespan",week:s.week,message};
    }
    s.milestones.unshift({week:s.week,message});
  }
  function estimate(s, team = s) {
    const reward = quests[team.quest].reward, share = Math.floor(reward * 0.3);
    const bag = team.bag || s.bag;
    const rations = Math.min(team.party.length, bag.supplies.ration + s.supplies.ration);
    const packedMeds = Math.min(team.meds, bag.supplies.medicine + s.supplies.medicine);
    const food = 10 * (team.party.length - rations), medicine = 30 * (team.meds - packedMeds);
    const wages = wagesQuoted(s) ? 0 : payroll(s);
    const tribute = Math.floor(reward * s.tributeRate / 100);
    return { reward, tributeRate:s.tributeRate, tribute, partyReward:reward-tribute, share, food, medicine, wages, rations, packedMeds, net: reward - share - food - medicine - wages };
  }
  const expeditionFunds = (s,team) => Math.min(s.gold,team.wallet + Math.max(0,guildGold(s)));
  const log = (t, message, fields) => t.log.push({ step: t.steps, message, ...fields });
  const recordDeparture = (p, t) => record(p, t.week, "「" + quests[t.quest].name + "」に参加。", {quest:t.quest});
  const deepestIn = (p, dungeon) => p.career.reduce((best, e) =>
    Math.max(best, (!dungeon || (e.dungeon || "moss") === dungeon) ? e.depth || 0 : 0), 0);
  const deepest = p => deepestIn(p);
  function recordDepth(p, t, week = t.week, s = null) {
    const n = tripRooms(t)[t.node];
    const dName = t.dungeonSpec?.name || getDungeon(s, t.dungeon)?.name || t.dungeon;
    if (n.depth > deepestIn(p, t.dungeon)) record(p, week,
      dName + " 第" + n.depth + "層「" + n.name + "」に初到達。", {depth:n.depth, dungeon:t.dungeon});
  }
  function depart(s, team = s, plan = team, paced = false) {
    check(!s.endgame.hunt?.teams.includes(partyNumber(s,team)), "合同討伐の参加を取り消すと通常の遠征に出発できます。");
    check(!s.town.repairs?.hall,"ギルドホールの修理が終わるまで新規出発は休止します。");
    check(team.leaveWeek !== s.week, "休暇中の隊は翌週まで出発できません。");
    prep(team);
    const quest = plan.quest ?? team.quest;
    validateQuest(s,quest,team,plan.party);
    const quote = estimate(s, { ...plan, bag:team.bag, quest });
    const cost = quote.food + quote.medicine;
    check(expeditionFunds(s,team) >= cost, "食料・薬の購入資金が足りません。");
    configure(s, plan.party, plan.leader, plan.policy, plan.meds, team, plan.dungeon ?? team.dungeon);
    team.quest = quest;
    const packed = {medicine:packSupplies(s,team,"medicine",quote.packedMeds),
      tonic:packSupplies(s,team,"tonic",1)[0] || null, spark:packSupplies(s,team,"spark",1)[0] || null};
    const meals = packSupplies(s,team,"ration",quote.rations);
    const partyPaid = Math.min(team.wallet,cost);
    const dInfo = dungeonInfo(s, team.dungeon);
    const dungeonSpec = (dInfo?.emergent || (dInfo?.stage > 0 && dInfo?.lanes))
      ? { id:team.dungeon, name:dInfo.name, floors:dInfo.floors, lanes:dInfo.lanes || 3,
          landmarks:[...(dInfo.landmarks || [])], level:dInfo.level, stage:dInfo.stage,
          emergent:!!dInfo.emergent, factionId:dInfo.factionId || null, territoryId:dInfo.territoryId || null }
      : (dInfo?.stage > 0 ? { id:team.dungeon, name:dInfo.name, floors:dInfo.floors, lanes:dInfo.lanes || 0,
          level:dInfo.level, stage:dInfo.stage, emergent:false, factionId:dInfo.factionId || null, territoryId:dInfo.territoryId || null } : null);
    team.trip = {
      tonic:!!packed.tonic, spark:!!packed.spark, packed, partyPaid, paced,
      week: s.week, deadline: s.week, quest: team.quest, quote, startGold: guildGold(s),
      leader: team.leader, policy: team.policy, unit: team.party.map((id,i) => {
        const p = person(s,id);
        const hp = Math.min(outfittedStat(s,p,"hp"),currentHP(s,p)+supplyPower("ration",meals[i]?.quality || 1));
        return {id, hp, mp:currentMP(p), state:"ok"};
      }),
      dungeon:team.dungeon, ...(dungeonSpec ? {dungeonSpec} : {}), path:["gate"], node: "gate", route: null, steps: 0, meds: team.meds, cargo: { herb: 0, ore: 0 },
      log: [], wins: 0, calls: 0, lastCall: -10, pending: null, fight: null
    };
    delete team.questOffer;
    team.wallet -= partyPaid;
    s.gold -= cost; team.phase = "explore";
    for (const id of team.party) recordDeparture(person(s,id), team.trip);
    const growthNote = dInfo?.stage > 0 ? "（成長段階" + dInfo.stage + "・" + dInfo.floors + "層）" : "";
    log(team.trip, person(s, team.leader).name + "が「" + policies[team.policy] + "」で" + (dInfo?.name || team.dungeon) + growthNote + "へ出発。");
    if (tripRooms(team.trip).gate.next.length > 1) fork(s, team);
    for (const id of team.party) recordDepth(person(s,id), team.trip, team.trip.week, s);
  }
  function beginCall(s, team, type, target, question) {
    const t = team.trip, leader = person(s, t.leader);
    const member = person(s, target) || person(s, team.party.find(id => id !== t.leader)) || leader;
    t.pending = { type, priority: type === "crisis" ? "urgent" : "normal", expiresWeek:s.week + 1, target,
      senderName:formalName(leader), line:question ?? speak(leader, type, familiarName(member)) };
    log(t, t.pending.senderName + (type === "crisis" ? "から必須通信。" : "から分岐の通信。") + t.pending.line, { letter: { ...t.pending } });
  }
  function chooseRoute(s, team, route, reason) {
    team.trip.route = route;
    log(team.trip, reason + " → " + tripRooms(team.trip)[route].name + "へ。");
  }
  function preferredRoute(t, leader) {
    const rooms = tripRooms(t);
    const preference = routePreference(t.policy, leader.trait);
    const rank = id => preference.indexOf(["exit","fork"].includes(rooms[id].event) ? "shortcut" : rooms[id].event);
    return [...rooms[t.node].next].sort((a,b) => rank(a) - rank(b))[0];
  }
  function fork(s, team) {
    const t = team.trip, leader = person(s, t.leader);
    if (t.dungeon !== "moss") {
      const n = tripRooms(t)[t.node];
      if (n.depth > 1 && n.next.length >= 3 && t.policy === "gather" && leader.trait !== "bold" && !t.calls) {
        t.route = null;
        t.calls++; t.lastCall = t.steps;
        beginCall(s, team, "fork", null, leader.master + "、" + n.name + "で道が分かれています。どの道を調べましょう？");
        return;
      }
      return chooseRoute(s, team, preferredRoute(t, leader), policies[t.policy] + "・" + leader.name + "（" + traits[leader.trait] + "）の判断");
    }
    if (t.morningPriority) {
      const q = quests[t.quest];
      if (q.kind === "hunt") return chooseRoute(s,team,"pass",leader.name + "の判断：討伐対象を探して岩場へ");
      if (t.morningPriority === "depth" || (q.item === "ore" && q.count > 1))
        return chooseRoute(s,team,"pass",leader.name + "の判断：鉱石を探して深層へ");
      if (q.item === "herb" && q.count > t.cargo.herb)
        return chooseRoute(s,team,"grove",leader.name + "の判断：納品用の薬草を採集");
    }
    if (t.policy === "bold") return chooseRoute(s, team, leader.trait === "bold" ? "vein" : "pass", "方針「大胆に進む」：岩場を越える");
    if (t.policy === "safe") return chooseRoute(s, team, "grove", "方針「安全第一」：戦闘を避ける");
    log(t, "方針「素材優先」：両方の道に素材があり、判断が分かれる。");
    if (leader.trait !== "bold" && t.calls < 1 && t.steps - t.lastCall >= 4) {
      t.calls++; t.lastCall = t.steps; beginCall(s, team, "fork", null);
    } else {
      chooseRoute(s, team, leader.trait === "bold" ? "pass" : "grove", "独断：" + leader.name + "（" + traits[leader.trait] + "）の判断");
    }
  }
  function routePreference(policy, trait) {
    if (policy === "safe") return ["herb","grove","treasure","passage","shortcut","fight"];
    if (policy === "bold" && trait === "bold") return ["fight","shortcut","treasure","passage","grove","herb"];
    if (policy === "bold") return ["shortcut","passage","treasure","herb","grove","fight"];
    if (trait === "bold") return ["passage","treasure","shortcut","fight","herb","grove"];
    return ["herb","treasure","grove","passage","shortcut","fight"];
  }
  function skillBonus(p, effect, round) {
    return p.skills.reduce((total, id) => {
      const skill = abilities[id];
      return total + (round >= (skill.round || 1) ? abilityPower(p,id,effect) : 0);
    }, 0);
  }
  const gambitLimit = 10;
  const conditions = {always:"いつでも", opening:"戦闘開始時（第1ラウンド）", hp:"HPが指定％以下",
    status:"動揺している", count:"敵が指定数以上", casting:"敵が詠唱中"};
  const actions = {attack:"通常攻撃", cover:"かばう（攻撃を代わりに受ける）", heal:"手当て", medicine:"回復薬", cleanse:"動揺を鎮める", flee:"逃げる"};
  const foes = {
    boar:enemy,
    crystal:{name:"晶角イノシシ", hp:18, atk:18, def:5, spd:6, spell:"晶鳴り", note:"晶鳴りを詠唱し、次の手番で相手を動揺させる。"},
    warden:{name:"双月角の番獣", hp:48, atk:40, def:10, spd:9, boss:true, spell:"月角の咆哮", note:"最深部を単独で守る。月角の咆哮を詠唱し、次の手番に強打と動揺を与える。"},
    goblin:{name:"ゴブリン", hp:16, atk:26, def:4, spd:11, captor:true, pregnancy:.01, note:"二体一組で襲い、残りHPの低い相手に攻撃を集中する。"},
    orc:{name:"オーク", hp:27, atk:34, def:7, spd:8, captor:true, pregnancy:.10, note:"残りHPの高い相手を狙い、力押しで前衛を崩す。"},
    bandit:{name:"盗賊団員", hp:22, atk:28, def:5, spd:12, captor:true, note:"素早く動き、残りMPの多い術者を優先して襲う。"},
    shell:{name:"水鏡ガメ", hp:31, atk:20, def:12, spd:5, note:"硬い甲羅にこもり、HPが半分以下になると一度だけ6回復する。"},
    moth:{name:"星粉ガ", hp:15, atk:16, def:3, spd:17, note:"先手を取りやすい。鱗粉で攻撃した相手のMPを2奪う。"},
    ram:{name:"鉄冠の破城獣", hp:54, atk:42, def:12, spd:7, boss:true, note:"襲撃の大将。接近した防衛施設に鉄冠を叩きつけ、追加で6の損傷を与える。"},
    kilnkeeper:{name:"熔鉄の炉守", hp:235, atk:48, def:24, spd:9, boss:true, note:"厚い装甲で長期戦に持ち込み、弱った仲間を毎回狙う。速攻か、盾役のかばうが有効。"},
    starwyrm:{name:"星喰竜", hp:690, atk:84, def:47, spd:21, boss:true, spell:"蝕の息吹", note:"詠唱の次の手番に息吹を放つ。精神と防御に優れた盾役が仲間を守れる。10ラウンドで退路が閉じる。"}
  };
  const bossNames = new Set(Object.values(foes).filter(f => f.boss).map(f => f.name));
  const dungeonPacks = {
    hollow:[[],["boar"],[]],
    canal:[["goblin","goblin"],["orc"],["bandit"],["shell"],["warden"]],
    mine:[["bandit"],["crystal"],["bandit","bandit"],["shell"],["orc","crystal"],["warden"]],
    archive:[["moth"],["bandit","moth"],["orc"],["goblin","goblin"],["shell"],["crystal","moth"],["orc","moth"],["warden"]],
    spire:[["moth","moth"],["shell","moth"],["crystal","crystal"],["bandit","moth"],["orc","shell"],["orc","orc"],["crystal","shell"],["orc","moth","moth"],["warden"]],
    caldera:[[],["crystal","shell"],[],["kilnkeeper"]],
    eclipse:[[],[],[],["kilnkeeper","moth"],["starwyrm"]]
  };
  function encounterKinds(dungeon,node,policy,s = null) {
    const info = s ? dungeonInfo(s, dungeon) : null;
    const stage = info?.stage || 0;
    let base;
    if (Object.hasOwn(dungeons, dungeon)) {
      if (dungeon === "moss") {
        base = node === "vein" && policy === "bold" ? ["boar","crystal"] : ["boar"];
      } else {
        const rooms = info?.rooms || dungeons[dungeon].rooms;
        const depth = rooms[node]?.depth || 1;
        const packs = dungeonPacks[dungeon];
        if (depth === (info?.floors || dungeons[dungeon].floors)) base = [...packs[packs.length - 1]];
        else base = [...packs[Math.min(depth - 1, Math.max(0, packs.length - 2))]];
      }
    } else if (info?.emergent) {
      const depth = info.rooms[node]?.depth || 1;
      const tmpl = emergentDungeonTemplates[info.templateId] || emergentDungeonTemplates.ironFissure;
      if (depth >= info.floors) {
        base = stage >= 2 ? ["warden", tmpl.reinforce] : ["warden"];
      } else {
        base = [...tmpl.packs[(depth - 1) % tmpl.packs.length]];
      }
    } else {
      base = ["boar"];
    }
    if (stage >= 2 && base.length < 3 && !base.includes("starwyrm")) {
      const zoneDef = Object.values(territoryDefs).find(z => z.dungeon === dungeon || z.id === info?.territoryId);
      const extraFoe = (info?.factionId && monsterFactions[info.factionId]?.foe) ||
        (zoneDef && s?.territories?.zones?.[zoneDef.id]?.dominant && monsterFactions[s.territories.zones[zoneDef.id].dominant]?.foe) ||
        "orc";
      base = [...base, extraFoe];
      if (stage >= 3 && base.length < 3 && (info?.rooms?.[node]?.depth || 1) >= Math.max(2, (info?.floors || 3) - 1)) {
        base.push(extraFoe === "moth" ? "crystal" : extraFoe);
      }
    }
    return base;
  }
  const allySelectors = s => ({self:"自分", lowest:"残HPが最も低い味方", leader:"リーダー",
    ...Object.fromEntries(s.roster.map(p => [p.id,p.name]))});
  const subjects = (s,r) => ({...allySelectors(s), lowest:r?.hpOrder === "ratio" ? "かばえる味方の誰か" : "味方の誰か", foe:"敵のいずれか"});
  const enemySelectors = {nearest:"最も近い敵", strongest:"残HPが最も高い敵", casting:"詠唱中の敵",
    ...Object.fromEntries(Object.entries(foes).map(([id,e]) => [id,e.name]))};
  const actionList = p => ({...actions,...Object.fromEntries(p.skills.map(id => [id,abilities[id].name]))});
  function targets(s, action, actorId) {
    if (action === "flee") return {self:"自分"};
    if (action === "attack" || abilities[action]?.atk) return enemySelectors;
    const allies = allySelectors(s);
    if (action === "cover") {
      delete allies.self;
      delete allies[actorId];
    }
    return allies;
  }
  function setGambits(s, id, rules) {
    const p = person(s,id);
    check(p && Array.isArray(rules) && rules.length <= gambitLimit, "戦術オーダーは1人10件までです。");
    p.gambits = rules.map(({condition,subject="self",value=50,action,target,hpOrder}) => {
      check(Object.hasOwn(conditions,condition) && Object.hasOwn(subjects(s),subject) &&
        Object.hasOwn(actionList(p),action) && Object.hasOwn(targets(s,action,id),target), "条件・対象・習得技を確認してください。");
      check(Number.isInteger(value) && value >= 1 && value <= (condition === "count" ? 2 : 100), "条件の数値を確認してください。");
      const row = {condition,subject,value,action,target};
      if (action === "cover" && target === "lowest" && hpOrder === "ratio") row.hpOrder = hpOrder;
      return row;
    });
  }
  function preset(p, role) {
    const rule = (condition,action,target,value=50,subject="self") => ({condition,action,target,value,subject});
    if (role === "tank") return [
      {...rule("hp","cover","lowest",50,"lowest"),hpOrder:"ratio"},
      rule("hp","cover","leader",75,"leader"),
      rule("hp","heal","self",40)
    ];
    const strike = p.skills.find(id => abilities[id].atk);
    const healing = p.skills.find(id => abilities[id].heal) || "heal";
    return role === "healer" ? [rule("status","cleanse","lowest",50,"lowest"),
      rule("hp",healing,"lowest",75,"lowest"),rule("always","attack","nearest")] :
      [...(strike ? [rule("always",strike,"strongest")] : []),rule("always","attack","nearest")];
  }
  function conditionLabel(s,r) {
    if (r.condition === "hp") return subjects(s,r)[r.subject] + "のHPが" + r.value + "％以下";
    if (r.condition === "status") return subjects(s,r)[r.subject] + "が動揺";
    if (r.condition === "count") return "敵が" + r.value + "体以上";
    return conditions[r.condition];
  }
  const newFoe = (id,kind,growthStage = 0) => {
    const baseHP = foes[kind].hp;
    const hp = growthStage > 0 ? Math.round(baseHP * (1 + growthStage * 0.15)) : baseHP;
    return {id,kind,hp,...(growthStage > 0 ? {maxHP:hp,growthStage} : {}),casting:false};
  };
  function injure(s,t,u,kind,weeks) {
    const p = person(s,u.id);
    const treatment = hasWorkingShop(s,"alchemy");
    p.readyWeek = Math.max(p.readyWeek,s.week + Math.max(2,weeks - Number(treatment)));
    u.injury = p.injury = {kind,readyWeek:p.readyWeek};
    const message = p.name + "が重傷（" + kind + "）。第" + p.readyWeek + "週の始めまで療養。";
    log(t,message); record(p,s.week,message);
    queueNotice(s,"injury",p,message);
  }
  function startFight(s, team) {
    const t = team.trip;
    for (const u of t.unit.filter(u => u.state === "down")) {
      u.state = "severe";
      if (!u.injury) injure(s,t,u,"重度の捻挫",2);
    }
    const growthStage = t.dungeonSpec?.stage ?? dungeonGrowthStage(s, t.dungeon);
    const enemies = encounterKinds(t.dungeon,t.node,t.policy,s).map((kind,i) =>
      newFoe(i === 0 ? "enemy" : (i === 1 && kind === "crystal") ? "caster" : (i === 1 ? "flank" : "flank-" + i),kind,growthStage));
    t.fight = {enemies, turn:0, order:[], guards:{}, haste:{}, shaken:{}, covers:{}};
    eachPair(t.unit.filter(u => u.state === "ok").map(u => u.id),(a,b) => bondTime(s,a,b,4));
    orderRound(s,t);
    log(t,enemies.map(e => foes[e.kind].name).join("と") + "が現れた。");
    if (t.spark) {
      t.spark = false;
      const hit = supplyPower("spark",t.packed?.spark?.quality || 1);
      enemies[0].hp = Math.max(0,enemies[0].hp-hit);
      combatLog(t,"火花玉で先制し、"+hit+"ダメージ。",t.leader,enemies[0].id,"skill",hit);
    }
    if (!t.paced) battle(s,team);
  }
  function orderRound(s,t) {
    const f = t.fight;
    const round = 1 + Math.floor(f.turn / (t.unit.length + f.enemies.length));
    const order = t.unit.map(u => {
      const p = person(s,u.id);
      return {id:u.id,spd:outfittedStat(s,p,"spd") + skillBonus(p,"spd",round) + (f.haste[u.id] || 0)};
    });
    order.push(...f.enemies.map(e => ({id:e.id,spd:foes[e.kind].spd})));
    f.order = order.sort((a,b) => b.spd-a.spd).map(o => o.id);
  }
  function combatLog(t,message,actor,target,kind,amount,rule,protectedId) {
    const event = {actor,target,kind,amount};
    const foe = t.fight?.enemies.find(e => e.id === target);
    if (foe) event.targetKind = foe.kind;
    if (rule) event.rule = rule;
    if (protectedId) event.protectedId = protectedId;
    log(t,message,{combat:event});
    (t.effects ??= []).push({...event,message});
  }
  function chooseGambit(s,t,u,round,p=person(s,u.id)) {
    const f = t.fight;
    const allies = t.unit.filter(a => a.state === "ok"), enemies = f.enemies.filter(e => e.hp > 0);
    const covered = Object.values(f.covers);
    const coverable = allies.filter(a => a.id !== u.id && !covered.includes(a.id));
    const allyPool = (key,candidates=allies) => key === "lowest" ? candidates : candidates.filter(a =>
      a.id === (key === "self" ? u.id : key === "leader" ? t.leader : key));
    const maxHP = a => a.maxHP ?? (a.kind ? foes[a.kind].hp : outfittedStat(s,person(s,a.id),"hp"));
    for (const [i,r] of p.gambits.entries()) {
      const byRatio = r.hpOrder === "ratio";
      const candidates = byRatio && r.subject === "lowest" ? coverable : allies;
      const pool = r.subject === "foe" ? enemies : allyPool(r.subject,candidates);
      if (r.condition === "hp" && !pool.some(a => 100*a.hp <= r.value*maxHP(a))) continue;
      if (r.condition === "status" && !pool.some(a => f.shaken[a.id])) continue;
      if (r.condition === "opening" && round !== 1) continue;
      if (r.condition === "count" && enemies.length < r.value) continue;
      if (r.condition === "casting" && !enemies.some(e => e.casting)) continue;
      const skill = abilities[r.action];
      if ((skill || ["heal","cleanse"].includes(r.action)) && u.mp < 2) continue;
      if (skill && (!p.skills.includes(r.action) || round < (skill.round || 1))) continue;
      if (r.action === "medicine" && !t.meds) continue;
      let target;
      if (Object.hasOwn(enemySelectors,r.target)) {
        const pool = enemies.filter(e => r.target === "casting" ? e.casting :
          ["nearest","strongest"].includes(r.target) || e.kind === r.target);
        target = r.target === "strongest" ? pool.sort((a,b) => b.hp-a.hp)[0] : pool[0];
      } else {
        const pool = allyPool(r.target,r.action === "cover" ? coverable : allies).filter(a => {
          if (skill?.heal || ["heal","medicine"].includes(r.action)) return a.hp < maxHP(a);
          if (r.action === "cleanse") return f.shaken[a.id];
          if (skill?.def) return (f.guards[a.id] || 0) < skill.def;
          if (skill?.spd) return (f.haste[a.id] || 0) < skill.spd;
          return true;
        });
        target = pool.sort(byRatio ? (a,b) => a.hp/maxHP(a)-b.hp/maxHP(b) : (a,b) => a.hp-b.hp)[0];
      }
      if (target) return {action:r.action,target,rule:i+1,condition:conditionLabel(s,r)};
    }
  }
  function allyTurn(s,team,u,round) {
    const t = team.trip, f = t.fight, p = person(s,u.id);
    delete f.covers[u.id];
    const pick = p.gambits.length ? chooseGambit(s,t,u,round) : undefined;
    const action = pick?.action, skill = abilities[action];
    if (skill || ["heal","cleanse"].includes(action)) u.mp -= 2;
    const target = pick?.target || f.enemies.find(e => e.hp > 0);
    const name = target.kind ? foes[target.kind].name : person(s,target.id).name;
    const prefix = pick ? "戦術オーダー" + pick.rule + "「" + pick.condition + "」 " : "";
    const write = (message,target,kind,amount) => combatLog(t,prefix + message,u.id,target.id,kind,amount,pick?.rule);
    if (action === "cover") {
      f.covers[u.id] = target.id;
      return write(p.name + "が" + name + "をかばう構え。",target,"cover",0);
    }
    if (action === "flee") {
      write(p.name + "が撤退を指示。",u,"flee",0);
      return settle(s,team,p.name + "の戦術オーダーで撤退");
    }
    const heal = (ally,power,label) => {
      const patient = person(s,ally.id);
      const amount = Math.min(power,outfittedStat(s,patient,"hp")-ally.hp);
      ally.hp += amount;
      write(p.name + "の" + label + "で" + patient.name + "のHPが" + amount + "回復。",ally,"heal",amount);
    };
    if (action === "heal" || action === "medicine" || skill?.heal) {
      return heal(target,abilityPower(p,action,"heal") || (action === "medicine" ? useMedicine(t) : 4),skill?.name || actions[action]);
    }
    if (skill?.def || skill?.spd) {
      const bonus = skill.def ? f.guards : f.haste;
      bonus[target.id] = abilityPower(p,action,skill.def ? "def" : "spd");
      return write(p.name + "の" + skill.name + "で" + name + "の" + (skill.def ? "防御" : "次ラウンドの行動速度") + "が上昇。",target,"support",bonus[target.id]);
    }
    if (action === "cleanse") {
      delete f.shaken[target.id];
      return write(p.name + "が" + name + "の動揺を鎮めた。",target,"support",0);
    }
    if (!pick && u.mp >= 2 && skillBonus(p,"heal",round)) {
      const ally = t.unit.filter(a => a.state === "ok" && a.hp < outfittedStat(s,person(s,a.id),"hp")).sort((a,b) => a.hp-b.hp)[0];
      if (ally) {
        u.mp -= 2;
        heal(ally,skillBonus(p,"heal",round),"回復スキル");
      }
    }
    const attackBonus = pick ? abilityPower(p,action,"atk") : u.mp >= 2 ? skillBonus(p,"atk",round) : 0;
    if (!pick && attackBonus) u.mp -= 2;
    const atk = outfittedStat(s,p,"atk") + attackBonus + (t.tonic ? supplyPower("tonic",t.packed?.tonic?.quality || 1) : 0) - (f.shaken[u.id] ? 3 : 0);
    const previous = f.lastStrike;
    const assist = previous && previous.target === target.id && previous.actor !== u.id &&
      t.unit.some(a => a.id === previous.actor && a.state === "ok") && affinity(s,u.id,previous.actor) >= 40 ? 1 : 0;
    f.lastStrike = {target:target.id,actor:u.id};
    const hit = assist + damage(atk,s.wielder === u.id ? bladeMultiplier(s.weaponQuality) : 1,foes[target.kind].def);
    target.hp = Math.max(0,target.hp-hit);
    if (skill?.feint && target.hp) target.feint = skill.feint;
    write((assist ? person(s,previous.actor).name+"と連携。 " : "") + p.name + "の" + (skill?.name || "攻撃") + "。" + name + "に" + hit + "ダメージ。" +
      (skill?.feint && target.hp ? "扇に惑わされ、次の一撃が鈍る。" : ""),target,skill ? "skill" : "attack",hit);
  }
  function damageAfterFeint(enemy,hit) {
    if (!enemy.feint) return hit;
    const reduced = Math.max(1,hit-enemy.feint);
    delete enemy.feint;
    return reduced;
  }
  function monsterTarget(kind,units) {
    if (kind === "orc") return units.sort((a,b) => b.hp-a.hp)[0];
    if (kind === "bandit") return units.sort((a,b) => b.mp-a.mp)[0];
    return units.sort((a,b) => a.hp-b.hp)[0];
  }
  function shellRecovery(e,maxHP) {
    if (e.kind !== "shell" || e.recovered || e.hp > maxHP/2) return 0;
    e.recovered = true;
    const amount = Math.min(6,maxHP-e.hp);
    e.hp += amount;
    return amount;
  }
  function enemyTurn(s,team,e,round) {
    const t = team.trip, f = t.fight, stats = foes[e.kind];
    const intended = monsterTarget(e.kind,t.unit.filter(u => u.state === "ok"));
    if (!intended) return defeatedParty(s,team);
    const healed = shellRecovery(e,stats.hp);
    if (healed) return combatLog(t,stats.name+"が甲羅にこもり、HPが"+healed+"回復。",e.id,e.id,"heal",healed);
    if (stats.spell && !e.casting) {
      e.casting = true;
      return combatLog(t,stats.name+"が"+stats.spell+"を詠唱。",e.id,e.id,"cast",0);
    }
    let protector = t.unit.find(u => u.state === "ok" && f.covers[u.id] === intended.id);
    if (!protector && intended.hp <= outfittedStat(s,person(s,intended.id),"hp")/2) {
      const spouse = spouseOf(s,intended.id);
      const allies = t.unit.filter(u => u !== intended && u.state === "ok" && !f.covers[u.id] && affinity(s,u.id,intended.id) >= 40);
      const priority = u => affinity(s,u.id,intended.id) + (u.id === spouse?.id ? 100 : 0);
      const helper = allies.sort((a,b) => priority(b)-priority(a))[0];
      if (helper && Math.random() < priority(helper)/1000) protector = helper;
    }
    const target = protector || intended;
    const p = person(s,target.id);
    const foeAtk = e.growthStage ? Math.round(stats.atk * (1 + e.growthStage * 0.08)) : stats.atk;
    const hit = damageAfterFeint(e,damage(foeAtk,1,outfittedStat(s,p,"def") + skillBonus(p,"def",round) + (f.guards[p.id] || 0) + (e.casting ? spellDefense(p) : 0)));
    const intercept = protector ? p.name + "が" + person(s,intended.id).name + "をかばった。" : "";
    if (protector) {
      delete f.covers[protector.id];
      bondTime(s,protector.id,intended.id,6);
    }
    target.hp = Math.max(0,target.hp-hit);
    if (e.kind === "moth") target.mp = Math.max(0,target.mp-2);
    if (e.casting) f.shaken[p.id] = true;
    combatLog(t,intercept + stats.name + " → " + p.name + "に" + hit + "ダメージ（残HP" + target.hp + "）。" +
      (e.casting ? stats.spell+"で動揺。" : e.kind === "moth" ? "鱗粉でMPが減少。" : ""),
      e.id,p.id,e.casting ? "skill" : "attack",hit,undefined,protector && intended.id);
    e.casting = false;
    if (!target.hp) {
      for (const [actor,ally] of Object.entries(f.covers))
        if (actor === target.id || ally === target.id) delete f.covers[actor];
      target.state = "down";
      if (stats.pregnancy && Math.random() < stats.pregnancy) suffer(s,t,target,"pregnancy",stats.name+"との戦闘");
      p.deaths++;
      const message = p.name + "が" + tripRooms(t)[t.node].name + "で瀕死に。死亡" + p.deaths + "回目。";
      log(t,message); record(p,s.week,message);
      const captured = !t.unit.some(u => u.state === "ok") && f.enemies.some(e => e.hp && foes[e.kind].captor);
      if (p.deaths >= deathThreshold(s)) {
        target.state = "lost";
        if (captured) return defeatedParty(s,team);
        return settle(s,team,p.name + "の消失により遠征を打ち切り帰還");
      }
      if (p.deaths === deathThreshold(s)-1 || e.kind === "crystal") injure(s,t,target,"骨折",4);
      if (captured) return defeatedParty(s,team);
      beginCall(s,team,"crisis",target.id);
    }
  }
  function battleTurn(s,team) {
    const t = team.trip, f = t.fight;
    t.effects = [];
    while (f.turn < 10*f.order.length && f.enemies.some(e => e.hp > 0)) {
      if (f.turn % f.order.length === 0) orderRound(s,t);
      const round = 1 + Math.floor(f.turn/f.order.length), id = f.order[f.turn++ % f.order.length];
      const e = f.enemies.find(e => e.id === id);
      if (e) {
        if (!e.hp) continue;
        enemyTurn(s,team,e,round);
      } else {
        const u = t.unit.find(a => a.id === id);
        if (u.state !== "ok") continue;
        allyTurn(s,team,u,round);
      }
      break;
    }
    if (team.phase !== "explore" || t.pending || t.rescue) return;
    if (f.enemies.some(e => e.hp > 0)) {
      if (f.turn >= 10*f.order.length) settle(s,team,"10ラウンドで退路を確保し帰還");
      return;
    }
    t.fight = null;
    const bonusOre = f.enemies.some(e => (e.growthStage || 0) >= 2) ? 1 : 0;
    t.wins++; t.cargo.ore += 2 + bonusOre;
    const defeated = f.enemies.map(e => foes[e.kind].name).join("と");
    const bossWin = f.enemies.some(e => foes[e.kind].boss);
    for (const u of t.unit.filter(u => u.state === "ok")) record(person(s,u.id),s.week,tripRooms(t)[t.node].name + "で" + defeated + "を討伐。",bossWin ? {bossWin} : undefined);
    log(t,"勝利。鉱石" + (2 + bonusOre) + "個を回収。");
    const deep = getDungeon(s, t.dungeon) || dungeons.moss;
    if (deep.material && tripRooms(t)[t.node].depth === deep.floors) {
      const material = deep.material;
      s.endgame.materials[material]++;
      log(t,defeated+"から"+rareMaterials[material]+"を1個入手。ギルド倉庫へ。");
      recordFeat(s,material === "nightstone" ? "starThrone" : "deepBoss",deep.name+"の"+defeated+"を討伐");
      if (material === "nightstone") findRelic(s,team,"starcrown",defeated);
      checkGuildPromotion(s);
    }
    if (f.enemies.some(e => e.kind === "warden")) {
      findRelic(s,team,"tusk",foes.warden.name);
      recordFeat(s,"boss",deep.name+"の"+foes.warden.name+"を討伐");
      checkGuildPromotion(s);
    }
  }
  const relics = {
    tide:{name:"蒼潮の羅針盤",mark:"🧭",slot:"charm",effects:{hp:8,spd:3}},
    tusk:{name:"晶角の双月刃",mark:"🌙",slot:"weapon",effects:{atk:9,def:2}},
    starcrown:{name:"夜明けの星冠",mark:"✧",slot:"charm",effects:{hp:32,atk:12,spd:7}}
  };
  function findRelic(s,team,id,source) {
    if (s.equipment.some(item => item.relic === id)) return;
    const relic = relics[id];
    s.equipment.push({...relic,effects:{...relic.effects},quality:5,relic:id,owner:partyNumber(s,team),wearer:null});
    log(team.trip,source+"から一点物「"+relic.name+"」を入手。",{relic:id});
  }
  function battle(s,team) {
    while (team.trip.fight && !team.trip.pending) battleTurn(s,team);
  }
  const trapNames = {crush:"圧殺の回廊", blade:"刃の床", illusion:"幻惑の間", altar:"呪いの祭壇",
    transfer:"転送の罠", gas:"捕縛のガス室", blast:"爆裂の仕掛け", confiscate:"没収の間",
    monster:"モンスターハウス", tentacle:"触手トラップ"};
  const trapAt = (dungeon,id) => {
    if (dungeon === "caldera") return {kiln:"altar",heart:"crush"}[id];
    if (dungeon === "eclipse") return {vault:"blast",blades:"blade",throne:"altar"}[id];
    if (dungeon === "moss") return;
    const [floor,room] = id.split("-");
    if (dungeon === "archive" && room === "gallery" && Number(floor)%3 === 1) return "transfer";
    if (room === "gallery") return ["altar","blade","illusion","gas"][(Number(floor)-1)%4];
    if (room === "cache" && Number(floor)%2 === 0) return Number(floor)%4 === 0 ? "confiscate" : "crush";
    if (room === "index") return Number(floor)%2 ? "blast" : "gas";
  };
  const canDetectTrap = (s,p) => s.town.landmark === "observatory" || !!jobs[p.job].detect;
  const luckyWeek = week => week % 4 < 2;
  function surveyDungeon(s,id) {
    if (s.town.landmark !== "academy") return [];
    const rooms = (dungeonInfo(s, id) || dungeons.moss).rooms;
    const branch = Object.values(rooms).find(n => n.next.length > 1);
    return branch.next.slice(0,2).map(key => {
      const n = rooms[key];
      return n.name+"（"+({herb:"薬草",grove:"採集",fight:"戦闘"}[n.event] || "通路")+"）";
    });
  }
  function suffer(s,t,u,kind,source) {
    const p = person(s,u.id);
    if (kind === "curse" && jobs[p.job].curseWard) {
      log(t,p.name+"は封じ札で"+source+"の呪いを祓った。");
      return;
    }
    if (kind === "pregnancy") {
      p.recovery[kind] = s.week + debuffs[kind].duration;
      delete p.treatment[kind];
    } else if (Object.hasOwn(p.debuffs,kind)) return;
    if (kind === "curse" || kind === "burden") {
      const priestess = t.unit.find(ally => ally.state === "ok" && ally.mp >= 2 && jobs[person(s,ally.id).job].purifies);
      if (priestess) {
        priestess.mp -= 2;
        log(t,person(s,priestess.id).name+"の御幣が"+p.name+"を包み、"+debuffs[kind].name+"を祓った。");
        return;
      }
    }
    p.debuffs[kind] = 0;
    u.mp = Math.min(u.mp,maxMP(p));
    const until = p.recovery[kind] ? "。第"+p.recovery[kind]+"週まで療養" : "";
    const message = p.name+"は"+source+"で"+debuffs[kind].name+until+"。";
    record(p,s.week,message);
    log(t,message);
    if (debuffs[kind].axes.length) queueNotice(s,"injury",p,message);
  }
  function defeatedParty(s,team) {
    const t = team.trip, survivors = t.unit.filter(u => u.state !== "lost");
    const captor = t.fight.enemies.find(e => e.hp > 0 && foes[e.kind].captor);
    if (!captor || !survivors.length) return settle(s,team,"全滅により遠征を終了");
    t.fight = null;
    delete t.effects;
    for (const u of survivors) u.state = "captured";
    t.rescue = {elapsed:0, travel:0, dispatched:false};
    log(t,foes[captor.kind].name+"に隊が捕縛された。ギルドの救助指示を待っています。");
  }
  function damageBaggage(s,team,all) {
    const t = team.trip;
    for (const key of Object.keys(t.cargo)) t.cargo[key] = all ? 0 : Math.floor(t.cargo[key]/2);
    t.meds = all ? 0 : Math.floor(t.meds/2);
    if (t.packed) {
      // Settlement refunds bought medicine before returning unused packed items.
      t.packed.medicine.length = Math.min(t.packed.medicine.length,Math.max(0,t.meds-t.quote.medicine/30));
      t.packed.spark = t.packed.tonic = null;
    }
    t.spark = t.tonic = false;
    if (!all) return;
    const owner = partyNumber(s,team);
    team.bag.supplies = supplyCounts();
    team.bag.lots = [];
    s.gold -= team.wallet;
    team.wallet = 0;
    s.equipment = s.equipment.filter(item => item.owner !== owner && !team.party.includes(item.wearer));
    if (s.weapon && (s.weaponOwner === owner || team.party.includes(s.wielder))) {
      s.weapon = false;
      s.wielder = null;
      s.weaponOwner = 0;
    }
  }
  function enterTrap(s,team,roomTrap) {
    const t = team.trip, active = t.unit.filter(u => u.state === "ok");
    const scout = active.find(u => canDetectTrap(s,person(s,u.id)));
    if (scout) {
      log(t,person(s,scout.id).name+"が罠を感知。全員が安全に通過。");
      return;
    }
    const dObj = getDungeon(s, t.dungeon) || dungeons.moss;
    const risk = .12*(t.dungeonSpec?.level || dObj.level) + (luckyWeek(s.week) ? 0 : .15);
    let confiscated = false;
    for (const u of active) {
      if (Math.random() >= risk) continue;
      const roll = Math.random();
      const kind = roll >= .99 ? "monster" : roll >= .96 ? "tentacle" : roomTrap;
      const p = person(s,u.id), name = trapNames[kind];
      switch (kind) {
        case "monster":
          p.deaths++;
          u.state = "lost";
          u.hp = 0;
          log(t,p.name+"は"+name+"で死亡した。");
          record(p,s.week,name+"で死亡。");
          break;
        case "tentacle":
          suffer(s,t,u,"pregnancy",name);
          u.state = "resting";
          break;
        case "transfer": case "gas":
          u.state = kind === "transfer" ? "missing" : "captured";
          t.rescue ??= {elapsed:0,travel:0,dispatched:kind === "transfer"};
          log(t,p.name+"が"+name+"で"+(kind === "transfer" ? "行方不明。救助隊が捜索を開始。" : "捕縛された。救助隊の派遣を要請。"));
          break;
        case "confiscate":
          if (!confiscated) damageBaggage(s,team,true);
          confiscated = true;
          log(t,p.name+"が"+name+"にかかり、隊の所持品をすべて失った。");
          break;
        case "blast":
          damageBaggage(s,team,false);
          log(t,name+"で携行品が損傷した。");
          suffer(s,t,u,"eye",name);
          break;
        case "crush": suffer(s,t,u,sample(["arm","leg","eye"]),name); break;
        case "blade": suffer(s,t,u,"leg",name); break;
        case "illusion": suffer(s,t,u,"breakdown",name); break;
        case "altar": suffer(s,t,u,sample(["curse","burden"]),name); break;
      }
    }
    if (!t.rescue && !t.unit.some(u => u.state === "ok")) settle(s,team,"罠で探索の続行が困難になり遠征を終了");
    return confiscated;
  }
  const rescueGrace = 6;
  function dispatchRescue(s,team = s) {
    const search = team.trip?.rescue;
    check(team.phase === "explore" && search?.dispatched === false,"派遣待ちの救助要請がありません。");
    search.dispatched = true;
    log(team.trip,"ギルドの指示で救助隊を派遣。");
  }
  function captivityHarm(s,t,u) {
    const p = person(s,u.id);
    if (Math.random() < .02) {
      p.deaths++;
      u.state = "lost";
      u.hp = 0;
      log(t,p.name+"が捕縛中に死亡した。");
      record(p,s.week,"捕縛中に死亡。");
      return;
    }
    if (Math.random() < .30) {
      const kind = Math.random() < .5 ? "breakdown" : sample(["arm","leg","eye"]);
      suffer(s,t,u,kind,"捕縛");
    }
    if (p.sex === "female" && Math.random() < .30) suffer(s,t,u,"pregnancy","捕縛");
  }
  function rescueStep(s,team) {
    const t = team.trip, search = t.rescue;
    // Older transfer saves already have a search in progress.
    search.dispatched ??= true;
    search.travel ??= search.elapsed;
    if (search.dispatched || search.elapsed <= rescueGrace) search.elapsed++;
    else return;
    const knights = s.town.landmark === "castle";
    if (search.dispatched) search.travel++;
    if (search.elapsed === rescueGrace+1) {
      for (const u of t.unit.filter(u => u.state === "captured")) captivityHarm(s,t,u);
    }
    const waiting = t.unit.filter(u => ["missing","captured"].includes(u.state));
    if (waiting.length && (!search.dispatched || search.travel < (knights ? 1 : 3))) {
      if (search.dispatched) log(t,"救助隊が捜索中（"+search.travel+"/3手）。");
      return;
    }
    delete t.rescue;
    if (!waiting.length) return settle(s,team,"救助対象者の死亡により遠征を終了");
    const message = (knights ? "城の騎士団" : "救助隊")+"が"+waiting.map(u => person(s,u.id).name).join("・")+"を救出。";
    for (const u of waiting) {
      const missing = u.state === "missing";
      u.state = u.hp > 0 ? "ok" : "down";
      if (person(s,u.id).recovery.pregnancy) u.state = "resting";
      if (missing && search.elapsed >= 3) {
        u.state = "severe";
        injure(s,t,u,"遭難による負傷",3);
      }
    }
    log(t,message);
    settle(s,team,message+"帰還");
  }
  const emergencyParty = s => parties(s).find(team => team.trip?.pending?.type === "crisis");
  function step(s, team = s) {
    check(!emergencyParty(s), "緊急通信に返信してください。");
    check(team.phase === "explore" && !team.trip.pending, "通信に返信してください。");
    const t = team.trip;
    check(!s.clock.paused && !t.paused, "一時停止中です。");
    if (t.rescue) return rescueStep(s,team);
    if (t.fight) return battleTurn(s,team);
    delete t.effects;
    t.node = nextRoom(t);
    t.path.push(t.node);
    t.steps++;
    for (const u of t.unit) recordDepth(person(s,u.id), t, s.week);
    traceDungeon(s,t);
    const n = tripRooms(t)[t.node];
    const trap = trapAt(t.dungeon,t.node);
    const confiscated = trap && enterTrap(s,team,trap);
    if (t.rescue || team.phase !== "explore") return;
    switch (n.event) {
      case "herb": {
        const hunter = t.unit.some(u => jobs[person(s, u.id).job].forage);
        t.cargo.herb += hunter ? 3 : 2;
        log(t, "薬草を2個採集。" + (hunter ? "狩人がもう1個発見。" : "")); break;
      }
      case "grove": t.cargo.herb += 2; t.cargo.ore++; log(t, "採集路で薬草2個・露出した鉱石1個を採集。"); break;
      case "treasure": {
        if (confiscated) break;
        const omen = s.town.landmark === "observatory" && luckyWeek(s.week);
        t.cargo.ore += omen ? 4 : 3;
        log(t,n.name + "の宝箱から鉱石3個を回収。" + (omen ? "吉兆の星図をたどり、さらに1個発見。" : ""));
        if (n.depth >= 3) findRelic(s,team,"tide",n.name+"の宝箱");
        break;
      }
      case "fight": startFight(s, team); break;
      case "exit": settle(s, team, "予定の経路を終えて帰還"); break;
    }
    if (n.next.length > 1) fork(s, team);
  }
  function choices(s, team = s) {
    const t = team.trip, c = t?.pending;
    if (!c) return [];
    if (c.type === "fork") return [...tripRooms(t)[t.node].next, "return", "delegate"];
    const injured = t.unit.find(u => u.id === c.target)?.injury;
    return [...(t.meds > 0 && !injured && !person(s,c.target).recovery.pregnancy ? ["med"] : []), ...(t.unit.some(u => u.state === "ok") ? ["carry"] : []), "return", "delegate"];
  }
  function reply(s, choice, team = s) {
    check(team.phase === "explore" && choices(s, team).includes(choice), "この指示は選べません。");
    const leader = person(s, team.trip.leader);
    const reason = choice === "delegate" ? "独断：" + leader.name + "に任せた（" + traits[leader.trait] + "）" : "マスターの指示";
    const decision = choice === "delegate" ? leaderChoice(s, team, false) : choice;
    resolveCall(s, team, decision, reason, { answer:choice });
  }
  function expireCalls(s) {
    for (const team of parties(s)) {
      if (team.phase === "explore" && team.trip.pending?.expiresWeek <= s.week) {
        const t = team.trip, leader = person(s, t.leader);
        const reason = "返事がなかったので、" + leader.name + "が自分で判断（" + traits[leader.trait] + "・" + policies[t.policy] + "）";
        const choice = leaderChoice(s, team, true);
        resolveCall(s, team, choice, reason, { answer:choice, decision:reason });
      }
    }
  }
  function leaderChoice(s, team, expired) {
    const t = team.trip, leader = person(s, t.leader);
    if (t.pending.type === "fork") {
      if (t.dungeon === "moss" && t.policy === "gather") return leader.trait === "bold" ? "pass" : "grove";
      return preferredRoute(t, leader);
    }
    if (expired) {
      const useMedicine = leader.trait === "kind" || t.policy === "bold" || (leader.trait === "bold" && t.policy === "gather");
      if (choices(s,team).includes("med") && useMedicine) return "med";
      if (t.policy === "safe") return "return";
    }
    return leader.trait === "bold" && choices(s, team).includes("carry") ? "carry" : "return";
  }
  function resolveCall(s, team, choice, reason, outcome) {
    const t = team.trip, c = t.pending;
    const entry = t.log.findLast(e => e.letter && !e.letter.answer);
    if (entry) Object.assign(entry.letter, outcome, { answeredWeek:s.week });
    t.pending = null;
    if (choice === "return") return settle(s, team, reason + "で安全帰還");
    if (c.type === "fork") return chooseRoute(s, team, choice, reason);
    const u = t.unit.find(u => u.id === c.target), p = person(s, u.id);
    const helpers = t.unit.filter(ally => ally.state === "ok" && ally !== u);
    const rescuer = helpers.find(ally => ally.id === t.leader) || helpers[0];
    if (rescuer) {
      bondTime(s,rescuer.id,u.id,8);
      log(t,person(s,rescuer.id).name+"が"+p.name+"の救出に駆けつけた。");
    }
    if (choice === "med") {
      u.hp = Math.min(useMedicine(t), outfittedStat(s, p, "hp")); u.state = "ok"; log(t, reason + "で薬を使用。" + p.name + "はHP" + u.hp + "で復帰。");
      record(p, s.week, "回復薬で救出され、戦列に復帰。");
    } else {
      log(t, reason + "で" + p.name + "を担いで続行。" + (u.injury ? "帰還後は骨折の療養が必要。" : "次の戦闘で重傷になる。"));
      record(p, s.week, "仲間に救出され、担架で探索を続行。");
    }
    if (!t.paced && !s.clock.paused) battle(s, team);
  }
  function returnHome(s, team = s) {
    check(team.phase === "explore" && !team.trip.pending, "帰還指示を出せない状態です。");
    settle(s, team, "マスターの指示で早期帰還");
  }
  function leaveRoster(s,p,kind,message = kind === "lost" ? p.name + "は消失した。ギルドの信用が下がった。" :
      p.name + "は冒険者を引退し、町で暮らすことにした。") {
    p.departure = {kind,week:s.week,message};
    if (kind === "lost") p.departure.penalty = s.town.landmark === "memorial" ? 5 : lossPenalty;
    if (kind === "retired") p.retiredWeek = s.week;
    record(p,s.week,message);
    s.roster = s.roster.filter(member => member !== p);
    s.alumni.push(p);
    for (const team of parties(s)) {
      const plan = team.pendingFormation;
      if (plan?.party.includes(p.id)) {
        plan.party = plan.party.filter(id => id !== p.id);
        if (plan.leader === p.id) plan.leader = plan.party[0];
        if (!plan.party.length) delete team.pendingFormation;
      }
      team.party = team.party.filter(id => id !== p.id);
      if (team.leader === p.id) team.leader = team.party[0] || null;
    }
    if (s.wielder === p.id) s.wielder = null;
    for (const item of s.equipment) if (item.wearer === p.id) item.wearer = null;
    for (const fort of Object.values(s.forts?.sites || {})) {
      if (fort.garrison?.includes(p.id)) fort.garrison = fort.garrison.filter(id => id !== p.id);
    }
    for (const member of s.roster) member.gambits = member.gambits.filter(r => r.target !== p.id && r.subject !== p.id);
    return message;
  }
  function retire(s,id) {
    const p = trainingMember(s,id);
    leaveRoster(s,p,"retired");
  }
  function settle(s, team, reason) {
    check(team.phase === "explore", "精算済みです。");
    check(!team.trip.rescue,"行方不明者の救出を待ってください。");
    const t = team.trip, q = quests[t.quest], a = t.quote;
    const objectiveMet = (q.kind !== "hunt" || t.wins > 0) && (q.kind !== "escort" || t.node === "home");
    const success = objectiveMet && s.week <= t.deadline && t.cargo[q.item] >= q.count;
    const delivered = success ? q.count : 0, surplus = { ...t.cargo };
    surplus[q.item] -= delivered;
    for (const key of Object.keys(items)) s.stock[key] += surplus[key];
    const reward = success ? a.reward : 0, share = success ? a.share : 0;
    const tributeRate = a.tributeRate ?? s.tributeRate;
    const tribute = Math.floor(reward * tributeRate / 100), partyReward = reward-tribute;
    const refund = Math.min(a.medicine, t.meds * 30);
    if (t.packed) {
      const putBack = (key,unit) => addSupply(unit.owner === "party" ? team.bag : s,key,unit.quality,1);
      for (const unit of t.packed.medicine) putBack("medicine",unit);
      if (t.spark) putBack("spark",t.packed.spark);
    } else {
      s.supplies.medicine += t.meds - refund / 30;
      if (t.spark) s.supplies.spark++;
    }
    const medicine = a.medicine - refund, net = reward - share - a.food - medicine - a.wages;
    // The party pays for food first. Refund unspent medicine to its original payer.
    const partyRefund = Math.max(0,(t.partyPaid || 0)-a.food-medicine);
    team.wallet += partyReward - share + partyRefund;
    s.gold += reward - share - a.wages + refund;
    const xp = 2 + 2 * t.wins + (success ? 4 : 0) + facilityTotals(s.town).experience;
    const commanded = t.leader === "jobava" && t.unit.some(u => u.id === t.leader && u.state === "ok");
    for (const u of t.unit) {
      const p = person(s, u.id);
      if (u.state === "lost") { log(t,leaveRoster(s,p,"lost")); continue; }
      const encouraged = t.unit.some(ally => ally !== u && ally.state === "ok" && affinity(s,ally.id,u.id) >= 40);
      const moraleBefore = p.morale;
      const commandBonus = commanded && u.id !== t.leader ? 4 : 0;
      p.morale = boundedScore(moraleBefore + Number(encouraged) + commandBonus + (success ? 6 : -4) - (u.state === "ok" ? 0 : 4));
      u.moraleChange = p.morale - moraleBefore;
      p.missingHP = Math.max(0,outfittedStat(s,p,"hp") - u.hp);
      p.spentMP = maxMP(p) - u.mp;
      const hundredths = Math.round(xp*growthRate(p)*100) + p.xpRemainder;
      u.xp = Math.floor(hundredths/100);
      p.xpRemainder = hundredths%100;
      p.xp += u.xp;
      if (u.state !== "ok") record(p, s.week, "救護を受けてギルドに帰還。");
      record(p, s.week, "「" + q.name + "」" + (success ? "達成。" : "未達で帰還。"),{questSuccess:success});
      while (p.xp >= 20 * p.level ** 2) {
        p.xp -= 20 * p.level ** 2; p.level++;
        record(p, s.week, "Lv." + p.level + "に成長。能力ポイント＋2。");
      }
      p.readyWeek = Math.max(p.readyWeek,s.week + (u.state === "severe" && !u.injury ? 2 : 1));
      if (p.recovery.pregnancy) u.recoveryWeek = fitWeek(p);
      if (p.awaitingLastReturn) {
        u.endOfLife = true;
        endLifespan(s,p);
        log(t,p.departure.message);
      }
    }
    const wounded = t.unit.filter(u => u.state !== "ok").length;
    const severe = t.unit.filter(u => u.state === "severe" || u.injury).length;
    const newPenalty = t.unit.filter(u => u.state === "lost").reduce((n,u) => n+knownPerson(s,u.id).departure.penalty,0);
    s.outcomes = [...s.outcomes, Number(success)].slice(-20);
    const before = [...s.metrics];
    const successRate = Math.round(100 * s.outcomes.reduce((a,b) => a+b, 0) / s.outcomes.length);
    const credit = successRate + (s.raids?.credit || 0) - s.alumni.reduce((n,p) => n + (p.departure.kind === "lost" ? p.departure.penalty ?? lossPenalty : 0),0);
    s.metrics = [before[0] + 2*t.wins + (success ? (t.quest === "order" ? 6 : 3) : 0),
      newPenalty ? Math.min(before[1]-newPenalty,credit) : credit, before[2] - 3*severe,
      before[3] + (success ? 2 : 0) - 2*wounded].map(n => Math.max(0, Math.min(100, n)));
    log(t, reason + "。" + (success ? items[q.item].name + delivered + "個を自動納品。" : "未達のため納品なし。"));
    t.pending = null; t.fight = null; team.phase = "report";
    const receipts = shopForParty(s,team);
    const equipmentCost = receipts.reduce((sum,r) => sum + r.price,0);
    for (const receipt of receipts) log(t,receipt.message,{outfit:true});
    const walletSurplus = Math.max(0,team.wallet-partyWalletCap);
    team.wallet -= walletSurplus;
    const dObj = getDungeon(s, t.dungeon) || dungeons.moss;
    const result = tripResult(t.dungeon,t.path,tripRooms(t));
    if (result.cleared) {
      for (const [id,d] of Object.entries(dungeons)) {
        if (d.requires === t.dungeon)
          discover(s,id,dObj.name+"を踏破した隊が、出口の道標から次の行き先を突き止めました。",t);
      }
      onDungeonCleared(s, t, team);
    }
    s.history.unshift({ ...result, partyNumber: partyNumber(s, team), week: s.week, quest: t.quest, leader: t.leader, success, delivered, surplus, xp, reason, before,
      after: [...s.metrics], wins: t.wins, severe, wounded, unit: t.unit.map(u => ({ ...u })), log: [...t.log],
      actual: { reward, tributeRate, tribute, partyReward, share, wages: a.wages, food: a.food, medicine, equipmentCost, net:net-equipmentCost,
        partyCosts:(t.partyPaid || 0)-partyRefund, walletSurplus }, quote: a,
      sold: 0, donated: 0, returnedGold: guildGold(s), returnedWallet:team.wallet });
    if (s.history[0].cleared) recordFeat(s,"clear",dObj.name+"を踏破");
    if (result.cleared && t.dungeon === "caldera") scheduleHunt(s);
    observeTerritoryFromExpedition(s,t);
    checkGuildPromotion(s);
    applyReadyFormations(s);
  }
  function sell(s, key, reportTeam = null) {
    check(Object.hasOwn(items,key), "売れる余剰品がありません。");
    useMaterial(s,key,1);
    const price = salePrice(s,key);
    s.gold += price;
    if (reportTeam?.phase === "report") reportFor(s,reportTeam).sold += price;
  }
  function donate(s, reportTeam = null) {
    check(!s.research, "鉱石の研究は完了しています。");
    workshop(s,"hall");
    useMaterial(s,"ore",1);
    s.research = s.week; train(s.town.workshops.hall, 1);
    if (reportTeam?.phase === "report") reportFor(s,reportTeam).donated++;
  }
  function buy(s, team = s, owner = null) {
    prep(team); check(s.research && !s.weapon, "研究完了と80Gが必要です。");
    check(!owner || (owner === team && owner.phase === "prep"),"購入する隊を確認してください。");
    const shop = workshop(s,"hall");
    spend(s,owner,80);
    s.weapon = true; s.weaponOwner = partyNumber(s,owner);
    s.weaponQuality = shop.level + shop.skills.length + craftBonus(shop) + craftSupport(s);
    train(shop,2);
    s.wielder = (!awayMember(s,team.leader) && team.leader) || (!owner && s.roster.find(p => available(s, p) && !awayMember(s,p.id))?.id) || null;
    if (s.wielder) clearOrderedWeapon(s, s.wielder);
  }
  const bladeMultiplier = (quality = 1) => (12+quality)/10;
  function clearOrderedWeapon(s, id) {
    for (const item of s.equipment) if (item.slot === "weapon" && item.wearer === id) item.wearer = null;
  }
  const awayMember = (s, id) => parties(s).some(team => team.phase === "explore" && team.party.includes(id)) || isGarrisoned(s, id);
  function equip(s, id, team = s) {
    prep(team);
    const owner = parties(s)[s.weaponOwner-1];
    check(s.weapon && (!id || person(s,id)) && !awayMember(s,id) && !awayMember(s,s.wielder) &&
      (!owner || (owner.phase !== "explore" && (!id || owner.party.includes(id)))), "装備先を確認してください。");
    if (id) clearOrderedWeapon(s,id);
    s.wielder = id || null;
  }
  function setPriority(team,priority) {
    check(Object.hasOwn(priorities,priority),"依頼の優先条件を選んでください。");
    team.priority = priority;
  }
  function morningNotice(s,team,message) {
    team.decisionWeek = s.week;
    s.morningMail.unshift({week:s.week,partyNumber:partyNumber(s,team),message});
  }
  function holdDeparture(s,team = s) {
    prep(team);
    check(team.decisionWeek !== s.week,"今週の判断は済んでいます。");
    morningNotice(s,team,"マスターの指示で今週の自動出発を見送りました。");
  }
  function takeLeave(s,team = s,reason = "マスターの指示で今週は休暇を取ります。") {
    prep(team);
    check(team.party.length && team.leaveWeek !== s.week,"休暇を取る隊を選んでください。");
    delete team.questOffer;
    team.leaveWeek = s.week;
    for (const id of team.party) person(s,id).leaveWeek = s.week;
    morningNotice(s,team,reason);
  }
  const questRulesFor = (s,team) => team.questRules ?? s.guildQuestRules;
  function setQuestRules(s,team,rules) {
    const owner = team || s, key = team ? "questRules" : "guildQuestRules";
    if (rules == null) { delete owner[key]; return; }
    const saved = {kinds:{}};
    for (const k of ["maxGap","minReward","maxDepth","maxDistance"]) {
      if (rules[k] == null) continue;
      check(Number.isSafeInteger(rules[k]) && rules[k] >= (["maxDepth","maxDistance"].includes(k) ? 1 : 0),
        "条件には範囲内の整数を入力してください。");
      saved[k] = rules[k];
    }
    for (const [kind,mode] of Object.entries(rules.kinds || {})) {
      check(Object.hasOwn(questKinds,kind) && ["prefer","avoid","normal"].includes(mode),"依頼の種類を確認してください。");
      if (mode !== "normal") saved.kinds[kind] = mode;
    }
    saved.fullHP = rules.fullHP === true;
    saved.fullMP = rules.fullMP === true;
    owner[key] = saved;
  }
  function restReason(s,team,rules) {
    const members = team.party.map(id => person(s,id));
    if (rules?.fullHP && members.some(p => p?.injury || p?.missingHP > 0)) return "負傷・HP不足の仲間がいるため休息します。";
    if (rules?.fullMP && members.some(p => p?.spentMP > 0)) return "疲労・MP不足の仲間がいるため休息します。";
    const cautious = person(s,team.leader)?.trait !== "bold";
    if (members.some(p => !available(s,p) || currentHP(s,p) < outfittedStat(s,p,"hp") * (cautious ? .65 : .45) ||
      currentMP(p) < maxMP(p) * (cautious ? .35 : .2))) return "今週は仲間の療養と休息を優先します。";
    return "";
  }
  function selectMorningQuest(s,team,rules,candidates,destinations) {
    const power = team.party.reduce((sum,id) => sum + person(s,id).level,0) / team.party.length;
    let offer, skipped;
    for (const quest of candidates) {
      const q = quests[quest];
      if (rules?.kinds[q.kind] === "avoid" || q.reward < (rules?.minReward ?? 0)) {
        skipped ??= rules?.kinds[q.kind] === "avoid" ? questKinds[q.kind]+"を避ける設定です。" : "報酬が下限に届きません。";
        continue;
      }
      for (const dungeon of destinations) {
        const d = dungeonInfo(s, dungeon) || dungeons[dungeon], reasons = [];
        const difficulty = d.level + {"低":0,"中":1,"高":2}[q.risk];
        if (difficulty - power > (rules?.maxGap ?? Infinity)) reasons.push("危険度が上限超過（推奨Lv."+difficulty+"）");
        if (d.floors > (rules?.maxDepth ?? Infinity)) reasons.push("深さが上限超過（"+d.floors+"層）");
        if (d.distance > (rules?.maxDistance ?? Infinity)) reasons.push("距離が上限超過（片道"+d.distance+"日）");
        if (!reasons.length) {
          // Only interrupt an eligible departure for a better-paying, higher-priority contract.
          if (offer && quests[offer.quest].reward > q.reward &&
            (team.priority === "reward" || rules.kinds[quests[offer.quest].kind] === "prefer")) return {offer};
          return {quest,dungeon};
        }
        skipped ??= reasons.join("・")+"。";
        if (!offer) offer = {quest,dungeon,reason:reasons.join("・")};
      }
    }
    return {offer,skipped};
  }
  function replyQuestOffer(s,team,accept) {
    const offer = team.questOffer;
    check(team.phase === "prep" && offer?.week === s.week,"この相談は終了しました。");
    if (accept) {
      check(!s.raids.active && !team.party.some(id => s.raids.warning?.assignments?.[id]),"今週は町の守備を優先します。");
      const rest = restReason(s,team,questRulesFor(s,team));
      check(!rest,rest);
      depart(s,team,{...team,quest:offer.quest,dungeon:offer.dungeon},true);
      team.trip.morningPriority = team.priority;
    }
    const message = "『"+quests[offer.quest].name+"』は"+(accept ? "マスターの許可を得て出発しました。" : "マスターの指示で見送りました。");
    delete team.questOffer;
    morningNotice(s,team,message);
    if (accept) log(team.trip,message);
  }
  function morningPlans(s) {
    if (s.clock.dispatchedWeek === s.week || s.town.repairs.hall) return [];
    const reserved = new Set(parties(s).filter(t => t.phase !== "prep").map(t => t.trip.quest));
    const plans = [];
    let gold = guildGold(s), total = s.gold, rations = s.supplies.ration, medicine = s.supplies.medicine;
    for (const team of parties(s)) {
      if (team.phase !== "prep" || team.decisionWeek === s.week || !team.party.length) continue;
      const members = team.party.map(id => person(s,id)), leader = person(s,team.leader);
      if (!leader) continue;
      if (s.endgame.hunt?.teams.includes(partyNumber(s,team))) {
        plans.push({team,message:leader.name+"より「合同討伐に備え、町で待機します。」"});
        continue;
      }
      if (team.pendingFormation || team.party.some(id => reservedBy(s,id,team))) {
        plans.push({team,message:leader.name+"より「予約編成が整うまで町で待機します。」"});
        continue;
      }
      if (s.raids.active || team.party.some(id=>s.raids.warning?.assignments?.[id])) {
        plans.push({team,message:leader.name+"より「町の守備につきます。」"});
        continue;
      }
      const cautious = leader.trait !== "bold", priority = team.priority;
      const rules = questRulesFor(s,team), rest = restReason(s,team,rules);
      if (rest) {
        plans.push({team,leave:true,message:leader.name+"より「"+rest+"」"});
        continue;
      }
      const destinations = allDungeonIds(s).filter(id => {
        const d = getDungeon(s, id);
        return d && (!d.material || id === team.dungeon) && dungeonOpen(s,id) && partyQualifies(s,team.party,dungeonRank(id,s));
      });
      if (priority === "depth") destinations.sort((a,b) => (dungeonInfo(s,b)?.floors || 0)-(dungeonInfo(s,a)?.floors || 0));
      else destinations.sort((a,b) => Number(b === team.dungeon)-Number(a === team.dungeon));
      const ore = materialAvailable(s,"ore"), herb = materialAvailable(s,"herb");
      const shortItem = ore < herb ? "ore" : herb < ore ? "herb" : null;
      const score = id => {
        const q = quests[id], risky = q.risk !== "低";
        let weight = 0;
        if (priority === "reward") weight = q.reward;
        if (priority === "safe") weight = risky ? 0 : 1;
        if (priority === "depth") weight = Number(risky);
        if (q.item === priority || (priority === "shortage" && q.item === shortItem)) weight = 1;
        const suitsLeader = cautious ? !risky : risky;
        return weight * 1000 + (suitsLeader ? 10 : 0) + q.reward / 100;
      };
      const preference = id => Number(rules?.kinds[quests[id].kind] === "prefer");
      const candidates = postedQuests(s,!!rules).filter(id => !reserved.has(id) && partyQualifies(s,team.party,quests[id].rank))
        .sort((a,b) => preference(b)-preference(a) || score(b)-score(a));
      const {quest,dungeon,offer,skipped} = selectMorningQuest(s,team,rules,candidates,destinations);
      const foodNeeded = Math.max(0,members.length-team.bag.supplies.ration);
      const medsNeeded = Math.max(0,team.meds-team.bag.supplies.medicine);
      const cost = 10*Math.max(0,foodNeeded-rations) + 30*Math.max(0,medsNeeded-medicine);
      if ((!quest && !offer) || cost > Math.min(total,team.wallet+Math.max(0,gold))) {
        plans.push({team,message:leader.name + "より「" + (!quest && !offer ? (skipped || "空いている依頼がありません。") : "補給資金が足りません。") + "町で待機します。」"});
        continue;
      }
      if (offer) {
        reserved.add(offer.quest);
        const q = quests[offer.quest];
        const offerName = getDungeon(s, offer.dungeon)?.name || offer.dungeon;
        plans.push({team,offer,message:leader.name+"より「"+offerName+"の『"+q.name+"』は報酬"+q.reward+" G。"+offer.reason+"です。今週だけ引き受けてもよいですか？」"});
        continue;
      }
      reserved.add(quest);
      gold -= Math.max(0,cost-team.wallet);
      total -= cost;
      rations = Math.max(0,rations-foodNeeded);
      medicine = Math.max(0,medicine-medsNeeded);
      const destName = getDungeon(s, dungeon)?.name || dungeon;
      plans.push({team,quest,dungeon,message:leader.name + "より「今週は" + destName + "へ。『" + quests[quest].name + "』を引き受けます。」"});
    }
    return plans;
  }
  function dispatchMorning(s) {
    let changed = false;
    for (const plan of morningPlans(s)) {
      const {team,message} = plan;
      if (plan.leave) takeLeave(s,team,message);
      else {
        if (plan.offer) team.questOffer = {...plan.offer,week:s.week};
        if (plan.quest) {
          depart(s,team,{...team,quest:plan.quest,dungeon:plan.dungeon},true);
          team.trip.morningPriority = team.priority;
          log(team.trip,message);
        }
        morningNotice(s,team,message);
      }
      changed = true;
    }
    s.clock.dispatchedWeek = s.week;
    return changed;
  }
  const rareMaterials = {emberglass:"炉心の紅晶", nightstone:"蝕の星石", scale:"天鯨の銀鱗"};
  const deepRecipes = {
    emberblade:{name:"紅晶の鍛剣", slot:"weapon", effects:{atk:17,spd:2}, cost:{emberglass:1}},
    kilnaegis:{name:"熔鉄の大鎧", slot:"armor", effects:{hp:32,def:15}, cost:{emberglass:2}},
    skybell:{name:"銀鱗の護符", slot:"charm", effects:{hp:26,def:8,spd:5}, cost:{scale:1}},
    nightlance:{name:"蝕星の長槍", slot:"weapon", effects:{atk:32,def:6}, cost:{emberglass:1,nightstone:1}}
  };
  function forgeDeepGear(s,key,team = s) {
    const recipe = deepRecipes[key], owner = partyNumber(s,team);
    check(Object.hasOwn(deepRecipes,key) && (!team || owner) && team?.phase !== "explore","ギルドか在町の隊と鍛造品を選んでください。");
    check(!workshopClosed(s,"hall"),"トトの工房の再開を待ってください。");
    const stock = s.endgame.materials;
    check(Object.entries(recipe.cost).every(([id,n]) => stock[id] >= n),"専用素材が足りません。");
    for (const [id,n] of Object.entries(recipe.cost)) stock[id] -= n;
    s.equipment.push({name:recipe.name,slot:recipe.slot,effects:{...recipe.effects},quality:5,shopId:"hall",owner,wearer:null});
  }
  const huntBoss = {name:"嵐渡りの天鯨",hp:1450,atk:56,def:32,rounds:6,gold:1200,rank:3};
  function restoreEndgame(s) {
    s.endgame ??= {materials:{emberglass:0,nightstone:0,scale:0},hunt:null,nextWeek:0,reports:[]};
    scheduleHunt(s);
  }
  function scheduleHunt(s) {
    const e = s.endgame;
    if (e.hunt && s.week > e.hunt.due) {
      e.reports.unshift({week:e.hunt.due,missed:true});
      e.hunt = null;
    }
    if (!e.hunt && s.week >= e.nextWeek && dungeonOpen(s,"eclipse")) {
      e.hunt = {due:s.week+2,teams:[]};
      e.nextWeek = e.hunt.due+4;
    }
  }
  function selectHuntTeam(s,number) {
    const event = s.endgame.hunt, team = parties(s)[number-1];
    check(event && Number.isInteger(number) && team,"現在の合同討伐と参加隊を確認してください。");
    if (event.teams.includes(number)) {
      event.teams = event.teams.filter(id => id !== number);
    } else {
      check(partyQualifies(s,team.party,huntBoss.rank),"編成した隊員全員に必要階級が必要です。");
      event.teams.push(number);
      delete team.questOffer;
    }
  }
  function huntReadiness(s,team) {
    if (team.phase !== "prep" || team.pendingFormation) return "帰還・編成の完了待ち";
    if (!partyQualifies(s,team.party,huntBoss.rank)) return "隊員の階級不足";
    if (team.leaveWeek === s.week || team.party.some(id => {
      const p = person(s,id);
      return !available(s,p) || !currentHP(s,p) || awayMember(s,id) || reservedBy(s,id,team);
    })) return "隊員が休暇・療養・他隊の任務中";
    if (s.raids.active || team.party.some(id => s.raids.warning?.assignments?.[id])) return "町の防衛中";
    return "";
  }
  function launchHunt(s) {
    const e = s.endgame, event = e.hunt;
    check(event && s.week === event.due,"天鯨が到着する週に出撃してください。");
    check(event.teams.length >= 2,"合同討伐には2隊以上の参加が必要です。");
    const groups = event.teams.map(number => {
      const team = parties(s)[number-1], issue = huntReadiness(s,team);
      check(!issue,team.partyProfile.name+"："+issue);
      const units = team.party.map(id => {
        const p = person(s,id);
        return {p,hp:currentHP(s,p),mp:currentMP(p)};
      });
      return {team,number,units,damage:0};
    });
    let hp = huntBoss.hp;
    const rounds = [];
    for (let round = 1; round <= huntBoss.rounds && hp > 0; round++) {
      let volley = 0;
      for (const group of groups) {
        const active = group.units.filter(u => u.hp > 0);
        for (const u of active) {
          const heal = skillBonus(u.p,"heal",round);
          const patient = active.filter(a => a.hp < outfittedStat(s,a.p,"hp")/2).sort((a,b) => a.hp-b.hp)[0];
          if (heal && patient && u.mp >= 2) {
            patient.hp = Math.min(outfittedStat(s,patient.p,"hp"),patient.hp+heal);
            u.mp -= 2;
            continue;
          }
          const bonus = u.mp >= 2 ? skillBonus(u.p,"atk",round) : 0;
          if (bonus) u.mp -= 2;
          const hit = damage(outfittedStat(s,u.p,"atk")+bonus,s.wielder === u.p.id ? bladeMultiplier(s.weaponQuality) : 1,huntBoss.def);
          group.damage += hit;
          volley += hit;
        }
      }
      hp = Math.max(0,hp-volley);
      rounds.push({damage:volley,hp});
      if (!hp || !volley) break;
      for (const {units,team} of groups) {
        const active = units.filter(u => u.hp > 0);
        const front = active.find(u => u.p.id === team.leader) || active[0];
        for (const u of round % 3 === 0 ? active : front ? [front] : []) {
          u.hp = Math.max(0,u.hp-damage(huntBoss.atk,1,outfittedStat(s,u.p,"def")+skillBonus(u.p,"def",round)));
        }
      }
    }
    const won = hp === 0;
    const report = {week:s.week,won,hp,rounds,parties:[]};
    for (const {team,number,units,damage} of groups) {
      team.decisionWeek = s.week;
      report.parties.push({number,name:team.partyProfile.name,damage,fallen:units.filter(u => !u.hp).map(u => u.p.name)});
      for (const {p,hp,mp} of units) {
        p.missingHP = outfittedStat(s,p,"hp")-hp;
        p.spentMP = maxMP(p)-mp;
        p.readyWeek = Math.max(p.readyWeek,s.week+(hp ? 1 : 3));
        if (!hp) {
          p.injury = {kind:"天鯨戦での骨折",readyWeek:p.readyWeek};
          queueNotice(s,"injury",p,p.name+"は合同討伐で骨折。第"+p.readyWeek+"週まで療養。");
        }
        record(p,s.week,huntBoss.name+"の合同討伐に参加し、"+(won ? "撃破した。" : "撤退した。")+(hp ? "" : "骨折のため療養。"),{huntParticipation:true});
      }
    }
    if (won) {
      s.gold += huntBoss.gold;
      e.materials.scale += 2;
      s.metrics[0] = boundedScore(s.metrics[0]+8);
      recordFeat(s,"grandHunt",groups.length+"隊が協力して"+huntBoss.name+"を撃破");
      checkGuildPromotion(s);
    }
    e.reports.unshift(report);
    e.hunt = null;
    return report;
  }
  // Each stop is on a painted road. The optional site borders that stretch of road.
  const raidRoads = {
    west: [[151,425],[207,418,"west"],[270,397,"clover"],[309,389,"dawn"],[391,369,"square"],[440,365,"linden"],[457,406],[508,433],[551,427],[553,387,"hall"]],
    east: [[1260,405],[1220,363,"east"],[1158,331],[1071,301],[987,272],[881,265],[805,276,"wind"],[699,302,"brook"],[659,318],[644,358],[612,385],[553,387,"hall"]],
    riverside: [[1024,614],[961,580,"sunny"],[950,560],[891,532,"mill"],[808,515],[782,512],[720,501],[647,478],[620,465],[579,447],[551,427],[553,387,"hall"]],
    north: [[245,136],[306,165],[354,180,"orchard"],[404,198],[365,220,"birch"],[314,245],[284,281],[259,318,"dawn"],[254,359],[270,397,"west"],[353,379],[440,365,"linden"],[457,406],[508,433],[553,387,"hall"]],
    south: [[632,674],[646,607],[646,573,"south"],[645,549],[646,516],[647,478],[620,465],[579,447],[551,427],[553,387,"hall"]]
  };
  // Each stop costs one raid beat. The outer roads join the old town lanes.
  const approaches = {
    west: [[-355,294],[-305,308],[-255,331],[-205,344,"westPass"],[-159,343],[-134,367],[-121,398],[-89,417],[-44,421,"westBend"],[20,410],[83,412]],
    east: [[1715,247],[1671,256],[1635,281],[1598,302],[1542,311,"eastRidge"],[1493,315],[1467,337],[1460,365],[1425,378,"eastTurn"],[1364,377],[1311,388]],
    north: [[952,-132],[971,-107],[965,-84],[933,-64,"upperBridge"],[875,-62],[820,-62],[760,-62],[703,-58],[642,-39],[576,-30],[514,-31],[452,-29,"northSaddle"],[401,-12],[380,16],[346,42],[294,58],[257,79],[235,106]],
    riverside: [[1260,844],[1278,815],[1267,787],[1229,774,"reedBank"],[1171,786],[1115,782],[1074,759],[1051,731],[1013,719,"riverTurn"],[960,718],[929,697],[937,668],[980,644]],
    south: [[461,918],[432,895],[438,873],[455,850,"southRise"],[449,824],[471,804],[526,796],[583,794],[635,784,"southFork"],[684,776],[710,751],[707,723],[681,700]]
  };
  const plaza = [635,470,"hall"];
  const westPlaza = [[554,436],[596,452],plaza];
  const oldTerritoryRoads = {
    west:[...approaches.west,...raidRoads.west.slice(0,8),...westPlaza],
    east:[...approaches.east,...raidRoads.east.slice(0,10),[646,398],[646,433],plaza],
    north:[...approaches.north,...raidRoads.north.slice(0,3),[378,182],[394,189],...raidRoads.north.slice(3,14),...westPlaza],
    riverside:[...approaches.riverside,...raidRoads.riverside.slice(0,7),[680,488],plaza],
    south:[...approaches.south,...raidRoads.south.slice(0,5),plaza]
  };
  const switchbacks = {
    west:[[-380,424],[-348,413],[-306,415],[-282,395],[-292,373],[-343,356],[-367,333]],
    east:[[1756,452],[1730,425],[1678,419],[1656,393],[1674,365],[1720,348],[1730,307]],
    north:[[750,-156],[775,-132],[820,-120],[858,-130],[876,-149],[908,-144]],
    riverside:[[1414,794],[1371,779],[1346,747],[1311,735],[1288,757],[1306,790],[1310,821]],
    south:[[685,937],[652,912],[615,893],[574,901],[557,922],[513,925],[491,905]]
  };
  const territoryRoads = Object.fromEntries(Object.entries(oldTerritoryRoads).map(([id,path])=>[id,[...switchbacks[id],...path]]));
  const raidRoute = raid => (raid.routeVersion === 2 ? territoryRoads : raid.outer ? oldTerritoryRoads : raidRoads)[raid.road];
  const defenseTypes = {
    watch:{range:185,power:8,interval:2,hp:14,options:["fire","range","rapid"],effect:"中射程の単体射撃"},
    bow:{range:310,power:20,interval:4,hp:12,options:["boss","range","rapid"],effect:"長射程・高威力の単体射撃"},
    magic:{range:155,power:6,interval:3,hp:12,splash:90,options:["aura","range","boss"],effect:"着弾点の周囲90以内を範囲攻撃"},
    wall:{range:78,power:0,interval:1,hp:20,options:["aura","range"],effect:"範囲に入った敵を一度足止め"}
  };
  const defenseOptions = {
    fire:{name:"火矢",effect:"命中後、2拍にわたり3ずつ追加ダメージ",cost:1500},
    range:{name:"射程延長",effect:"射程・効果範囲＋60",cost:1400},
    rapid:{name:"連射機構",effect:"射撃間隔を1拍短縮",cost:1900},
    boss:{name:"対ヌシ特効",effect:"ヌシへの威力が2倍",cost:1800},
    aura:{name:"鈍足のオーラ",effect:"効果範囲内の敵を一度、追加で1拍足止め",cost:1600}
  };
  const newDefense = kind => ({level:1,hp:defenseTypes[kind].hp,option:null});
  function defenseStats(s,site,kind=s.town.plots[site]) {
    const spec = defenseTypes[kind];
    const {level,hp,option} = s.town.defenses[site] || newDefense(kind);
    return {...spec,level,hp,option,maxHP:spec.hp+8*(level-1),
      range:spec.range+20*(level-1)+(option==="range" ? 60 : 0)+(s.town.landmark==="observatory" ? 40 : 0),
      power:spec.power && spec.power+4*(level-1), interval:spec.interval-Number(option==="rapid"),
      delay:1+level,upgradeCost:level<5 ? buildingCatalog[kind].cost*(level+1) : 0};
  }
  function improveDefense(s,site,option) {
    const kind = s.town.plots[site], spec = defenseTypes[kind];
    check(spec && !s.town.repairs[site] && !s.raids.active,"稼働中の防衛施設を平時に選んでください。");
    const stats = defenseStats(s,site), facility = s.town.defenses[site];
    if (option === undefined) {
      check(stats.upgradeCost,"レベルは上限です。");
      spend(s,null,stats.upgradeCost);
      facility.level++;
      facility.hp += 8;
    } else {
      check(spec.options.includes(option) && stats.option!==option,"新しく取り付ける効果を選んでください。");
      spend(s,null,defenseOptions[option].cost);
      facility.option = option;
    }
  }
  const distanceOnMap = (a,b) => Math.hypot(a[0]-b[0],2*(a[1]-b[1]));
  const guardPosts = {front:"街道の要点",gate:"町の入口",plaza:"広場・ホール（最終ライン）"};
  function guardPost(r,p,index) {
    const key = r.assignments?.[p.id] || (index%4===3 ? "gate" : "plaza");
    return {key,step:guardStep(r,key)};
  }
  function guardStep(r,key) {
    const road = raidRoute(r);
    return key==="front" ? Math.max(1,road.findIndex(stop=>plotForSite(stop[2])?.road)) :
      key==="gate" ? Math.max(1,road.length-7) : road.length-1;
  }
  function assignGuard(s,id,post) {
    const warning = s.raids.warning;
    check(warning?.routeVersion===2 && raidDefenders(s).some(p=>p.id===id),"予告中に町にいる守備隊員を選んでください。");
    check(post==="auto" || Object.hasOwn(guardPosts,post),"守備位置を選んでください。");
    warning.assignments ??= {};
    if (post==="auto") delete warning.assignments[id];
    else warning.assignments[id] = post;
  }
  function terrainAt(stop) {
    if (stop[2]==="upperBridge" || (stop[0]===881 && stop[1]===265)) return "橋";
    return ["westPass","eastRidge","northSaddle","riverTurn","southFork"].includes(stop[2]) ? "隘路" : "";
  }
  const roadNames = {west:"西街道", east:"東街道", north:"北の丘道", riverside:"川沿いの道", south:"南門"};
  const raidBeat = 2500;
  function restoreRaids(s) {
    s.raids ??= {nextWeek:Math.max(4,s.week+1), peak:0, warning:null, active:null, reports:[]};
    s.town.repairs ??= {};
    s.town.defenses ??= {};
    for (const [site,kind] of Object.entries(s.town.plots)) {
      if (defenseTypes[kind] && !s.town.defenses[site]) {
        const facility = s.town.defenses[site] = newDefense(kind);
        if (s.town.repairs[site]) facility.hp = 0;
      }
    }
  }
  function forecastIfDue(s) {
    const observed = s.town.landmark === "observatory";
    if (s.raids.active || s.raids.warning || s.week + Number(observed) < s.raids.nextWeek) return;
    raidForecast(s,observed);
  }
  function raidForecast(s,observed,source = null) {
    const craft = Object.values(s.town.workshops).reduce((n,shop) => n + shop.level-1,0);
    const growth = s.metrics[0] + s.ranks.renown + Object.keys(s.town.plots).length*2 + craft +
      s.roster.reduce((n,p) => n + p.level,0);
    const baseTier = s.raids.peak = Math.max(s.raids.peak,Math.floor(growth/8));
    const hyakki = !!source?.hyakki;
    const tier = baseTier + (source?.tierBonus || 0);
    const surprise = !hyakki && !source?.approachId && s.raids.reports.length > 0 && Math.random() < .08;
    const roads = Object.keys(raidRoads);
    const count = source?.countOverride != null
      ? Math.max(2, source.countOverride)
      : (hyakki ? Math.max(6, 5 + baseTier) : (surprise ? 2+Math.floor(baseTier/2) : 3+baseTier));
    const boss = hyakki || !!source?.forceBoss || (s.raids.reports.length>0 && Math.random()<.12);
    const due = source?.dueOverride != null ? source.dueOverride : (surprise ? 0 : Math.round(weekMillis*3/7));
    const plan = {routeVersion:2, outer:true, road:source?.road || roads[Math.floor(Math.random()*roads.length)], tier, surprise,
      count, boss, due};
    if (source?.territoryId) plan.sourceTerritory = source.territoryId;
    if (source?.factionId) plan.sourceFaction = source.factionId;
    if (source?.approachId) plan.sourceApproach = source.approachId;
    if (hyakki) {
      plan.hyakki = true;
      if (source.dungeonId) plan.sourceDungeon = source.dungeonId;
      if (source.dungeonName) plan.sourceDungeonName = source.dungeonName;
    }
    const columns = {
      west:["boar","goblin","goblin","orc"], east:["orc","bandit","boar"],
      north:["moth","bandit","orc"], riverside:["shell","bandit","shell"],
      south:["goblin","goblin","orc"]
    };
    const leadFoe = source?.factionId && monsterFactions[source.factionId]?.foe;
    const column = hyakki
      ? [leadFoe || "orc", "orc", "moth", "crystal", "shell", "goblin", ...columns[plan.road]]
      : (leadFoe ? [leadFoe, leadFoe, ...columns[plan.road]] : columns[plan.road]);
    plan.kinds = Array.from({length:plan.count},(_,i) => {
      if (plan.boss && i === plan.count-1) return "ram";
      if (hyakki && plan.count >= 5 && i === plan.count-2) return "warden";
      return column[i%column.length];
    });
    if (observed) {
      plan.dueWeek = source ? s.week : Math.max(s.week,s.raids.nextWeek);
      plan.observed = true;
    }
    if (surprise && !observed) beginRaid(s,plan);
    else s.raids.warning = plan;
  }
  function beginRaid(s,plan) {
    const enemies = Array.from({length:plan.count}, (_,i) => {
      const boss = !!plan.boss && i === plan.count-1;
      const kind = plan.routeVersion === 2 && plan.kinds?.[i];
      const hp = (kind ? Math.ceil(foes[kind].hp*.6) : boss ? 24 : 10) + plan.tier*2;
      const paired = kind === "goblin" && plan.kinds[i-1] === "goblin";
      return {hp,maxHP:hp,boss,step:paired ? 1-i : -i,...(plan.routeVersion === 2 ? {id:"foe-"+i,kind:kind || (boss ? "warden" : "boar")} : {})};
    });
    s.raids.warning = null;
    s.raids.active = {...plan,knights:s.town.landmark === "castle",enemies,elapsed:0,hits:[],damaged:[],injured:[],gold:0,food:0,discontent:0};
    if (plan.routeVersion===2) {
      const r = s.raids.active;
      Object.assign(r,{round:0,ready:{},patched:{},withdrawn:{},posts:{},contributions:{},assignments:{...plan.assignments}});
      raidDefenders(s).forEach((p,i)=>{ r.assignments[p.id] = guardPost(r,p,i).key; });
    }
  }
  function raidDefenders(s) {
    const home = s.roster.filter(p => !awayMember(s,p.id));
    return home.concat(visitorList(s).filter(p => !p.mission)).filter(p => !s.raids.active?.withdrawn?.[p.id] && !p.injury && !p.recovery?.pregnancy && currentHP(s,p)>0);
  }
  function raidPost(road,index) {
    return Math.max(1, road.length-3-index%4);
  }
  function repairQuote(s,id) {
    const facility = s.town.defenses[id];
    const worn = facility && facility.hp<defenseStats(s,id).maxHP;
    check(Object.hasOwn(s.town.repairs,id) || worn,"修理する建物を選んでください。");
    const hands = Object.entries(s.town.workshops).reduce((total,[site,shop]) =>
      total + (site==="hall" && s.town.smithReadyWeek>s.week ? 0 : shop.level-1),0);
    const severity = id === "hall" ? 2 : 1;
    const price = Math.ceil(36*severity/(1+hands*.6));
    const subsidy = Math.min(price,s.town.repairFund || 0);
    return {local:hands>0,cost:price-subsidy,subsidy,
      weeks:Math.max(1,3+severity-hands), chance:Math.min(1,.65+.12*hands)};
  }
  function startRepair(s,id) {
    check(!s.town.repairs[id]?.remaining,"修理待ちの建物を選んでください。");
    const quote = repairQuote(s,id);
    check(!s.town.defenses[id] || !s.raids.active,"防衛施設の修理は襲撃後に発注できます。");
    check(guildGold(s)>=quote.cost,"修理資金が足りません。");
    s.gold -= quote.cost;
    if (quote.subsidy) s.town.repairFund -= quote.subsidy;
    s.town.repairs[id] = {remaining:quote.weeks,chance:quote.chance,delayed:false};
  }
  function progressRepairs(s) {
    for (const [id,job] of Object.entries(s.town.repairs)) {
      if (!job.remaining || --job.remaining>0) continue;
      if (!job.delayed && Math.random()>=job.chance) {
        job.remaining = 1;
        job.delayed = true;
      } else {
        delete s.town.repairs[id];
        if (s.town.defenses[id]) s.town.defenses[id].hp = defenseStats(s,id).maxHP;
      }
    }
  }
  function raidDamage(s,r,id) {
    if (!id || (id!=="hall" && !s.town.plots[id]) || r.damaged.includes(id)) return;
    r.damaged.push(id);
    const job = s.town.repairs[id] ??= {remaining:0};
    if (s.town.defenses[id]) s.town.defenses[id].hp = 0;
    if (job.remaining) job.remaining++;
    const severity = id==="hall" ? 3 : 1;
    const gold = Math.min(Math.max(0,guildGold(s)),severity*(8+r.tier));
    const food = Math.min(s.town.food,severity*(2+r.tier));
    const discontent = Math.min(s.metrics[3],severity*2);
    s.gold -= gold; s.town.food -= food; s.metrics[3] -= discontent;
    r.gold += gold; r.food += food; r.discontent += discontent;
    if (id==="hall" || Math.random()<.25) {
      const victim = s.roster.find(p => !awayMember(s,p.id) && !p.injury && currentHP(s,p)>0);
      if (victim) {
        victim.missingHP += Math.min(currentHP(s,victim),severity*3);
        victim.readyWeek = Math.max(victim.readyWeek,s.week+2);
        victim.injury = {kind:"襲撃による負傷",readyWeek:victim.readyWeek};
        record(victim,s.week,"町の防衛で負傷。第"+victim.readyWeek+"週まで療養。");
        r.injured.push(victim.name);
      } else if (!r.injured.includes(artisanName(s.town.workshops.hall))) {
        s.town.smithReadyWeek = s.week+2;
        r.injured.push(artisanName(s.town.workshops.hall));
      }
    }
  }
  function finishRaid(s,r) {
    const fallen = r.enemies.filter(e => e.hp===0);
    const hyakkiBonus = r.hyakki && fallen.length === r.count ? 2 : 0;
    const ore = fallen.length + hyakkiBonus, herb = fallen.filter(e => e.boss).length + hyakkiBonus;
    s.stock.ore += ore; s.stock.herb += herb;
    const repelled = fallen.length === r.count;
    const credit = repelled ? Math.min(100-s.metrics[1],2+r.tier+(r.hyakki ? 5 : 0)) : 0;
    s.metrics[1] += credit;
    s.raids.credit = (s.raids.credit || 0) + credit;
    const bossKind = fallen.find(e=>e.boss)?.kind;
    if (r.hyakki && repelled) {
      s.milestones.unshift({week:s.week,message:roadNames[r.road]+"へ押し寄せた百鬼夜行を撃退！ 町を守り抜いた大偉業として記す。"});
    } else if (herb) {
      s.milestones.unshift({week:s.week,message:roadNames[r.road]+"で"+(bossKind ? "《"+foes[bossKind].name+"》と呼ばれるヌシを討伐。" : "襲撃のヌシを討伐。")+"町の防衛の偉業として記す。"});
    }
    const {road,surprise,count,damaged,injured,gold,food,discontent} = r;
    const subsidy = s.town.landmark==="exchange" && damaged.length ? 72 : 0;
    if (subsidy) s.town.repairFund = (s.town.repairFund || 0)+subsidy;
    s.raids.reports.unshift({contributions:r.contributions || {},landmark:s.town.landmark,subsidy,week:s.week,road,surprise,count,damaged,injured,gold,food,discontent,ore,herb,...(bossKind ? {bossKind} : {}),...(r.hyakki ? {hyakki:true,sourceDungeonName:r.sourceDungeonName || null} : {}),...(r.sourceTerritory ? {sourceTerritory:r.sourceTerritory} : {}),credit,repelled,knights:!!r.knights});
    recordRaidFeats(s,s.raids.reports[0]);
    checkGuildPromotion(s);
    s.raids.active = null;
    s.raids.nextWeek = s.week + 3 + Math.floor(Math.random()*3);
  }
  function contribution(r,id,name,post) {
    return r.contributions[id] ??= {name,post,damage:0,kills:0,delay:0,support:0};
  }
  function raidStrike(r,id,record,enemy,power,label) {
    const amount = Math.min(enemy.hp,power);
    enemy.hp -= amount;
    record.damage += amount;
    if (!enemy.hp) record.kills++;
    r.hits.push({source:id,target:r.enemies.indexOf(enemy),label});
  }
  function delayEnemy(r,id,record,enemy,beats) {
    (enemy.delays ??= {});
    if (enemy.delays[id]) return;
    enemy.delays[id] = true;
    enemy.wait = (enemy.wait || 0) + beats;
    record.delay += beats;
    r.hits.push({source:id,target:r.enemies.indexOf(enemy),label:"足止め"});
  }
  function defendWithFacilities(s,r,road,invaders) {
    for (const [site,facility] of Object.entries(s.town.defenses)) {
      if (s.town.repairs[site]) continue;
      const kind = s.town.plots[site], spec = defenseStats(s,site);
      const center = defenseCenter(site,s.town.plots), place = plotForSite(site);
      const record = contribution(r,site,buildingCatalog[kind].name,place.name);
      const nearby = invaders.filter(e=>e.hp && distanceOnMap(center,road[e.step])<=spec.range);
      if (!nearby.length) continue;
      const target = nearby[0];
      if (kind==="wall" || spec.option==="aura") {
        for (const e of nearby) delayEnemy(r,site,record,e,(kind==="wall" ? spec.delay : 0)+Number(spec.option==="aura")+Number(!!terrainAt(road[e.step])));
      }
      if (spec.power && (r.ready[site] || 0)<=r.round) {
        const targets = kind==="magic" ? invaders.filter(e=>e.hp && distanceOnMap(road[target.step],road[e.step])<=spec.splash) : [target];
        for (const e of targets) {
          const power = spec.power*(e.boss && spec.option==="boss" ? 2 : 1) + (terrainAt(road[e.step]) ? 2 : 0);
          raidStrike(r,site,record,e,power,kind==="magic" ? "範囲攻撃" : "射撃");
          if (e.hp && spec.option==="fire") e.burn = {site,beats:2};
        }
        r.ready[site] = r.round+spec.interval;
      }
      for (const e of nearby) {
        if (!e.hp || distanceOnMap(center,road[e.step])>78 || e.contacted?.includes(site)) continue;
        (e.contacted ??= []).push(site);
        facility.hp = Math.max(0,facility.hp-(4+r.tier+Number(e.boss)*3+(e.kind==="ram" ? 6 : 0)));
        if (s.town.landmark==="manufactory" && !r.patched[site]) {
          r.patched[site] = true;
          facility.hp = Math.min(spec.maxHP,facility.hp+8);
          contribution(r,"manufactory",landmarks.manufactory.name,place.name).support++;
        }
        if (!facility.hp) {
          s.town.repairs[site] = {remaining:0};
          if (!r.damaged.includes(site)) r.damaged.push(site);
          break;
        }
      }
    }
  }
  function defendAtPost(s,r,key,members,enemies) {
    if (!members.length || !enemies.length) return;
    const fight = r.posts[key] ??= {round:0,covers:{},guards:{},haste:{},shaken:{}};
    fight.round++;
    const unit = members.map(p=>({id:p.id,hp:currentHP(s,p),mp:currentMP(p),maxHP:outfittedStat(s,p,"hp"),state:"ok"}));
    const leader = unit.find(u=>u.id===s.leader) || unit[0];
    const team = {unit,leader:leader.id,meds:s.supplies.medicine,fight:{...fight,enemies}};
    const getPerson = id => members.find(p=>p.id===id);
    unit.sort((a,b)=>(outfittedStat(s,getPerson(b.id),"spd")+(fight.haste[b.id] || 0))-
      (outfittedStat(s,getPerson(a.id),"spd")+(fight.haste[a.id] || 0)));
    for (const u of unit) {
      const nearest = enemies.find(e=>e.hp);
      if (!nearest) break;
      const p = getPerson(u.id), record = contribution(r,u.id,p.name,guardPosts[key]);
      delete fight.covers[u.id];
      const pick = p.gambits?.length && chooseGambit(s,team,u,fight.round,p);
      const action = pick?.action || "attack", target = pick?.target || nearest, skill = abilities[action];
      record.lastAction = (pick ? "オーダー"+pick.rule+" ・ " : "")+(skill?.name || actions[action]);
      if (action==="flee") {
        r.withdrawn[p.id] = true;
        u.state = "retired";
        continue;
      }
      if (skill || ["heal","cleanse"].includes(action)) {
        p.spentMP += s.town.landmark==="baths" ? 1 : 2;
        u.mp = currentMP(p);
      }
      if (action==="attack" || skill?.atk) {
        const attack = outfittedStat(s,p,"atk")*(s.wielder===p.id ? bladeMultiplier(s.weaponQuality) : 1);
        const power = Math.max(1,Math.ceil(attack/2)-(fight.shaken[p.id] ? 2 : 0))+abilityPower(p,action,"atk")+
          (s.town.landmark==="memorial" ? 3 : 0)+(s.town.landmark==="academy" && pick ? 4 : 0);
        raidStrike(r,p.id,record,target,power,record.lastAction);
        if (skill?.feint && target.hp) target.feint = skill.feint;
      } else {
        record.support++;
        if (action==="cover") fight.covers[p.id] = target.id;
        if (action==="cleanse") delete fight.shaken[target.id];
        if (skill?.def) fight.guards[target.id] = abilityPower(p,action,"def");
        if (skill?.spd) fight.haste[target.id] = abilityPower(p,action,"spd");
        if (action==="heal" || action==="medicine" || skill?.heal) {
          let power = abilityPower(p,action,"heal") || 4;
          if (action==="medicine") {
            const kit = packSupplies(s,null,"medicine",1);
            power = supplyPower("medicine",kit[0].quality);
            team.meds--;
          }
          const patient = getPerson(target.id);
          patient.missingHP = Math.max(0,patient.missingHP-power);
          target.hp = currentHP(s,patient);
        }
      }
    }
    for (const e of enemies.filter(e=>e.hp)) {
      const available = unit.filter(u=>u.state==="ok" && u.hp>0);
      const intended = monsterTarget(e.kind,available);
      if (!intended) break;
      if (shellRecovery(e,e.maxHP)) continue;
      const u = available.find(a=>fight.covers[a.id]===intended.id) || intended;
      const p = getPerson(u.id);
      const hit = damageAfterFeint(e,Math.max(1,7+r.tier+(e.boss ? 5 : e.kind==="orc" ? 3 : 0)-Math.floor(outfittedStat(s,p,"def")/3)-
        (fight.guards[p.id] || 0)-(s.town.landmark==="baths" ? 2 : 0)));
      p.missingHP += Math.min(u.hp,hit);
      u.hp = currentHP(s,p);
      if (e.kind==="moth") {
        p.spentMP += Math.min(2,u.mp);
        u.mp = currentMP(p);
      }
      if (!u.hp) {
        r.withdrawn[p.id] = true;
        if (!r.injured.includes(p.name)) r.injured.push(p.name);
        p.readyWeek = Math.max(p.readyWeek || 0,s.week+2);
        p.injury = {kind:"防衛戦で負傷",readyWeek:p.readyWeek};
      } else if (e.boss) fight.shaken[p.id] = true;
    }
    if (s.town.landmark==="cathedral") for (const u of unit.filter(u=>u.hp && u.state==="ok")) {
      const p = getPerson(u.id);
      if (p.missingHP) {
        p.missingHP = Math.max(0,p.missingHP-3);
        contribution(r,"cathedral",landmarks.cathedral.name,guardPosts[key]).support++;
      }
    }
  }
  function defenseRound(s,r) {
    const road = raidRoute(r), last = road.length-1;
    r.round++;
    r.hits = [];
    const live = r.enemies.filter(e=>e.hp && !e.escaped && e.step>=0).sort((a,b)=>b.step-a.step);
    for (const e of live) {
      if (!e.burn?.beats) continue;
      raidStrike(r,e.burn.site,r.contributions[e.burn.site],e,3,"火矢");
      e.burn.beats--;
    }
    defendWithFacilities(s,r,road,live.filter(e=>e.step<last));
    const allies = raidDefenders(s);
    allies.forEach((p,i)=>{ r.assignments[p.id] ??= guardPost(r,p,i).key; });
    for (const key of ["front","gate","plaza"]) {
      const members = allies.filter(p=>r.assignments[p.id]===key);
      const step = guardStep(r,key);
      const enemies = live.filter(e=>e.hp && (key==="plaza" ? e.step===last : Math.abs(step-e.step)<=1));
      defendAtPost(s,r,key,members,enemies);
    }
    const reinforcements = [
      [r.knights,"knights","騎士団",16+r.tier,Math.floor(last/2),Math.ceil(last/2)],
      [s.town.landmark==="exchange","mercenaries","交易会館の傭兵",7,last,2],
      [s.town.ward,"hall","ホールの加護",s.town.ward,last,3]
    ];
    for (const [enabled,id,name,power,step,range] of reinforcements) {
      const enemy = enabled && live.find(e=>e.hp && Math.abs(e.step-step)<=range);
      if (enemy) raidStrike(r,id,contribution(r,id,name,id==="knights" ? "街道" : "広場"),enemy,power,"迎撃");
    }
    const finalGuard = raidDefenders(s).some(p=>r.assignments[p.id]==="plaza");
    for (const e of r.enemies) {
      if (!e.hp || e.escaped) continue;
      e.previousStep = e.step;
      if (e.wait) { e.wait--; continue; }
      if (e.step < last) { e.step++; continue; }
      if (finalGuard) continue;
      e.escaped = true;
      for (const stop of road) for (const site of plotForSite(stop[2])?.sites || []) {
        if (!s.town.defenses[site]) raidDamage(s,r,site);
      }
      raidDamage(s,r,"hall");
    }
    if (r.enemies.every(e=>!e.hp || e.escaped)) finishRaid(s,r);
  }
  function raidRound(s,r) {
    if (r.routeVersion === 2) return defenseRound(s,r);
    const road = raidRoute(r), last = road.length-1;
    r.hits = [];
    const attack = (source,power,at,radius) => {
      const target = r.enemies.find(e => e.hp>0 && e.step>=0 && e.step<last && Math.abs(at-e.step)<=radius);
      if (!target) return;
      target.hp = Math.max(0,target.hp-power);
      r.hits.push({source,target:r.enemies.indexOf(target)});
    };
    for (const [id,kind] of Object.entries(s.town.plots)) {
      const power = buildingCatalog[kind].defense;
      if (!power || s.town.repairs[id]) continue;
      const plot = plotForSite(id);
      const post = road.findIndex(stop => stop[2]===plot.id);
      // Only the town-center defenses can cover the plaza from another street.
      if (post<0 && plot.road) continue;
      attack(id,power,post<0 ? last-2 : post,kind==="wall" ? 1 : 3);
    }
    if (r.knights) attack("knights",16+r.tier,Math.floor(last/2),Math.ceil(last/2));
    if (s.town.ward) attack("hall",s.town.ward,last-1,3);
    raidDefenders(s).forEach((p,i) =>
      attack(p.id,Math.max(1,Math.ceil(outfittedStat(s,p,"atk")/2)),raidPost(road,i),2));
    for (const enemy of r.enemies) {
      if (enemy.hp<=0 || enemy.step===last) continue;
      enemy.step++;
      if (enemy.step>=0) {
        const stop = road[enemy.step][2];
        for (const site of plotForSite(stop)?.sites || [stop]) raidDamage(s,r,site);
      }
    }
    if (r.enemies.every(e => !e.hp || e.step===last)) finishRaid(s,r);
  }
  function advanceRaid(s,from,to) {
    let changed = false;
    const warning = s.raids.warning;
    if (warning && s.week >= (warning.dueWeek ?? s.week) && to>=warning.due) {
      beginRaid(s,warning);
      from = Math.max(from,warning.due);
      changed = true;
    }
    const raid = s.raids.active;
    if (raid) {
      raid.elapsed += to-from;
      while (raid.elapsed>=raidBeat && s.raids.active) {
        raid.elapsed -= raidBeat;
        raidRound(s,raid);
        changed = true;
      }
    }
    return changed;
  }
  function raidRecall(s,team) {
    check(s.raids.active && parties(s).includes(team) && team.phase==="explore","襲撃中に遠征隊を呼び戻せます。");
    settle(s,team,"町の防衛のため緊急帰還");
    const r = s.raids.active;
    if (r?.routeVersion===2) raidDefenders(s).forEach((p,i)=>{ r.assignments[p.id] ??= guardPost(r,p,i).key; });
  }
  function nextWeek(s, work = false) {
    check(!anyAway(s) || (!work && parties(s).some(team => team.trip?.pending)), "全隊の帰還を待ってください。");
    if (work) { check(!weekStarted(s), "今週はすでに遠征しました。"); s.gold += 30; }
    else check(weekStarted(s) || parties(s).some(t => t.leaveWeek === s.week), "帰還後または休暇中に週の締めができます。");
    advanceRaid(s,s.clock.elapsed,weekMillis);
    s.clock.elapsed = 0;
    startWeek(s);
  }
  // Elapsed time uses standard-speed milliseconds at every playback speed.
  const weekMillis = 240000;
  const weekSpeeds = [0.5, 1, 2];
  function advanceTime(s,millis) {
    if (s.clock.paused || !Number.isFinite(millis) || millis <= 0) return false;
    millis *= s.clock.speed;
    let changed = false;
    while (millis > 0) {
      const from = s.clock.elapsed;
      const boundary = [departureDelay,weekMillis/2,weekMillis].find(time => time>from);
      const step = Math.min(millis,boundary-from);
      s.clock.elapsed += step;
      millis -= step;
      changed = advanceRaid(s,from,s.clock.elapsed) || changed;
      if (s.clock.elapsed >= departureDelay && s.clock.dispatchedWeek !== s.week && !emergencyParty(s))
        changed = dispatchMorning(s) || changed;
      if (s.clock.elapsed >= weekMillis / 2 && startGuestMissions(s)) changed = true;
      if (s.clock.elapsed === weekMillis) { s.clock.elapsed = 0; startWeek(s); changed = true; }
    }
    return changed;
  }
  // === Monster Territories, Factions, Scouting & Early Subjugation ===
  const monsterFactions = {
    boar: {
      id:"boar", name:"苔イノシシの群れ", foe:"boar", color:"#5d8444", temperament:"territorial",
      rivals:["goblin","orc"], preferred:["mossWoods","lilyHollow"], loot:"herb",
      note:"森や沢に縄張りを作る猪の群れ。普段は穏やかだが追い詰められると暴走する。"
    },
    goblin: {
      id:"goblin", name:"ゴブリン小鬼団", foe:"goblin", color:"#c4782e", temperament:"expansionist",
      rivals:["boar","shell","bandit"], preferred:["lilyHollow","silverCanal","mossWoods"], loot:"ore",
      note:"数で押し広げる小鬼の群れ。隙のある生息域へ素早く進出する。"
    },
    orc: {
      id:"orc", name:"オーク戦団", foe:"orc", color:"#b84638", temperament:"aggressive",
      rivals:["goblin","bandit","boar"], preferred:["amberMines","calderaCrags"], loot:"ore",
      note:"好戦的な大柄の戦団。勢力が強まると他勢力を駆逐して拡大する。"
    },
    bandit: {
      id:"bandit", name:"荒野の盗賊団", foe:"bandit", color:"#86557b", temperament:"opportunist",
      rivals:["orc","goblin","moth"], preferred:["amberMines","starRuins"], loot:"ore",
      note:"街道と廃墟を根城にする賊の集団。他勢力が争う隙を狙って勢力を伸ばす。"
    },
    shell: {
      id:"shell", name:"水鏡ガメの古群", foe:"shell", color:"#357b8a", temperament:"defensive",
      rivals:["goblin","crystal"], preferred:["silverCanal","lilyHollow"], loot:"herb",
      note:"水辺を守る硬甲の群れ。他種族と共存しやすいが、縄張りを荒らされると激しく反撃する。"
    },
    crystal: {
      id:"crystal", name:"晶角の群れ", foe:"crystal", color:"#4b6eb4", temperament:"territorial",
      rivals:["orc","moth","shell"], preferred:["calderaCrags","frostPeaks"], loot:"ore",
      note:"鉱石の魔力を帯びた魔獣の群れ。岩場や高山で他勢力とせめぎ合う。"
    },
    moth: {
      id:"moth", name:"星粉ガの夜群", foe:"moth", color:"#7657a6", temperament:"swarming",
      rivals:["crystal","bandit"], preferred:["starRuins","frostPeaks","eclipseRidge"], loot:"herb",
      note:"星粉を撒き散らす夜行の群れ。古跡や高地で突如大発生する。"
    }
  };
  const territoryStatuses = {
    coexist: { id:"coexist", name:"安定（共存）", short:"共存", color:"#4d8a5b", note:"複数勢力の均衡が保たれ、穏やかに共存している。" },
    tense:   { id:"tense",   name:"緊張（小競り合い）", short:"緊張", color:"#c98b2e", note:"勢力同士の争いや拡大の兆しがあり、緊張が高まっている。" },
    danger:  { id:"danger",  name:"危険（共存崩壊）", short:"危険", color:"#c44536", note:"共存が崩れ、強勢力が暴走・拡大している。放置すると襲撃や周辺被害につながる。" }
  };
  const territoryDefs = {
    mossWoods:    { id:"mossWoods",    name:"苔むす西の森",   direction:"西",   dungeon:"moss",    road:"west",      center:[-960,355],  neighbors:["eclipseRidge","lilyHollow"],  rank:0, baseThreat:1, initial:{ factions:{ boar:46, goblin:24 }, tension:24, scoutedWeek:1 } },
    lilyHollow:   { id:"lilyHollow",   name:"鈴蘭の隠れ沢",   direction:"南西", dungeon:"hollow",  road:"west",      center:[-690,815],  neighbors:["mossWoods","starRuins"],      rank:0, baseThreat:1, initial:{ factions:{ shell:42, boar:30 }, tension:18, scoutedWeek:1 } },
    amberMines:   { id:"amberMines",   name:"琥珀の東岩山",   direction:"東",   dungeon:"mine",    road:"east",      center:[2230,330],  neighbors:["frostPeaks","calderaCrags"],  rank:1, baseThreat:2, initial:{ factions:{ orc:44, bandit:32 }, tension:42, scoutedWeek:1 } },
    calderaCrags: { id:"calderaCrags", name:"紅蓮の東峻嶺",   direction:"南東", dungeon:"caldera", road:"east",      center:[2120,775],  neighbors:["amberMines","silverCanal"],   rank:2, baseThreat:3, initial:{ factions:{ crystal:46, orc:34 }, tension:40, scoutedWeek:0 } },
    silverCanal:  { id:"silverCanal",  name:"銀泉の下流谷",   direction:"南東", dungeon:"canal",   road:"riverside", center:[1540,1135], neighbors:["calderaCrags","starRuins"],   rank:1, baseThreat:2, initial:{ factions:{ shell:44, goblin:28 }, tension:28, scoutedWeek:0 } },
    starRuins:    { id:"starRuins",    name:"星灯りの南丘陵", direction:"南",   dungeon:"archive", road:"south",     center:[640,1210],  neighbors:["silverCanal","lilyHollow"],   rank:1, baseThreat:2, initial:{ factions:{ moth:42, bandit:30 }, tension:32, scoutedWeek:0 } },
    frostPeaks:   { id:"frostPeaks",   name:"霜天の北連峰",   direction:"北",   dungeon:"spire",   road:"north",     center:[1100,-370], neighbors:["eclipseRidge","amberMines"],  rank:2, baseThreat:3, initial:{ factions:{ crystal:46, moth:32 }, tension:30, scoutedWeek:0 } },
    eclipseRidge: { id:"eclipseRidge", name:"無明の北西奥地", direction:"北西", dungeon:"eclipse", road:"north",     center:[-420,-280], neighbors:["frostPeaks","mossWoods"],     rank:3, baseThreat:4, initial:{ factions:{ moth:50, crystal:30 }, tension:36, scoutedWeek:0 } }
  };
  const subjugationTiers = {
    standard: { name:"標準報奨", multiplier:1, bonus:0 },
    generous: { name:"厚遇報奨", multiplier:1.4, bonus:12 }
  };
  const territoryStatusFor = tension => tension >= 70 ? "danger" : tension >= 40 ? "tense" : "coexist";
  function territorySituation(zone) {
    const dom = monsterFactions[zone.dominant], riv = zone.rival && monsterFactions[zone.rival];
    if (zone.status === "danger") {
      if (riv && dom.rivals.includes(riv.id))
        return dom.name+"と"+riv.name+"の争いで共存が崩壊し、周辺が危険な状態です。";
      return dom.name+"が勢力を急拡大させており、周辺へ溢れ出す危険があります。";
    }
    if (zone.status === "tense") {
      if (riv && dom.rivals.includes(riv.id))
        return dom.name+"と"+riv.name+"が縄張りをめぐって小競り合いを続けています。";
      return dom.name+"の活動が活発化し、生息域の均衡が揺らいでいます。";
    }
    if (riv) return dom.name+"と"+riv.name+"が縄張りを分け合い、安定して共存しています。";
    return dom.name+"が静かに縄張りを保ち、安定した状態です。";
  }
  function recalcTerritory(zone) {
    const entries = Object.entries(zone.factions)
      .filter(([id,power]) => Object.hasOwn(monsterFactions,id) && power >= 10)
      .sort((a,b) => b[1]-a[1]);
    if (!entries.length) {
      const def = territoryDefs[zone.id];
      const fallback = Object.keys(def.initial.factions)[0];
      entries.push([fallback, 24]);
    }
    zone.factions = Object.fromEntries(entries.map(([id,power]) => [id, Math.max(10, Math.min(100, Math.round(power)))]));
    zone.dominant = entries[0][0];
    zone.rival = entries[1]?.[0] || null;
    zone.tension = Math.max(0, Math.min(100, Math.round(zone.tension)));
    zone.status = territoryStatusFor(zone.tension);
    zone.situation = territorySituation(zone);
    return zone;
  }
  function makeInitialZone(id) {
    const def = territoryDefs[id], init = def.initial;
    const zone = recalcTerritory({
      id,
      factions: { ...init.factions },
      dominant: null,
      rival: null,
      tension: init.tension,
      status: "coexist",
      situation: "",
      dangerWeeks: 0,
      scoutedWeek: init.scoutedWeek,
      observedStatus: null,
      observedDominant: null,
      observedTension: null,
      observedWeek: 0,
      lastEvent: "",
      spilloverWeek: 0
    });
    if (init.scoutedWeek) {
      zone.observedStatus = zone.status;
      zone.observedDominant = zone.dominant;
      zone.observedTension = zone.tension;
      zone.observedWeek = init.scoutedWeek;
    }
    return zone;
  }
  function restoreTerritories(s) {
    s.territories ??= { zones:{}, subjugations:[], reports:[], nextId:1 };
    const t = s.territories;
    t.zones ??= {};
    t.subjugations ??= [];
    t.reports ??= [];
    t.nextId ??= 1;
    for (const id of Object.keys(territoryDefs)) {
      if (!t.zones[id]) t.zones[id] = makeInitialZone(id);
      else recalcTerritory(t.zones[id]);
    }
  }
  function addTerritoryReport(s, kind, territoryId, title, message) {
    const t = s.territories;
    const entry = { id:"rep-"+(t.nextId++), week:s.week, kind, territoryId, title, message };
    t.reports.unshift(entry);
    if (t.reports.length > 36) t.reports.length = 36;
    return entry;
  }
  function syncZoneObservation(zone, week) {
    zone.scoutedWeek = week;
    zone.observedStatus = zone.status;
    zone.observedDominant = zone.dominant;
    zone.observedTension = zone.tension;
    zone.observedWeek = week;
  }
  function scoutAptitude(s, p) {
    const job = jobs[p.job], family = familyJob(p);
    const specialist = family === "hunter" || family === "thief" || !!job.detect || !!job.forage || p.skills.includes("scout");
    const spd = outfittedStat(s,p,"spd"), dex = outfittedStat(s,p,"dex");
    const score = Math.round(spd + dex + p.level*3 + (specialist ? 18 : 0) + (p.skills.includes("scout") ? 8 : 0));
    const coverage = score >= 48 ? 3 : specialist ? 2 : 1;
    const label = coverage >= 3 ? "広域偵察（最大3域）" : coverage === 2 ? "偵察得意（最大2域）" : "周辺偵察（1域）";
    return { score, specialist, coverage, label };
  }
  function territoryScoutCandidates(s) {
    const solo = s.roster
      .filter(p => available(s,p) && !awayMember(s,p.id) && currentHP(s,p) > 0)
      .map(p => ({ kind:"person", id:p.id, name:p.name, job:jobName(p.job,p.sex), ...scoutAptitude(s,p), cost:20 }))
      .sort((a,b) => b.score - a.score);
    const group = parties(s)
      .filter(team => team.phase === "prep" && team.party.length && team.decisionWeek !== s.week && team.leaveWeek !== s.week &&
        !s.endgame.hunt?.teams.includes(partyNumber(s,team)) &&
        !team.party.some(id => s.raids.warning?.assignments?.[id]) &&
        team.party.every(id => available(s,person(s,id)) && currentHP(s,person(s,id)) > 0))
      .map(team => {
        const number = partyNumber(s,team);
        const members = team.party.map(id => scoutAptitude(s,person(s,id)));
        const best = members.reduce((a,b) => b.score > a.score ? b : a);
        const score = best.score + Math.round((members.length - 1) * 6);
        const coverage = Math.min(3, best.coverage + (members.length >= 2 && best.specialist ? 1 : 0));
        return { kind:"party", partyNumber:number, name:team.partyProfile.name, members:team.party.map(id => person(s,id).name),
          specialist:members.some(m => m.specialist), score, coverage,
          label:coverage >= 3 ? "広域偵察（最大3域）" : coverage === 2 ? "偵察得意（最大2域）" : "周辺偵察（1域）", cost:30 };
      })
      .sort((a,b) => b.score - a.score);
    return { solo, group };
  }
  function dispatchScout(s, { personId = null, partyNumber: number = null, territoryId = null } = {}) {
    check(!s.town.repairs?.hall, "ギルドホールの修理中は偵察を派遣できません。");
    check(!s.raids.active, "襲撃の迎撃中は偵察を派遣できません。");
    check(!territoryId || Object.hasOwn(territoryDefs, territoryId), "偵察先の生息域を選んでください。");
    let actors = [], actorLabel = "", cost = 20, coverage = 1, specialist = false, team = null;
    if (number != null) {
      team = parties(s)[number - 1];
      check(team && team.phase === "prep" && team.party.length, "出発前のパーティーを選んでください。");
      check(team.decisionWeek !== s.week && team.leaveWeek !== s.week, "この隊は今週すでに任務または休暇に入っています。");
      check(!s.endgame.hunt?.teams.includes(number), "合同討伐の参加隊は偵察に送れません。");
      check(!team.party.some(id => s.raids.warning?.assignments?.[id]), "守備配置中の隊は偵察に送れません。");
      actors = team.party.map(id => person(s,id));
      check(actors.every(p => available(s,p) && !awayMember(s,p.id) && currentHP(s,p) > 0), "偵察に向かえる状態の隊員だけで編成してください。");
      const best = actors.map(p => scoutAptitude(s,p)).reduce((a,b) => b.score > a.score ? b : a);
      specialist = actors.some(p => scoutAptitude(s,p).specialist);
      coverage = Math.min(3, best.coverage + (actors.length >= 2 && specialist ? 1 : 0));
      actorLabel = team.partyProfile.name;
      cost = 30;
    } else {
      const p = person(s,personId);
      check(p && available(s,p) && !awayMember(s,p.id) && currentHP(s,p) > 0, "町にいる活動可能な所属冒険者を選んでください。");
      const apt = scoutAptitude(s,p);
      actors = [p];
      actorLabel = p.name;
      specialist = apt.specialist;
      coverage = apt.coverage;
      cost = 20;
    }
    check(guildGold(s) >= cost, "偵察費（" + cost + "G）が足りません。");
    s.gold -= cost;
    const zones = Object.values(s.territories.zones);
    const chosen = [];
    if (territoryId) {
      chosen.push(s.territories.zones[territoryId]);
      if (coverage > 1) {
        const neighbors = territoryDefs[territoryId].neighbors
          .map(id => s.territories.zones[id])
          .sort((a,b) => (b.tension - a.tension) || (a.observedWeek - b.observedWeek));
        for (const n of neighbors) if (chosen.length < coverage) chosen.push(n);
      }
    } else {
      // Auto patrol prioritizes stale/unscouted or high-tension zones so scouts catch danger early!
      const ranked = [...zones].sort((a,b) => {
        const scoreOf = z => (z.observedWeek === 0 ? 35 : (s.week - z.observedWeek) * 12) + (z.tension >= 60 ? 45 : z.tension >= 40 ? 22 : 0);
        return scoreOf(b) - scoreOf(a);
      });
      for (const z of ranked) if (chosen.length < coverage) chosen.push(z);
    }
    const findings = [];
    let alertFound = false;
    for (const z of chosen) {
      recalcTerritory(z);
      syncZoneObservation(z, s.week);
      const def = territoryDefs[z.id], dom = monsterFactions[z.dominant], st = territoryStatuses[z.status];
      findings.push(def.name + "（" + st.short + "・" + dom.name + "／緊張" + z.tension + "）");
      if (z.status === "danger" || z.status === "tense") alertFound = true;
      if (scoutInspectMonsterEvents(s, z.id, actorLabel)) alertFound = true;
    }
    if (team) team.decisionWeek = s.week;
    for (const p of actors) {
      p.scoutWeek = s.week;
      const gain = specialist ? 5 : 3;
      const hundredths = Math.round(gain * growthRate(p) * 100) + (p.xpRemainder || 0);
      p.xp += Math.floor(hundredths / 100);
      p.xpRemainder = hundredths % 100;
      while (p.xp >= 20 * p.level ** 2) {
        p.xp -= 20 * p.level ** 2; p.level++;
        record(p, s.week, "偵察の経験からLv." + p.level + "に成長。能力ポイント＋2。");
      }
      record(p, s.week, "生息域を偵察し、" + findings.join("・") + "を報告。", { scout:true });
    }
    const urgentZone = chosen.find(z => z.status === "danger") || chosen.find(z => z.status === "tense") || chosen[0];
    const headline = urgentZone.status === "danger"
      ? "危険な生息域を発見（" + territoryDefs[urgentZone.id].name + "）"
      : urgentZone.status === "tense"
        ? "緊張の高まりを確認（" + territoryDefs[urgentZone.id].name + "）"
        : "生息域の偵察報告";
    const summary = actorLabel + "が周辺を偵察しました。" + findings.join(" ／ ") + "。" +
      (urgentZone.status === "danger"
        ? " " + territoryDefs[urgentZone.id].name + "では共存が崩れており、早期討伐依頼の発令を推奨します。"
        : urgentZone.status === "tense"
          ? " " + territoryDefs[urgentZone.id].name + "は勢力争いが激化しています。大事になる前の討伐をご検討ください。"
          : " いずれも落ち着いています。");
    const report = addTerritoryReport(s, urgentZone.status === "danger" ? "danger" : "scout", urgentZone.id, headline, summary);
    return { report, zones: chosen.map(z => z.id), alertFound };
  }
  function observeTerritoryFromExpedition(s, t) {
    if (!s.territories) return;
    const scout = t.unit.filter(u => u.state === "ok").map(u => person(s,u.id))
      .find(p => p && scoutAptitude(s,p).specialist);
    if (!scout) return;
    const entry = Object.values(territoryDefs).find(d => d.dungeon === t.dungeon);
    if (!entry) return;
    const zone = s.territories.zones[entry.id];
    const wasUnknownOrCalm = zone.observedStatus !== zone.status || zone.observedWeek < s.week;
    syncZoneObservation(zone, s.week);
    if (wasUnknownOrCalm && (zone.status === "danger" || zone.status === "tense")) {
      const dom = monsterFactions[zone.dominant];
      addTerritoryReport(s, zone.status === "danger" ? "danger" : "scout", zone.id,
        "遠征帰りの偵察報告（" + entry.name + "）",
        scout.name + "が遠征の道中で" + entry.name + "の異変を確認。現在「" + territoryStatuses[zone.status].short + "」（" + dom.name + "・緊張" + zone.tension + "）。");
    }
  }
  function activeSubjugationFor(s, territoryId) {
    return s.territories.subjugations.find(q => q.territoryId === territoryId && (q.status === "open" || q.status === "assigned")) || null;
  }
  function subjugationQuote(s, territoryId, tier = "standard") {
    const def = territoryDefs[territoryId], zone = s.territories.zones[territoryId];
    const spec = subjugationTiers[tier] || subjugationTiers.standard;
    const faction = monsterFactions[zone.dominant];
    const base = 90 + def.baseThreat * 45 + (zone.status === "danger" ? 40 : 0);
    const reward = Math.round(base * spec.multiplier / 10) * 10;
    const rank = def.rank;
    const risk = zone.status === "danger" || def.baseThreat >= 3 ? "高" : def.baseThreat >= 2 ? "中" : "低";
    const existing = activeSubjugationFor(s, territoryId);
    const approaching = activeApproachFor(s, territoryId, true);
    const knownThreat = zone.observedStatus === "tense" || zone.observedStatus === "danger" || !!approaching;
    let reason = "";
    if (existing) reason = "この生息域にはすでに早期討伐依頼が出ています。";
    else if (!knownThreat) reason = zone.observedWeek === 0 ? "先に偵察で状況を確認してください。" : "現在は安定して共存しており、討伐依頼は不要です。";
    else if (s.town.repairs?.hall) reason = "ギルドホールの修理が終わるまで依頼を発令できません。";
    else if (guildGold(s) < reward) reason = "報奨金（" + reward + "G）がギルド金庫に足りません。";
    return { reward, rank, risk, faction, tier, reason, approaching };
  }
  function issueSubjugationQuest(s, territoryId, tier = "standard") {
    check(Object.hasOwn(territoryDefs, territoryId), "対象の生息域を選んでください。");
    check(Object.hasOwn(subjugationTiers, tier), "報奨の区分を選んでください。");
    const quote = subjugationQuote(s, territoryId, tier);
    check(!quote.reason, quote.reason);
    const def = territoryDefs[territoryId], zone = s.territories.zones[territoryId];
    const approaching = quote.approaching;
    s.gold -= quote.reward;
    const sub = {
      id: "sub-" + (s.territories.nextId++),
      territoryId,
      factionId: approaching?.factionId || zone.dominant,
      ...(approaching ? { approachId: approaching.id } : {}),
      title: approaching
        ? def.name + "・" + (monsterFactions[approaching.factionId]?.name || quote.faction.name) + "の接近迎撃"
        : def.name + "・" + quote.faction.name + "の早期討伐",
      issuedWeek: s.week,
      expiresWeek: s.week + 2,
      reward: quote.reward,
      tier,
      rank: quote.rank,
      risk: quote.risk,
      assignee: null,
      status: "open",
      result: null
    };
    s.territories.subjugations.unshift(sub);
    addTerritoryReport(s, "subjugation", territoryId, "早期討伐依頼を発令",
      "「" + sub.title + "」（報奨" + sub.reward + "G・必要階級" + rankLabel(s,sub.rank) + "以上）を掲示しました。所属パーティーの派遣、または一般冒険者の受注を待ちます。");
    return sub;
  }
  function cancelSubjugationQuest(s, questId) {
    const sub = s.territories.subjugations.find(q => q.id === questId);
    check(sub && sub.status === "open", "未受注の早期討伐依頼だけ取り下げられます。");
    sub.status = "cancelled";
    s.gold += sub.reward;
    addTerritoryReport(s, "subjugation", sub.territoryId, "早期討伐依頼を取り下げ",
      "「" + sub.title + "」を取り下げ、報奨金" + sub.reward + "Gを金庫に戻しました。");
    return sub;
  }
  function applySubjugationOutcome(s, sub, won, actorLabel, byKind) {
    const zone = s.territories.zones[sub.territoryId];
    const def = territoryDefs[sub.territoryId];
    const faction = monsterFactions[sub.factionId] || monsterFactions[zone.dominant];
    const beforeStatus = zone.status;
    const powerDrop = won ? Math.min(zone.factions[faction.id] || 0, 26 + (byKind === "party" ? 8 : 0)) : 8;
    const tensionDrop = won ? (byKind === "party" ? 42 : 34) : 8;
    if (zone.factions[faction.id] != null) zone.factions[faction.id] = Math.max(12, zone.factions[faction.id] - powerDrop);
    zone.tension = Math.max(10, zone.tension - tensionDrop);
    if (won) zone.dangerWeeks = 0;
    recalcTerritory(zone);
    syncZoneObservation(zone, s.week);
    sub.status = won ? "completed" : "failed";
    const lootItem = faction.loot || "ore";
    const lootCount = won ? (byKind === "party" ? 2 : 1) : 0;
    const preventedDanger = won && beforeStatus === "danger";
    const approachNote = won ? onSubjugationSuccessForEvents(s, sub, actorLabel) : "";
    const summary = won
      ? actorLabel + "が" + def.name + "で" + faction.name + "を早期討伐！ 緊張が" + zone.tension + "（" + territoryStatuses[zone.status].short + "）まで沈静化しました。" + (approachNote ? " " + approachNote : (preventedDanger ? " 大事になる前に脅威を抑えました。" : ""))
      : actorLabel + "が" + def.name + "で" + faction.name + "に挑みましたが撤退しました。勢力はわずかに弱まったものの、再度の討伐が必要です。";
    sub.result = { week:s.week, success:won, by:actorLabel, byKind, summary, tensionAfter:zone.tension, statusAfter:zone.status, lootItem, lootCount, interceptedApproach:!!approachNote };
    addTerritoryReport(s, "subjugation", sub.territoryId,
      won ? "早期討伐に成功（" + def.name + "）" : "早期討伐は撤退（" + def.name + "）", summary);
    if (won) {
      s.metrics[1] = boundedScore(s.metrics[1] + (preventedDanger || approachNote ? 4 : 2));
      if (preventedDanger || approachNote) {
        recordFeat(s, "subjugation", def.name + "の" + faction.name + "を早期討伐し脅威を未然に防止");
        checkGuildPromotion(s);
      }
    }
    return { lootItem, lootCount, preventedDanger };
  }
  function subjugationPartyStatus(s, questId, number) {
    const sub = s.territories.subjugations.find(q => q.id === questId);
    const team = parties(s)[number - 1];
    if (!sub || sub.status !== "open") return "受注できる早期討伐依頼ではありません。";
    if (!team || !team.party.length) return "編成済みの隊を選んでください。";
    if (team.phase !== "prep" || team.pendingFormation) return "帰還・編成の完了待ちです。";
    if (team.decisionWeek === s.week || team.leaveWeek === s.week) return "今週はすでに予定が入っています。";
    if (s.endgame.hunt?.teams.includes(number)) return "合同討伐に参加予定です。";
    if (s.raids.active || team.party.some(id => s.raids.warning?.assignments?.[id])) return "町の防衛中です。";
    if (!partyQualifies(s, team.party, sub.rank)) return "隊員全員に" + rankLabel(s,sub.rank) + "以上が必要です。";
    if (team.party.some(id => !available(s,person(s,id)) || awayMember(s,id) || currentHP(s,person(s,id)) <= 0))
      return "療養・偵察・遠征中の隊員がいます。";
    return "";
  }
  function dispatchSubjugationParty(s, questId, number) {
    const issue = subjugationPartyStatus(s, questId, number);
    check(!issue, issue);
    const sub = s.territories.subjugations.find(q => q.id === questId);
    const team = parties(s)[number - 1];
    const def = territoryDefs[sub.territoryId];
    const zone = s.territories.zones[sub.territoryId];
    const faction = monsterFactions[sub.factionId] || monsterFactions[zone.dominant];
    const foeSpec = foes[faction.foe] || foes.boar;
    sub.assignee = { kind:"party", partyNumber:number, name:team.partyProfile.name, week:s.week };
    const members = team.party.map(id => person(s,id));
    const partyPower = members.reduce((sum,p) => {
      const offense = Math.max(outfittedStat(s,p,"atk"), outfittedStat(s,p,"magic"), outfittedStat(s,p,"dex"));
      const blade = s.wielder === p.id ? bladeMultiplier(s.weaponQuality) : 1;
      return sum + Math.round((offense * blade + outfittedStat(s,p,"def") + p.skills.length * 3) * moraleMultiplier(p));
    }, 0);
    const threatPower = Math.round((foeSpec.hp + foeSpec.atk + foeSpec.def) * (0.55 + def.baseThreat * 0.22 + (zone.tension >= 70 ? 0.18 : 0)));
    const won = partyPower >= threatPower * 0.72;
    team.decisionWeek = s.week;
    delete team.questOffer;
    const { lootItem, lootCount } = applySubjugationOutcome(s, sub, won, team.partyProfile.name, "party");
    if (won) {
      s.stock[lootItem] += lootCount;
      const tribute = Math.floor(sub.reward * s.tributeRate / 100);
      team.wallet = Math.min(partyWalletCap, team.wallet + sub.reward - tribute);
      s.gold += tribute;
    }
    const xpGain = won ? 5 + def.baseThreat * 2 : 3;
    for (const p of members) {
      const maxHp = outfittedStat(s,p,"hp");
      const lossRatio = won ? Math.max(0.08, Math.min(0.35, threatPower / Math.max(1, partyPower * 3.2))) : 0.65;
      p.missingHP = Math.min(maxHp - 1, p.missingHP + Math.max(1, Math.round(maxHp * lossRatio)));
      p.spentMP = Math.min(maxMP(p), p.spentMP + Math.min(maxMP(p), won ? 4 : 6));
      p.morale = boundedScore(p.morale + (won ? 5 : -4));
      const hundredths = Math.round(xpGain * growthRate(p) * 100) + (p.xpRemainder || 0);
      p.xp += Math.floor(hundredths / 100);
      p.xpRemainder = hundredths % 100;
      while (p.xp >= 20 * p.level ** 2) {
        p.xp -= 20 * p.level ** 2; p.level++;
        record(p, s.week, "Lv." + p.level + "に成長。能力ポイント＋2。");
      }
      record(p, s.week, "早期討伐依頼「" + sub.title + "」に" + (won ? "成功。" : "挑み撤退。"), { subjugation:true, questSuccess:won });
    }
    return sub;
  }
  function assignGuestSubjugation(s, p) {
    if (!s.territories?.subjugations?.length) return false;
    const open = s.territories.subjugations
      .filter(q => q.status === "open" && qualifies(s, p, q.rank))
      .sort((a,b) => {
        const za = s.territories.zones[a.territoryId], zb = s.territories.zones[b.territoryId];
        return Number(zb.status === "danger") - Number(za.status === "danger") || b.reward - a.reward;
      });
    const sub = open[0];
    if (!sub) return false;
    sub.status = "assigned";
    sub.assignee = { kind:"guest", personId:p.id, name:p.name, week:s.week };
    p.mission = { week:s.week, subjugationId:sub.id, territoryId:sub.territoryId };
    addTerritoryReport(s, "subjugation", sub.territoryId, "一般冒険者が早期討伐を受注",
      "一般冒険者の" + p.name + "（" + rankName(s,p) + "）が「" + sub.title + "」を引き受け、" + territoryDefs[sub.territoryId].name + "へ向かいました。");
    return true;
  }
  function resolveGuestSubjugation(s, p) {
    const sub = s.territories.subjugations.find(q => q.id === p.mission.subjugationId);
    if (!sub) return;
    const def = territoryDefs[sub.territoryId];
    const zone = s.territories.zones[sub.territoryId];
    const faction = monsterFactions[sub.factionId] || monsterFactions[zone.dominant];
    const spec = subjugationTiers[sub.tier] || subjugationTiers.standard;
    const guestScore = 52 + (p.rank - sub.rank) * 16 + p.level * 5 + spec.bonus + (uniqueGuests[p.id] ? 18 : 0) - def.baseThreat * 6 - (zone.status === "danger" ? 6 : 0);
    const chance = Math.max(30, Math.min(95, guestScore));
    const won = Math.random() * 100 < chance;
    const { lootItem, lootCount } = applySubjugationOutcome(s, sub, won, "一般冒険者・" + p.name, "guest");
    const lootGold = won ? Math.floor(sub.reward / 10) : 0;
    if (won) {
      s.market.gold += lootGold;
      s.market[lootItem] += lootCount;
    } else {
      p.missingHP = Math.min(outfittedStat(s,p,"hp") - 1, p.missingHP + Math.max(4, Math.round(outfittedStat(s,p,"hp") * 0.4)));
    }
    s.market.returns.push({ name:p.name, subjugation:sub.id, territoryId:sub.territoryId, title:sub.title, success:won, lootItem, gold:lootGold });
    record(p, s.week, "早期討伐依頼「" + sub.title + "」に" + (won ? "成功し、" + def.name + "から帰還。" : "挑んだが撤退して帰還。"), { subjugation:true, questSuccess:won });
    p.contacts = (p.contacts || 0) + 1;
  }
  function advanceTerritories(s) {
    restoreTerritories(s);
    const t = s.territories;
    // Expire overdue open subjugation quests and refund escrowed guild gold.
    for (const sub of t.subjugations) {
      if (sub.status === "open" && s.week > sub.expiresWeek) {
        sub.status = "expired";
        s.gold += sub.reward;
        addTerritoryReport(s, "subjugation", sub.territoryId, "早期討伐依頼が期限切れ",
          "「" + sub.title + "」は受注がないまま期限を迎え、報奨金" + sub.reward + "Gを金庫に戻しました。");
      }
    }
    const zones = Object.values(t.zones);
    const expansions = [];
    for (const zone of zones) {
      const def = territoryDefs[zone.id];
      const prevStatus = zone.status;
      const entries = Object.entries(zone.factions).sort((a,b) => b[1] - a[1]);
      // 1. Natural growth by faction temperament.
      for (const [fid, power] of entries) {
        const f = monsterFactions[fid];
        const homeBonus = f.preferred.includes(zone.id) ? 1 : 0;
        let delta = 1 + homeBonus;
        if (f.temperament === "aggressive") delta += 2 + Math.floor(Math.random() * 4);
        else if (f.temperament === "expansionist") delta += 2 + Math.floor(Math.random() * 3);
        else if (f.temperament === "swarming") delta += Math.random() < 0.35 ? 6 : 1;
        else if (f.temperament === "opportunist") delta += entries.length >= 2 ? 3 : 1;
        else if (f.temperament === "defensive") delta += 1;
        else delta += Math.floor(Math.random() * 3);
        zone.factions[fid] = Math.min(100, power + delta);
      }
      // 2. Inter-faction rivalry, coexistence, or collapse.
      const updated = Object.entries(zone.factions).sort((a,b) => b[1] - a[1]);
      const [domId, domPower] = updated[0];
      const dom = monsterFactions[domId];
      const second = updated[1];
      let tensionDelta = 0;
      if (second) {
        const [rivId, rivPower] = second;
        const rivals = dom.rivals.includes(rivId) || monsterFactions[rivId].rivals.includes(domId);
        if (rivals) {
          // Clashing rivals raise tension and the stronger pushes down the weaker.
          const clash = 3 + Math.floor(Math.random() * 5);
          tensionDelta += clash;
          const push = 2 + Math.floor(Math.random() * 4);
          zone.factions[rivId] = Math.max(0, rivPower - push);
          if (zone.factions[rivId] < 10) {
            delete zone.factions[rivId];
            tensionDelta += 6;
            zone.lastEvent = dom.name + "が" + monsterFactions[rivId].name + "を追い出し、均衡が崩れました。";
            if (zone.observedWeek) {
              addTerritoryReport(s, "conflict", zone.id, "勢力争いで共存が崩壊（" + def.name + "）",
                def.name + "で" + zone.lastEvent);
            }
          }
        } else if (domPower < 68) {
          // Compatible factions coexist relatively peacefully.
          tensionDelta += Math.random() < 0.65 ? -2 : 2;
        } else {
          // Even compatible coexistence strains if one group grows too large.
          tensionDelta += 4;
        }
      } else {
        tensionDelta += domPower >= 68 ? 5 : -2;
      }
      // 3. Strong faction expansion into a neighboring territory.
      if (domPower >= 70 && Math.random() < 0.45) {
        const targetId = def.neighbors[Math.floor(Math.random() * def.neighbors.length)];
        expansions.push({ from:zone.id, to:targetId, factionId:domId, amount:14 + Math.floor(Math.random() * 8) });
        tensionDelta += 5;
      }
      zone.tension = Math.max(0, Math.min(100, zone.tension + tensionDelta));
      recalcTerritory(zone);
      // Observatory keeps watch on rising threats; severe danger (>=85) leaks as traveler rumor.
      if (s.town.landmark === "observatory" && zone.status !== "coexist") syncZoneObservation(zone, s.week);
      else if (zone.tension >= 85 && zone.observedStatus !== "danger") {
        zone.observedStatus = "danger";
        zone.observedDominant = zone.dominant;
        zone.observedTension = zone.tension;
        zone.observedWeek = s.week;
        addTerritoryReport(s, "danger", zone.id, "旅人からの急報（" + def.name + "）",
          def.name + "で" + monsterFactions[zone.dominant].name + "の勢力が手に負えないほど膨れ上がっていると旅人が伝えてきました。");
      }
      if (prevStatus !== "danger" && zone.status === "danger" && zone.observedWeek >= s.week - 3) {
        addTerritoryReport(s, "danger", zone.id, "生息域が危険状態へ（" + def.name + "）",
          def.name + "の緊張が臨界に達し、危険状態に入りました。早期討伐依頼の発令を検討してください。");
      }
    }
    // Apply cross-border faction expansions (blunted if target territory is guarded by an operational fort).
    for (const exp of expansions) {
      const target = t.zones[exp.to], fromDef = territoryDefs[exp.from], toDef = territoryDefs[exp.to];
      const guardFort = s.forts?.sites?.[exp.to];
      const guarded = !!guardFort && guardFort.garrison.length > 0 && !guardFort.damaged;
      const effAmount = guarded ? Math.max(3, Math.round(exp.amount * 0.35)) : exp.amount;
      const effTension = guarded ? 2 : 7;
      target.factions[exp.factionId] = Math.min(100, (target.factions[exp.factionId] || 0) + effAmount);
      target.tension = Math.min(100, target.tension + effTension);
      target.lastEvent = guarded
        ? fromDef.name + "からの" + monsterFactions[exp.factionId].name + "の進出を砦が食い止めました。"
        : fromDef.name + "から" + monsterFactions[exp.factionId].name + "が勢力を拡大して進出。";
      recalcTerritory(target);
      if (!guarded && target.observedWeek) {
        addTerritoryReport(s, "conflict", target.id, "勢力拡大の兆し（" + toDef.name + "）",
          fromDef.name + "の" + monsterFactions[exp.factionId].name + "が" + toDef.name + "へ勢力を広げています。");
      }
    }
    // 4. Neglected dangerous territories escalate into raids or peripheral harm.
    const raidsAllowed = s.raids.nextWeek <= s.week + 20 && s.week >= 4;
    const hyakkiImminent = s.monsterEvents?.approaches?.some(a => a.status === "approaching" && a.kind === "hyakki" && a.step >= a.totalSteps - 1);
    for (const zone of zones) {
      const handled = !!activeSubjugationFor(s, zone.id) || !!activeApproachFor(s, zone.id);
      if (zone.status === "danger" && !handled) zone.dangerWeeks = (zone.dangerWeeks || 0) + 1;
      else if (zone.status !== "danger") zone.dangerWeeks = 0;
      if (zone.status === "danger" && !handled && zone.dangerWeeks >= 3 && raidsAllowed) {
        const def = territoryDefs[zone.id], dom = monsterFactions[zone.dominant];
        const fort = s.forts?.sites?.[zone.id];
        if (fort && fort.garrison.length > 0 && !fort.damaged) {
          const fp = fortPower(s, zone.id);
          const threshold = 45 + def.baseThreat * 15;
          if (fp.power >= threshold) {
            fort.hp = Math.max(10, fort.hp - (8 + def.baseThreat * 3));
            fort.repelledCount = (fort.repelledCount || 0) + 1;
            fort.lastEvent = dom.name + "の溢れ出しを砦で自動撃退しました。";
            zone.tension = Math.max(35, zone.tension - 24);
            zone.dangerWeeks = 0;
            recalcTerritory(zone);
            syncZoneObservation(zone, s.week);
            const names = fort.garrison.map(id => person(s, id)?.name).filter(Boolean).join("・");
            s.stock[dom.loot || "ore"] += 1;
            s.metrics[1] = boundedScore(s.metrics[1] + 2);
            const msg = def.name + "の砦（" + names + "）が、溢れ出した" + dom.name + "を街に近づく前に自動撃退しました！（砦耐久 " + fort.hp + "/" + fort.maxHP + "）";
            addFortReport(s, "fort-repel", zone.id, "砦が魔物の溢れ出しを自動撃退（" + def.name + "）", msg);
            continue;
          } else {
            const dmg = 26 + def.baseThreat * 6;
            fort.hp = Math.max(0, fort.hp - dmg);
            if (fort.hp === 0) fort.damaged = true;
            fort.lastEvent = dom.name + "の溢れ出しを止めきれず、砦が被害を受けました。";
            const names = fort.garrison.map(id => person(s, id)?.name).filter(Boolean).join("・");
            const msg = def.name + "の砦（" + names + "）より急報：" + dom.name + "の勢いが手に余り、自動では止めきれませんでした！" +
              (fort.damaged ? "砦が損壊し修理が必要です。" : "砦耐久は残り" + fort.hp + "/" + fort.maxHP + "。") + " 本隊での迎撃・街の防衛をお願いします！";
            addFortReport(s, "fort-sos", zone.id, "砦から急報：敵が手に余る（" + def.name + "）", msg, true);
          }
        }
        if (!s.raids.active && !s.raids.warning && !hyakkiImminent) {
          raidForecast(s, s.town.landmark === "observatory", { territoryId:zone.id, road:def.road, factionId:zone.dominant });
          zone.tension = Math.max(45, zone.tension - 24);
          zone.dangerWeeks = 0;
          zone.spilloverWeek = s.week;
          recalcTerritory(zone);
          syncZoneObservation(zone, s.week);
          addTerritoryReport(s, "spillover", zone.id, "危険生息域から襲撃が発生（" + def.name + "）",
            "放置された" + def.name + "の" + dom.name + "が" + roadNames[def.road] + "へ溢れ出しました！ 町への襲撃に備えてください。");
        } else {
          // Peripheral damage along outer roads when a raid is already underway.
          const foodLoss = Math.min(s.town.food, 2);
          s.town.food -= foodLoss;
          s.metrics[3] = boundedScore(s.metrics[3] - 2);
          zone.dangerWeeks = 1;
          zone.spilloverWeek = s.week;
          syncZoneObservation(zone, s.week);
          addTerritoryReport(s, "spillover", zone.id, "周辺街道に被害（" + def.name + "）",
            def.name + "から溢れた" + dom.name + "が周辺街道を荒らし、" + (foodLoss ? "食料備蓄" + foodLoss + "と" : "") + "町の安心感が損なわれました（満足度−2）。");
        }
      }
    }
  }
  function territorySnapshot(s, id) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    restoreForts(s);
    const def = territoryDefs[id], zone = s.territories.zones[id];
    const fresh = zone.observedWeek > 0 && (s.week - zone.observedWeek) <= 4;
    const displayStatus = zone.observedStatus;
    const displayDominant = zone.observedDominant;
    const displayTension = zone.observedTension;
    const activeSub = activeSubjugationFor(s, id);
    const quote = subjugationQuote(s, id, "standard");
    const approaches = s.monsterEvents.approaches.filter(a => a.territoryId === id && a.status === "approaching" && a.detected);
    const emergentDungeons = Object.values(s.monsterEvents.dungeons).filter(d => d.territoryId === id && !d.collapsed && dungeonOpen(s, d.id));
    const staticGrowth = s.monsterEvents.growth[def.dungeon]?.stage > 0 && dungeonOpen(s, def.dungeon)
      ? { id: def.dungeon, name: dungeons[def.dungeon].name, ...s.monsterEvents.growth[def.dungeon] } : null;
    const fort = fortSnapshot(s, id);
    return {
      id, def, zone, fresh,
      displayStatus,
      displayDominant,
      displayTension,
      activeSub,
      quote,
      approaches,
      emergentDungeons,
      staticGrowth,
      fort
    };
  }
  // === Approaching Threats, Emergent Dungeons, Dungeon Growth & Hyakki Yagyo ===
  const dungeonGrowthStages = [
    { stage:0, name:"静穏", short:"静穏", color:"#4d8a5b", note:"ダンジョンは落ち着いており、大きな異変はありません。" },
    { stage:1, name:"拡張の兆し", short:"成長Ⅰ", color:"#c98b2e", note:"地下の脈動が強まり、奥に新たな層が広がり始めています（深さ＋1・魔物強化）。" },
    { stage:2, name:"魔物増殖", short:"成長Ⅱ", color:"#d2692e", note:"魔物の数と強さが明らかに増し、入口付近まで気配が濃くなっています（深さ＋2・魔物増員）。" },
    { stage:3, name:"臨界（溢れ寸前）", short:"臨界", color:"#a8283e", note:"ダンジョンが魔物で満ちあふれています！ 早期に踏破しないと百鬼夜行となって街へ溢れ出します。" }
  ];
  const emergentDungeonTemplates = {
    rootCrypt: {
      id:"rootCrypt", territoryId:"mossWoods", name:"根絡みの古穴", baseFloors:3, lanes:3, distance:2, level:2, rank:1,
      factionId:"boar", reinforce:"goblin",
      pattern:"古樹の根が絡み合う新出の地下穴。成長すると奥の層が広がり、森の魔物が集まりやすくなる。",
      landmarks:["根の降り口","湿った苔棚","牙獣の寝床","樹液の回廊","埋もれた荷箱"],
      packs:[["boar","goblin"],["goblin","goblin"],["orc","boar"]]
    },
    mistSinkhole: {
      id:"mistSinkhole", territoryId:"lilyHollow", name:"霧湧きの陥没窟", baseFloors:3, lanes:3, distance:2, level:2, rank:1,
      factionId:"shell", reinforce:"moth",
      pattern:"沢のほとりに突如口を開けた陥没窟。濃い霧の中に水辺と夜の魔物が棲みつく。",
      landmarks:["霧の竪穴","水滴の岸","濁り溜まり","鍾乳の抜け道","沈みかけた箱"],
      packs:[["shell","goblin"],["moth","shell"],["orc","shell"]]
    },
    ironFissure: {
      id:"ironFissure", territoryId:"amberMines", name:"赤鉄の裂け目", baseFloors:4, lanes:3, distance:3, level:2, rank:1,
      factionId:"orc", reinforce:"crystal",
      pattern:"東岩山の地割れから湧いた赤鉄の迷宮。好戦的な魔物が集まりやすく、放置すると急速に深まる。",
      landmarks:["赤い地割れ","鉱脈の棚","戦団のたまり場","崩落坑道","古鉄の資材箱"],
      packs:[["orc","bandit"],["crystal","bandit"],["orc","crystal"],["orc","orc"]]
    },
    emberVent: {
      id:"emberVent", territoryId:"calderaCrags", name:"地熱の噴気洞", baseFloors:4, lanes:3, distance:4, level:3, rank:2,
      factionId:"crystal", reinforce:"orc",
      pattern:"峻嶺の岩肌から熱気とともに開いた洞穴。魔力を帯びた魔獣が熱源を求めて増殖する。",
      landmarks:["熱気の階段","灰苔の淵","溶岩溜まりの脇","灼熱回廊","耐熱の保管箱"],
      packs:[["crystal","orc"],["shell","crystal"],["orc","crystal"],["crystal","crystal"]]
    },
    sunkenWeir: {
      id:"sunkenWeir", territoryId:"silverCanal", name:"沈み水門の深穴", baseFloors:4, lanes:3, distance:3, level:2, rank:1,
      factionId:"shell", reinforce:"goblin",
      pattern:"下流谷の水位変化で現れた古水門の奥。小鬼と水辺の魔物が群れを成して広がっている。",
      landmarks:["水門の縦坑","苔むす水路","小鬼の見張り場","水没回廊","漂着した木箱"],
      packs:[["goblin","shell"],["goblin","goblin"],["orc","shell"],["shell","crystal"]]
    },
    starVault: {
      id:"starVault", territoryId:"starRuins", name:"星落ちの地下堂", baseFloors:4, lanes:4, distance:3, level:3, rank:2,
      factionId:"moth", reinforce:"bandit",
      pattern:"南丘陵の地下に突如開いた古祭殿。星粉を纏う魔物が集い、成長すると不気味な光が漏れる。",
      landmarks:["星紋の階段","夜露の庭","鱗粉の回廊","封印の間","星銀の小箱","月光の渡り廊下","古碑の間","奥の宝庫"],
      packs:[["moth","bandit"],["moth","moth"],["crystal","moth"],["orc","moth"]]
    },
    frostCavern: {
      id:"frostCavern", territoryId:"frostPeaks", name:"氷柱の深淵洞", baseFloors:5, lanes:4, distance:4, level:4, rank:2,
      factionId:"crystal", reinforce:"moth",
      pattern:"北連峰の氷河が裂けて現れた氷洞。強靭な魔獣が巣食い、溢れれば大きな災厄となる。",
      landmarks:["氷の階段","霜花の棚","凍てつく巣穴","氷柱回廊","凍土の荷箱","氷橋","静寂の間","結晶庫"],
      packs:[["crystal","moth"],["shell","crystal"],["orc","crystal"],["crystal","crystal"],["orc","moth"]]
    },
    voidChasm: {
      id:"voidChasm", territoryId:"eclipseRidge", name:"無明の裂谷", baseFloors:5, lanes:4, distance:5, level:4, rank:3,
      factionId:"moth", reinforce:"crystal",
      pattern:"北西奥地に口を開けた底知れぬ裂谷。闇の魔物が絶えず湧き、成長の兆しが極めて危険。",
      landmarks:["闇の降り口","月影の苔地","魔獣の巣窟","黒曜回廊","古の遺物箱","深淵の橋","星影の間","暗黒宝庫"],
      packs:[["moth","crystal"],["orc","moth"],["crystal","crystal"],["orc","crystal"],["moth","crystal"]]
    }
  };
  function restoreMonsterEvents(s) {
    s.monsterEvents ??= {
      approaches: [],
      dungeons: {},
      growth: {},
      nextApproachWeek: 0,
      nextSpawnWeek: 0,
      nextHyakkiWeek: 0,
      nextId: 1,
      history: []
    };
    const me = s.monsterEvents;
    me.approaches ??= [];
    me.dungeons ??= {};
    me.growth ??= {};
    me.nextApproachWeek ??= 0;
    me.nextSpawnWeek ??= 0;
    me.nextHyakkiWeek ??= 0;
    me.nextId ??= 1;
    me.history ??= [];
    for (const d of Object.values(me.dungeons)) {
      d.stage ??= 0;
      d.growthPoints ??= 0;
      d.baseFloors ??= d.floors;
      d.floors = d.baseFloors + d.stage;
      d.clearedCount ??= 0;
    }
  }
  function worldThreatStage(s) {
    const grade = s.guildProgress?.grade || 0;
    const renown = fame(s);
    const clears = s.history.filter(r => r.cleared).length;
    if (s.week < 8) return 0;
    if (grade === 0 && (clears < 3 || renown < 12)) return 0;
    if (s.week >= 16 && (grade >= 2 || (grade >= 1 && renown >= 34 && clears >= 6))) return 3;
    if (s.week >= 12 && grade >= 1 && (grade >= 2 || clears >= 4 || renown >= 22)) return 2;
    return 1;
  }
  function dungeonGrowthStage(s, id) {
    if (!s?.monsterEvents) return 0;
    const em = s.monsterEvents.dungeons[id];
    if (em) return em.stage || 0;
    return s.monsterEvents.growth[id]?.stage || 0;
  }
  function activeApproachFor(s, territoryId, detectedOnly = false) {
    restoreMonsterEvents(s);
    return s.monsterEvents.approaches.find(a =>
      a.territoryId === territoryId && a.status === "approaching" && (!detectedOnly || a.detected)) || null;
  }
  function recordMonsterEvent(s, kind, title, message, extra = {}) {
    restoreMonsterEvents(s);
    const entry = { id:"mev-"+(s.monsterEvents.nextId++), week:s.week, kind, title, message, ...extra };
    s.monsterEvents.history.unshift(entry);
    if (s.monsterEvents.history.length > 30) s.monsterEvents.history.length = 30;
    return entry;
  }
  function startMonsterApproach(s, territoryId, opts = {}) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    const def = territoryDefs[territoryId];
    check(def, "対象の生息域を確認してください。");
    const zone = s.territories.zones[territoryId];
    const kind = opts.kind === "hyakki" ? "hyakki" : "horde";
    const factionId = opts.factionId || zone.dominant;
    const faction = monsterFactions[factionId] || monsterFactions.orc;
    const totalSteps = opts.totalSteps || 3;
    const baseCount = kind === "hyakki"
      ? (opts.count || Math.max(7, 6 + (s.raids?.peak || 0) + def.baseThreat))
      : (opts.count || Math.max(3, 3 + Math.floor(def.baseThreat / 2) + Math.floor((s.raids?.peak || 0) / 2)));
    const fortLookout = s.forts?.sites?.[territoryId];
    const fortWatching = !!fortLookout && fortLookout.garrison.length > 0 && !fortLookout.damaged;
    const detected = kind === "hyakki" || opts.detected === true || fortWatching ||
      s.town.landmark === "observatory" || (zone.observedWeek > 0 && s.week - zone.observedWeek <= 4);
    const approach = {
      id: "app-" + (s.monsterEvents.nextId++),
      kind,
      territoryId,
      road: def.road,
      factionId,
      dungeonId: opts.dungeonId || null,
      dungeonName: opts.dungeonName || null,
      title: kind === "hyakki"
        ? (opts.dungeonName ? opts.dungeonName + "から溢れた百鬼夜行" : def.name + "方面の百鬼夜行")
        : def.name + "の" + faction.name + "が街へ接近",
      startedWeek: s.week,
      totalSteps,
      step: 1,
      detected,
      detectedWeek: detected ? s.week : 0,
      strength: kind === "hyakki" ? def.baseThreat + 3 : def.baseThreat + (zone.status === "danger" ? 1 : 0),
      count: baseCount,
      initialCount: baseCount,
      tierBonus: kind === "hyakki" ? 2 : 0,
      boss: kind === "hyakki" || def.baseThreat >= 3,
      intercepts: [],
      status: "approaching",
      resolvedWeek: null,
      resolvedBy: null
    };
    s.monsterEvents.approaches.unshift(approach);
    if (detected) {
      if (zone.observedStatus !== "danger") {
        zone.observedStatus = "danger";
        zone.observedDominant = factionId;
        zone.observedTension = Math.max(zone.tension, 72);
        zone.observedWeek = s.week;
      }
      if (kind === "hyakki") {
        const msg = (opts.dungeonName ? "成長しきった「" + opts.dungeonName + "」から魔物が溢れ出し、" : def.name + "方面で") +
          "**百鬼夜行**（推定" + approach.count + "体規模）が" + roadNames[def.road] + "へ向かって進行を始めました！" +
          " 到達まで約" + (totalSteps - 1) + "週。防衛施設の整備、討伐隊の迎撃派遣、または発生元ダンジョンの討伐で備えてください。";
        addTerritoryReport(s, "hyakki", territoryId, "緊急警報：百鬼夜行が発生！", msg);
        recordMonsterEvent(s, "hyakki", "百鬼夜行が発生", msg, { territoryId, approachId:approach.id, dungeonId:approach.dungeonId });
      } else {
        const msg = def.name + "から危険な" + faction.name + "が" + roadNames[def.road] + "方面へ移動を始めています（到達まで約" + (totalSteps - 1) + "週）。" +
          " 早めに早期討伐依頼や討伐隊の迎撃を出せば、街に届く前に食い止められます。";
        addTerritoryReport(s, "approach", territoryId, "接近する脅威の兆し（" + def.name + "）", msg);
        recordMonsterEvent(s, "approach", "モンスター群れが接近開始", msg, { territoryId, approachId:approach.id });
      }
    }
    return approach;
  }
  function spawnEmergentDungeon(s, territoryId = null, templateId = null, opts = {}) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    const activeDungeons = Object.values(s.monsterEvents.dungeons).filter(d => !d.collapsed);
    let template = templateId ? emergentDungeonTemplates[templateId] : null;
    if (!template && territoryId) {
      template = Object.values(emergentDungeonTemplates).find(t => t.territoryId === territoryId);
    }
    if (!template) {
      const usedTemplates = new Set(activeDungeons.map(d => d.templateId));
      const pool = Object.values(emergentDungeonTemplates).filter(t => !usedTemplates.has(t.id));
      const candidates = pool.length ? pool : Object.values(emergentDungeonTemplates);
      const maxRank = Math.max(1, ...s.roster.map(p => p.rank || 0)) + 1;
      const fitting = candidates.filter(t => t.rank <= maxRank);
      const pickList = fitting.length ? fitting : candidates;
      template = pickList[Math.floor(Math.random() * pickList.length)];
    }
    const targetTerritory = territoryId || template.territoryId;
    const def = territoryDefs[targetTerritory];
    const zone = s.territories.zones[targetTerritory];
    const id = "emergent-" + (s.monsterEvents.nextId++);
    const sameNameCount = Object.values(s.monsterEvents.dungeons).filter(d => d.templateId === template.id).length;
    const name = sameNameCount > 0 ? template.name + "・第" + (sameNameCount + 1) + "口" : template.name;
    const dungeon = {
      id,
      templateId: template.id,
      territoryId: targetTerritory,
      road: def.road,
      factionId: template.factionId,
      name,
      baseFloors: template.baseFloors,
      floors: template.baseFloors,
      lanes: template.lanes,
      distance: template.distance,
      level: template.level,
      rank: template.rank,
      pattern: template.pattern,
      landmarks: [...template.landmarks],
      spawnedWeek: s.week,
      stage: 0,
      growthPoints: 0,
      clearedCount: 0,
      collapsed: false,
      lastGrowthWeek: s.week
    };
    s.monsterEvents.dungeons[id] = dungeon;
    zone.tension = Math.min(100, zone.tension + 10);
    zone.lastEvent = "新たなダンジョン「" + name + "」が湧出しました。";
    recalcTerritory(zone);
    const immediateDiscover = opts.discovered === true ||
      s.town.landmark === "observatory" ||
      (zone.observedWeek > 0 && s.week - zone.observedWeek <= 4);
    if (immediateDiscover || opts.discovered !== false) {
      const reason = s.town.landmark === "observatory"
        ? "天文台が" + def.name + "の地脈の乱れを捉え、新たなダンジョンが湧出したことを確認しました。"
        : (zone.observedWeek > 0 && s.week - zone.observedWeek <= 4)
          ? def.name + "の偵察記録と旅人の報告から、新たなダンジョンが湧出したことが分かりました。"
          : def.name + "を通った旅人が、見慣れない洞穴が新たに口を開けていたと伝書で知らせてきました。";
      discover(s, id, reason, null, true, { emergent:true, territoryId:targetTerritory });
      addTerritoryReport(s, "spawn", targetTerritory, "新たなダンジョンが湧出（" + name + "）",
        def.name + "に新しいダンジョン「" + name + "」（" + dungeon.floors + "層）が湧出しました。放置すると成長し、魔物が溢れる恐れがあります。");
      recordMonsterEvent(s, "spawn", "ダンジョン湧出：" + name, reason, { territoryId:targetTerritory, dungeonId:id });
    }
    return dungeon;
  }
  function growDungeon(s, dungeonId, points = 1, forceStage = null) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    const em = s.monsterEvents.dungeons[dungeonId];
    const staticD = !em && Object.hasOwn(dungeons, dungeonId) ? dungeons[dungeonId] : null;
    check(em || staticD, "成長対象のダンジョンが見つかりません。");
    const target = em || (s.monsterEvents.growth[dungeonId] ??= { stage:0, growthPoints:0, lastGrowthWeek:s.week, overflowedWeek:0 });
    const prevStage = target.stage || 0;
    if (forceStage != null) {
      target.stage = Math.max(0, Math.min(3, forceStage));
      target.growthPoints = 0;
    } else {
      target.growthPoints = (target.growthPoints || 0) + points;
      const threshold = em ? 2 : 3;
      if (target.growthPoints >= threshold && target.stage < 3) {
        target.stage++;
        target.growthPoints = 0;
      }
    }
    if (em) em.floors = em.baseFloors + em.stage;
    const def = Object.values(territoryDefs).find(z => z.id === (em?.territoryId) || z.dungeon === dungeonId) || territoryDefs.mossWoods;
    const zone = s.territories.zones[def.id];
    const name = em ? em.name : staticD.name;
    const info = dungeonInfo(s, dungeonId);
    if (target.stage > prevStage) {
      target.lastGrowthWeek = s.week;
      if (em && !dungeonOpen(s, em.id)) {
        discover(s, em.id, def.name + "で魔力のうねりが強まり、湧出していた新ダンジョン「" + em.name + "」の存在が明らかになりました。", null, true, { emergent:true, territoryId:def.id });
      }
      zone.tension = Math.min(100, zone.tension + 8 + target.stage * 3);
      recalcTerritory(zone);
      const stInfo = dungeonGrowthStages[target.stage];
      const msg = "「" + name + "」が成長し【" + stInfo.name + "】（現在" + info.floors + "層）になりました。" + stInfo.note;
      addTerritoryReport(s, "growth", def.id, "ダンジョン成長の兆し（" + name + "）", msg);
      recordMonsterEvent(s, "growth", name + "が成長（" + stInfo.short + "）", msg, { territoryId:def.id, dungeonId, stage:target.stage });
    }
    return { id:dungeonId, stage:target.stage, growthPoints:target.growthPoints, floors:info.floors, grew:target.stage > prevStage };
  }
  function triggerHyakkiYagyo(s, dungeonId) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    const info = dungeonInfo(s, dungeonId);
    check(info, "発生元のダンジョンが見つかりません。");
    const em = s.monsterEvents.dungeons[dungeonId];
    const def = Object.values(territoryDefs).find(z => z.id === em?.territoryId || z.dungeon === dungeonId) || territoryDefs.amberMines;
    const zone = s.territories.zones[def.id];
    const factionId = em?.factionId || zone.dominant;
    const count = Math.max(7, 6 + Math.floor(info.floors / 2) + def.baseThreat);
    const approach = startMonsterApproach(s, def.id, {
      kind: "hyakki",
      factionId,
      dungeonId,
      dungeonName: info.name,
      totalSteps: 3,
      count,
      detected: true
    });
    // Overflow relieves peak dungeon pressure down to stage 1 so it does not loop immediately.
    if (em) {
      em.stage = 1;
      em.growthPoints = 0;
      em.floors = em.baseFloors + em.stage;
      em.overflowedWeek = s.week;
    } else {
      const g = s.monsterEvents.growth[dungeonId] ??= { stage:0, growthPoints:0 };
      g.stage = 1;
      g.growthPoints = 0;
      g.overflowedWeek = s.week;
    }
    s.monsterEvents.nextHyakkiWeek = s.week + 12 + Math.floor(Math.random() * 5);
    return approach;
  }
  function scoutInspectMonsterEvents(s, territoryId, actorLabel) {
    restoreMonsterEvents(s);
    let found = false;
    const def = territoryDefs[territoryId];
    for (const app of s.monsterEvents.approaches) {
      if (app.territoryId === territoryId && app.status === "approaching" && !app.detected) {
        app.detected = true;
        app.detectedWeek = s.week;
        const left = Math.max(1, app.totalSteps - app.step);
        addTerritoryReport(s, app.kind === "hyakki" ? "hyakki" : "approach", territoryId,
          "接近中の脅威を早期発見（" + def.name + "）",
          actorLabel + "が" + def.name + "から街へ向かう" + app.title + "を早期に察知しました（到達まで約" + left + "週）。今のうちに早期討伐依頼や迎撃隊で食い止められます！");
        found = true;
      }
    }
    for (const em of Object.values(s.monsterEvents.dungeons)) {
      if (em.territoryId === territoryId && !em.collapsed && !dungeonOpen(s, em.id)) {
        discover(s, em.id, actorLabel + "が" + def.name + "の偵察中に、新たに湧出したダンジョンを見つけました。", null, false, { emergent:true, territoryId });
        addTerritoryReport(s, "spawn", territoryId, "湧出ダンジョンを発見（" + em.name + "）",
          actorLabel + "が" + def.name + "で新ダンジョン「" + em.name + "」（" + em.floors + "層）を発見しました。");
        found = true;
      }
    }
    return found;
  }
  function onSubjugationSuccessForEvents(s, sub, actorLabel) {
    restoreMonsterEvents(s);
    const notes = [];
    for (const app of s.monsterEvents.approaches) {
      if (app.status !== "approaching" || app.territoryId !== sub.territoryId) continue;
      if (app.kind === "horde") {
        app.status = "intercepted";
        app.resolvedWeek = s.week;
        app.resolvedBy = actorLabel;
        notes.push("街へ接近していた群れを到達前に食い止めました！");
        recordMonsterEvent(s, "intercept", "接近脅威を早期討伐で阻止", actorLabel + "が" + app.title + "を到達前に撃退。", { territoryId:sub.territoryId, approachId:app.id });
      } else if (app.kind === "hyakki") {
        const cut = Math.min(app.count, 2);
        app.count = Math.max(0, app.count - cut);
        app.intercepts.push({ week:s.week, by:actorLabel, cut });
        if (app.count <= 2) {
          app.status = "intercepted";
          app.resolvedWeek = s.week;
          app.resolvedBy = actorLabel;
          notes.push("弱体化していた百鬼夜行の残党を食い止めました！");
        } else {
          notes.push("接近中の百鬼夜行の先鋒（約" + cut + "体分）を削ぎました！");
        }
      }
    }
    // Suppressing territory monsters also slows nearby dungeon growth.
    for (const em of Object.values(s.monsterEvents.dungeons)) {
      if (em.territoryId === sub.territoryId && !em.collapsed && (em.stage > 0 || em.growthPoints > 0)) {
        em.growthPoints = Math.max(0, em.growthPoints - 2);
        if (em.stage > 0) {
          em.stage = Math.max(0, em.stage - 1);
          em.floors = em.baseFloors + em.stage;
          notes.push("近隣の「" + em.name + "」の成長も一段階抑えられました。");
        }
      }
    }
    return notes.join(" ");
  }
  function onDungeonCleared(s, t, team) {
    restoreMonsterEvents(s);
    const id = t.dungeon;
    const em = s.monsterEvents.dungeons[id];
    const g = !em ? s.monsterEvents.growth[id] : null;
    const target = em || g;
    const def = Object.values(territoryDefs).find(z => z.id === em?.territoryId || z.dungeon === id);
    if (em) em.clearedCount = (em.clearedCount || 0) + 1;
    if (target && (target.stage > 0 || target.growthPoints > 0)) {
      const prevStage = target.stage;
      target.stage = Math.max(0, target.stage - 2);
      target.growthPoints = 0;
      if (em) em.floors = em.baseFloors + em.stage;
      const dName = em ? em.name : dungeons[id].name;
      const msg = team.partyProfile.name + "が「" + dName + "」を踏破し、ダンジョンの成長を鎮静化しました（段階" + prevStage + " → " + target.stage + "）。";
      log(t, msg);
      if (def) {
        const zone = s.territories.zones[def.id];
        zone.tension = Math.max(12, zone.tension - 20);
        recalcTerritory(zone);
        syncZoneObservation(zone, s.week);
        addTerritoryReport(s, "growth", def.id, "ダンジョンの成長を抑制（" + dName + "）", msg);
      }
      if (prevStage >= 2) {
        s.metrics[1] = boundedScore(s.metrics[1] + 4);
        recordFeat(s, "dungeonSuppress", dName + "の成長を早期討伐で鎮静化");
      }
    }
    // Clearing the source dungeon of an active Hyakki Yagyo cuts its reinforcements!
    for (const app of s.monsterEvents.approaches) {
      if (app.status === "approaching" && app.kind === "hyakki" && app.dungeonId === id) {
        const cut = Math.min(app.count, 3);
        app.count = Math.max(2, app.count - cut);
        app.tierBonus = Math.max(0, (app.tierBonus || 0) - 1);
        app.intercepts.push({ week:s.week, by:team.partyProfile.name + "（発生元踏破）", cut });
        const msg = team.partyProfile.name + "が溢れ元のダンジョンを踏破したことで、接近中の百鬼夜行の勢力が大きく削がれました（推定残り" + app.count + "体）。";
        log(t, msg);
        addTerritoryReport(s, "hyakki", app.territoryId, "百鬼夜行の勢力を削減", msg);
      }
    }
  }
  function interceptApproachStatus(s, approachId, number) {
    restoreMonsterEvents(s);
    const app = s.monsterEvents.approaches.find(a => a.id === approachId);
    const team = parties(s)[number - 1];
    if (!app || app.status !== "approaching" || !app.detected) return "迎撃できる接近脅威がありません。";
    if (!team || !team.party.length) return "編成済みの隊を選んでください。";
    if (team.phase !== "prep" || team.pendingFormation) return "帰還・編成の完了待ちです。";
    if (team.decisionWeek === s.week || team.leaveWeek === s.week) return "今週はすでに予定が入っています。";
    if (s.endgame.hunt?.teams.includes(number)) return "合同討伐に参加予定です。";
    if (s.raids.active || team.party.some(id => s.raids.warning?.assignments?.[id])) return "町の防衛中です。";
    if (team.party.some(id => !available(s, person(s, id)) || awayMember(s, id) || currentHP(s, person(s, id)) <= 0))
      return "療養・偵察・遠征中の隊員がいます。";
    return "";
  }
  function interceptApproach(s, approachId, number) {
    const issue = interceptApproachStatus(s, approachId, number);
    check(!issue, issue);
    const app = s.monsterEvents.approaches.find(a => a.id === approachId);
    const team = parties(s)[number - 1];
    const def = territoryDefs[app.territoryId];
    const members = team.party.map(id => person(s, id));
    const partyPower = members.reduce((sum, p) => {
      const offense = Math.max(outfittedStat(s, p, "atk"), outfittedStat(s, p, "magic"), outfittedStat(s, p, "dex"));
      const blade = s.wielder === p.id ? bladeMultiplier(s.weaponQuality) : 1;
      return sum + Math.round((offense * blade + outfittedStat(s, p, "def") + p.skills.length * 4) * moraleMultiplier(p));
    }, 0);
    const threatPower = app.kind === "hyakki"
      ? Math.round(55 + app.count * 12 + app.strength * 14)
      : Math.round(32 + app.count * 8 + app.strength * 10);
    const ratio = partyPower / Math.max(1, threatPower);
    team.decisionWeek = s.week;
    delete team.questOffer;
    let repelled = false, cut = 0;
    if (app.kind === "horde") {
      if (ratio >= 0.72) {
        repelled = true;
        cut = app.count;
        app.count = 0;
      } else {
        cut = Math.max(1, Math.min(app.count - 1, Math.round(app.count * ratio * 0.7)));
        app.count = Math.max(1, app.count - cut);
      }
    } else {
      // Hyakki Yagyo: strong parties can halt it outright; moderate parties shave off waves and reduce raid strength.
      if (ratio >= 1.05) {
        repelled = true;
        cut = app.count;
        app.count = 0;
      } else {
        cut = Math.max(1, Math.min(app.count, Math.round(1 + ratio * 4)));
        app.count = Math.max(0, app.count - cut);
        if (cut >= 3) app.tierBonus = Math.max(0, (app.tierBonus || 0) - 1);
        if (app.count <= 2) {
          repelled = true;
          app.count = 0;
        }
      }
    }
    app.intercepts.push({ week:s.week, by:team.partyProfile.name, cut, repelled });
    const zone = s.territories.zones[app.territoryId];
    const xpGain = app.kind === "hyakki" ? (repelled ? 12 : 8) : (repelled ? 7 : 4);
    for (const p of members) {
      const maxHp = outfittedStat(s, p, "hp");
      const lossRatio = repelled ? Math.max(0.12, Math.min(0.45, 0.35 / Math.max(0.5, ratio))) : 0.55;
      p.missingHP = Math.min(maxHp - 1, p.missingHP + Math.max(1, Math.round(maxHp * lossRatio)));
      p.spentMP = Math.min(maxMP(p), p.spentMP + Math.min(maxMP(p), app.kind === "hyakki" ? 6 : 4));
      p.morale = boundedScore(p.morale + (repelled ? 6 : 1));
      const hundredths = Math.round(xpGain * growthRate(p) * 100) + (p.xpRemainder || 0);
      p.xp += Math.floor(hundredths / 100);
      p.xpRemainder = hundredths % 100;
      while (p.xp >= 20 * p.level ** 2) {
        p.xp -= 20 * p.level ** 2; p.level++;
        record(p, s.week, "Lv." + p.level + "に成長。能力ポイント＋2。");
      }
      record(p, s.week, app.title + "の迎撃に出撃し、" + (repelled ? "街への到達前に撃退。" : "敵勢力を" + cut + "体分削いだ。"),
        { approachIntercept:true, hyakki:app.kind === "hyakki", questSuccess:true });
    }
    let summary = "";
    if (repelled) {
      app.status = "intercepted";
      app.resolvedWeek = s.week;
      app.resolvedBy = team.partyProfile.name;
      zone.tension = Math.max(15, zone.tension - (app.kind === "hyakki" ? 30 : 28));
      zone.dangerWeeks = 0;
      recalcTerritory(zone);
      syncZoneObservation(zone, s.week);
      const oreGain = app.kind === "hyakki" ? 5 : 2;
      const herbGain = app.kind === "hyakki" ? 3 : 1;
      s.stock.ore += oreGain;
      s.stock.herb += herbGain;
      s.metrics[1] = boundedScore(s.metrics[1] + (app.kind === "hyakki" ? 8 : 4));
      if (app.kind === "hyakki") {
        s.milestones.unshift({ week:s.week, message:team.partyProfile.name + "が" + def.name + "方面で百鬼夜行を街の到達前に撃退！ ギルドの偉業として記す。" });
        recordFeat(s, "hyakki", team.partyProfile.name + "が百鬼夜行を到達前に撃退");
      } else {
        recordFeat(s, "subjugation", team.partyProfile.name + "が接近する脅威を到達前に撃退");
      }
      checkGuildPromotion(s);
      summary = team.partyProfile.name + "が" + app.title + "を迎え撃ち、街へ到達する前に完全撃退しました！（鉱石＋" + oreGain + "・薬草＋" + herbGain + "）";
    } else {
      summary = team.partyProfile.name + "が" + app.title + "に果敢に挑み、約" + cut + "体分の戦力を削ぎました（推定残り" + app.count + "体）。追撃または街の防衛で備えてください。";
    }
    addTerritoryReport(s, app.kind === "hyakki" ? "hyakki" : "approach", app.territoryId,
      repelled ? "接近脅威を到達前に撃退！" : "迎撃隊が脅威の勢力を削減", summary);
    recordMonsterEvent(s, "intercept", repelled ? "迎撃で撃退" : "迎撃で勢力削減", summary, { territoryId:app.territoryId, approachId:app.id, repelled, cut });
    return { approach:app, repelled, cut, summary };
  }
  function advanceMonsterEvents(s) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    const me = s.monsterEvents;
    const stage = worldThreatStage(s);
    const raidsAllowed = s.raids.nextWeek <= s.week + 20;

    // 1. Advance active approaching threats (both normal hordes and Hyakki Yagyo).
    for (const app of me.approaches) {
      if (app.status !== "approaching") continue;
      if (app.startedWeek < s.week) app.step = Math.min(app.totalSteps, app.step + 1);
      // A frontier fort in this territory attempts to auto-repel or warns the main guild by letter.
      if (s.forts?.sites?.[app.territoryId]) {
        const engage = fortEngageApproach(s, app);
        if (engage?.repelled || app.status !== "approaching") continue;
      }
      const def = territoryDefs[app.territoryId];
      const zone = s.territories.zones[app.territoryId];
      const remaining = Math.max(0, app.totalSteps - app.step);

      // Unobserved approaches are spotted once they draw close to town.
      if (!app.detected && app.step >= app.totalSteps - 1) {
        app.detected = true;
        app.detectedWeek = s.week;
        zone.observedStatus = "danger";
        zone.observedDominant = app.factionId;
        zone.observedTension = Math.max(zone.tension, 75);
        zone.observedWeek = s.week;
        addTerritoryReport(s, app.kind === "hyakki" ? "hyakki" : "approach", app.territoryId,
          "接近警報：" + def.name + "から魔物の群れ！",
          def.name + "方面から" + app.title + "が街の近くまで迫っています（到達まで約" + Math.max(1, remaining) + "週）。急ぎ早期討伐か迎撃隊で対処してください！");
      } else if (app.detected && remaining === 1 && app.startedWeek < s.week) {
        addTerritoryReport(s, app.kind === "hyakki" ? "hyakki" : "approach", app.territoryId,
          (app.kind === "hyakki" ? "百鬼夜行が目前に迫る！" : "魔物の群れが街道目前に接近"),
          app.title + "（推定" + app.count + "体）が" + roadNames[app.road] + "の手前まで迫りました。来週にも街へ到達します！");
      }

      // Arrival -> converts into an existing raid event (or Hyakki Yagyo large raid)!
      if (app.step >= app.totalSteps) {
        if (!s.raids.active && !s.raids.warning) {
          const observed = s.town.landmark === "observatory";
          raidForecast(s, observed, {
            territoryId: app.territoryId,
            road: app.road,
            factionId: app.factionId,
            approachId: app.id,
            hyakki: app.kind === "hyakki",
            dungeonId: app.dungeonId,
            dungeonName: app.dungeonName,
            countOverride: app.count,
            tierBonus: app.tierBonus || 0,
            forceBoss: app.boss,
            dueOverride: Math.round(weekMillis * (app.kind === "hyakki" ? 3 : 2) / 7)
          });
          app.status = "arrived";
          app.resolvedWeek = s.week;
          zone.tension = Math.max(40, zone.tension - 20);
          zone.dangerWeeks = 0;
          recalcTerritory(zone);
          syncZoneObservation(zone, s.week);
          const msg = app.kind === "hyakki"
            ? "ついに" + app.title + "が" + roadNames[app.road] + "へ到達しました！ 町を挙げての大規模防衛戦に備えてください！"
            : app.title + "が" + roadNames[app.road] + "へ到達し、街への襲撃が始まろうとしています！";
          addTerritoryReport(s, app.kind === "hyakki" ? "hyakki" : "approach", app.territoryId,
            app.kind === "hyakki" ? "百鬼夜行が街道に到達！" : "接近していた群れが襲撃へ！", msg);
          recordMonsterEvent(s, app.kind === "hyakki" ? "hyakki" : "approach", "街道へ到達・襲撃化", msg, { territoryId:app.territoryId, approachId:app.id });
        }
      }
    }

    // Prune old resolved approaches so save data stays tidy.
    if (me.approaches.length > 20) {
      me.approaches = me.approaches.filter((a, i) => a.status === "approaching" || i < 12);
    }

    // Early-guild protection: do not spawn new world-level events automatically for fledgling guilds.
    if (stage < 1) return;

    // 2. Grow emergent dungeons (and occasionally active open dungeons) & check for Hyakki Yagyo overflow first (Stage >= 2/3).
    const activeHyakki = me.approaches.filter(a => a.status === "approaching" && a.kind === "hyakki");
    if (stage >= 2) {
      const activeEmergent = Object.values(me.dungeons).filter(d => !d.collapsed);
      if (activeEmergent.length < 2 && s.week >= me.nextSpawnWeek && Math.random() < 0.16) {
        spawnEmergentDungeon(s);
        me.nextSpawnWeek = s.week + 9 + Math.floor(Math.random() * 5);
      }
      for (const em of activeEmergent) {
        if (em.spawnedWeek >= s.week) continue;
        if (em.stage < 3) {
          if (Math.random() < 0.45) growDungeon(s, em.id, 1);
        } else if (stage >= 3 && raidsAllowed && !activeHyakki.length && s.week >= me.nextHyakkiWeek) {
          em.growthPoints = (em.growthPoints || 0) + 1;
          if (em.growthPoints >= 2) {
            triggerHyakkiYagyo(s, em.id);
            return;
          }
        }
      }
      // Modest growth on open scalable static dungeons whose territory is tense/dangerous.
      for (const [id, d] of Object.entries(dungeons)) {
        if (!d.lanes || !dungeonOpen(s, id)) continue;
        const def = Object.values(territoryDefs).find(z => z.dungeon === id);
        const zone = def && s.territories.zones[def.id];
        if (!zone || zone.status === "coexist") continue;
        const g = me.growth[id];
        if (g && g.stage >= 3) {
          if (stage >= 3 && raidsAllowed && !me.approaches.some(a => a.status === "approaching" && a.kind === "hyakki") && s.week >= me.nextHyakkiWeek) {
            g.growthPoints = (g.growthPoints || 0) + 1;
            if (g.growthPoints >= 3) {
              triggerHyakkiYagyo(s, id);
              return;
            }
          }
        } else if (Math.random() < (zone.status === "danger" ? 0.22 : 0.10)) {
          growDungeon(s, id, 1);
        }
      }
    }

    // 3. Occasionally start a new monster approach from a dangerous territory (Stage >= 1, modest frequency).
    const activeHordes = me.approaches.filter(a => a.status === "approaching" && a.kind === "horde");
    const anyHyakki = me.approaches.some(a => a.status === "approaching" && a.kind === "hyakki");
    if (raidsAllowed && !activeHordes.length && !anyHyakki && s.week >= me.nextApproachWeek && s.week < s.raids.nextWeek) {
      const candidates = Object.values(s.territories.zones)
        .filter(z => z.status === "danger" && !activeSubjugationFor(s, z.id) && !activeApproachFor(s, z.id))
        .sort((a, b) => b.tension - a.tension);
      if (candidates.length && Math.random() < 0.25) {
        startMonsterApproach(s, candidates[0].id);
        me.nextApproachWeek = s.week + 6 + Math.floor(Math.random() * 4);
      }
    }
  }
  function monsterEventSummary(s) {
    restoreMonsterEvents(s);
    const me = s.monsterEvents;
    const approaches = me.approaches.filter(a => a.status === "approaching" && a.detected).map(a => ({
      ...a,
      remainingWeeks: Math.max(0, a.totalSteps - a.step),
      ratio: Math.min(1, a.step / Math.max(1, a.totalSteps))
    }));
    const emergentDungeons = Object.values(me.dungeons)
      .filter(d => !d.collapsed && dungeonOpen(s, d.id))
      .map(d => ({ ...d, stageInfo: dungeonGrowthStages[d.stage || 0] }));
    const grownStaticDungeons = Object.entries(me.growth)
      .filter(([id, g]) => g.stage > 0 && dungeonOpen(s, id) && Object.hasOwn(dungeons, id))
      .map(([id, g]) => ({
        id,
        name: dungeons[id].name,
        territoryId: Object.values(territoryDefs).find(z => z.dungeon === id)?.id || null,
        floors: dungeonInfo(s, id).floors,
        stage: g.stage,
        stageInfo: dungeonGrowthStages[g.stage]
      }));
    return {
      threatStage: worldThreatStage(s),
      approaches,
      emergentDungeons,
      grownStaticDungeons
    };
  }
  // === Frontier Forts: Construction, Garrison, Auto-Repel & Regional Stabilization ===
  const fortLevels = [
    null,
    { level:1, name:"前哨砦",   maxGarrison:2, maxHP:100, structureBonus:14, stabilizeBonus:0, baseUpkeep:45, upgradeCost:1800, sprite:"watch" },
    { level:2, name:"防衛砦",   maxGarrison:3, maxHP:140, structureBonus:26, stabilizeBonus:4, baseUpkeep:60, upgradeCost:2600, sprite:"bow" },
    { level:3, name:"辺境要塞", maxGarrison:3, maxHP:180, structureBonus:40, stabilizeBonus:8, baseUpkeep:75, upgradeCost:0,    sprite:"magic" }
  ];
  // Fort coordinates sit on the town-facing approach of each outer territory,
  // strictly outside the inner town frame and inside the 2786x1568 world canvas at all 16 angles.
  const fortSites = {
    mossWoods:    { id:"mossWoods",    name:"西森の前哨砦",   center:[-820, 415] },
    lilyHollow:   { id:"lilyHollow",   name:"隠れ沢の守備砦", center:[-620, 770] },
    amberMines:   { id:"amberMines",   name:"東岩山の監視砦", center:[2110, 390] },
    calderaCrags: { id:"calderaCrags", name:"東峻嶺の防壁砦", center:[2020, 745] },
    silverCanal:  { id:"silverCanal",  name:"下流谷の水門砦", center:[1490, 1075] },
    starRuins:    { id:"starRuins",    name:"南丘陵の星見砦", center:[690, 1135] },
    frostPeaks:   { id:"frostPeaks",   name:"北連峰の雪見砦", center:[1050, -320] },
    eclipseRidge: { id:"eclipseRidge", name:"北西奥地の境砦", center:[-440, -250] }
  };
  function fortOfMember(s, personId) {
    if (!personId || !s?.forts?.sites) return null;
    for (const fort of Object.values(s.forts.sites)) {
      if (fort?.garrison?.includes(personId)) return fort;
    }
    return null;
  }
  function isGarrisoned(s, personId) {
    return !!fortOfMember(s, personId);
  }
  function restoreForts(s) {
    s.forts ??= { sites:{}, reports:[], nextId:1 };
    const f = s.forts;
    f.sites ??= {};
    f.reports ??= [];
    f.nextId ??= 1;
    const rosterIds = new Set((s.roster || []).map(p => p.id));
    for (const [id, fort] of Object.entries(f.sites)) {
      if (!Object.hasOwn(territoryDefs, id) || !fort) { delete f.sites[id]; continue; }
      const lvl = Math.max(1, Math.min(fortLevels.length - 1, Number(fort.level) || 1));
      const spec = fortLevels[lvl];
      fort.territoryId = id;
      fort.level = lvl;
      fort.maxHP = spec.maxHP;
      fort.hp = Math.max(0, Math.min(spec.maxHP, fort.hp ?? spec.maxHP));
      fort.damaged = Boolean(fort.damaged || fort.hp <= 0);
      fort.supplied = fort.supplied !== false;
      fort.garrison = Array.isArray(fort.garrison)
        ? [...new Set(fort.garrison.filter(pid => rosterIds.has(pid)))].slice(0, spec.maxGarrison)
        : [];
      fort.builtWeek ??= s.week;
      fort.repelledCount ??= 0;
      fort.stabilizedWeeks ??= 0;
      fort.lastEvent ??= "";
    }
  }
  function addFortReport(s, kind, territoryId, title, message, toMorningMail = false) {
    restoreForts(s);
    restoreTerritories(s);
    const entry = { id:"frep-"+(s.forts.nextId++), week:s.week, kind, territoryId, title, message };
    s.forts.reports.unshift(entry);
    if (s.forts.reports.length > 36) s.forts.reports.length = 36;
    addTerritoryReport(s, kind, territoryId, title, message);
    if (toMorningMail) {
      const site = fortSites[territoryId];
      s.morningMail.unshift({ week:s.week, sender:site ? site.name : "辺境の砦", message });
    }
    return entry;
  }
  function fortBuildCost(territoryId) {
    const def = territoryDefs[territoryId];
    return 2400 + (def ? def.baseThreat : 1) * 500;
  }
  function fortBuildQuote(s, territoryId) {
    restoreForts(s);
    const def = territoryDefs[territoryId];
    const cost = fortBuildCost(territoryId);
    const levelSpec = fortLevels[1];
    let reason = "";
    if (!def) reason = "建設する生息域を選んでください。";
    else if (s.forts.sites[territoryId]) reason = "この地域にはすでに砦が建っています。";
    else if (s.town.repairs?.hall) reason = "ギルドホールの修理中は砦を建設できません。";
    else if (s.raids.active) reason = "襲撃の迎撃中は砦を建設できません。";
    else if (guildGold(s) < cost) reason = "建設費（" + cost + "G）がギルド金庫に足りません。";
    return { territoryId, name:fortSites[territoryId]?.name || (def?.name + "の砦"), cost, levelSpec, upkeep:levelSpec.baseUpkeep, reason };
  }
  function buildFort(s, territoryId) {
    restoreTerritories(s);
    restoreForts(s);
    const quote = fortBuildQuote(s, territoryId);
    check(!quote.reason, quote.reason);
    const def = territoryDefs[territoryId];
    const spec = fortLevels[1];
    s.gold -= quote.cost;
    const fort = {
      territoryId,
      level: 1,
      hp: spec.maxHP,
      maxHP: spec.maxHP,
      damaged: false,
      supplied: true,
      garrison: [],
      builtWeek: s.week,
      repelledCount: 0,
      stabilizedWeeks: 0,
      lastEvent: "砦を建設しました。冒険者を配置すると自動撃退と周辺安定化が始まります。"
    };
    s.forts.sites[territoryId] = fort;
    const zone = s.territories.zones[territoryId];
    if (zone) syncZoneObservation(zone, s.week);
    addFortReport(s, "fort", territoryId, "辺境に砦を建設（" + def.name + "）",
      def.name + "に「" + fortSites[territoryId].name + "」（" + spec.name + "・建設費" + quote.cost + "G）を建設しました。所属冒険者を配置すると周辺の守りと安定化を担います。");
    recordFeat(s, "fortBuilt", def.name + "に" + fortSites[territoryId].name + "を建設");
    checkGuildPromotion(s);
    return fort;
  }
  function fortUpgradeQuote(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return { cost:0, nextSpec:null, reason:"砦が建っていません。" };
    const spec = fortLevels[fort.level];
    const nextSpec = fortLevels[fort.level + 1] || null;
    let reason = "";
    if (!nextSpec) reason = "最大段階の要塞です。";
    else if (fort.damaged) reason = "損壊した砦は先に修理してください。";
    else if (s.raids.active) reason = "襲撃の迎撃中は増築できません。";
    else if (guildGold(s) < spec.upgradeCost) reason = "増築費（" + spec.upgradeCost + "G）が足りません。";
    return { cost:spec.upgradeCost, nextSpec, reason };
  }
  function upgradeFort(s, territoryId) {
    const q = fortUpgradeQuote(s, territoryId);
    check(!q.reason, q.reason);
    const fort = s.forts.sites[territoryId];
    const prevMax = fort.maxHP;
    s.gold -= q.cost;
    fort.level = q.nextSpec.level;
    fort.maxHP = q.nextSpec.maxHP;
    fort.hp = Math.min(fort.maxHP, fort.hp + (fort.maxHP - prevMax));
    fort.lastEvent = q.nextSpec.name + "（Lv." + fort.level + "）へ増築しました。";
    addFortReport(s, "fort", territoryId, "砦を増築（" + territoryDefs[territoryId].name + "）",
      fortSites[territoryId].name + "を" + q.nextSpec.name + "（Lv." + fort.level + "・配置枠" + q.nextSpec.maxGarrison + "人・耐久" + fort.maxHP + "）へ増築しました。");
    return fort;
  }
  function fortRepairQuote(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return { cost:0, missing:0, reason:"砦が建っていません。" };
    const missing = Math.max(0, fort.maxHP - fort.hp);
    const cost = missing || fort.damaged ? Math.max(120, Math.round(missing * 6)) : 0;
    let reason = "";
    if (!missing && !fort.damaged) reason = "修理は不要です。";
    else if (s.raids.active) reason = "襲撃の迎撃中は修理できません。";
    else if (guildGold(s) < cost) reason = "修理費（" + cost + "G）が足りません。";
    return { cost, missing, reason };
  }
  function repairFort(s, territoryId) {
    const q = fortRepairQuote(s, territoryId);
    check(!q.reason, q.reason);
    const fort = s.forts.sites[territoryId];
    s.gold -= q.cost;
    fort.hp = fort.maxHP;
    fort.damaged = false;
    fort.lastEvent = "修理を完了し、守備機能を回復しました。";
    addFortReport(s, "fort", territoryId, "砦の修理を完了（" + territoryDefs[territoryId].name + "）",
      fortSites[territoryId].name + "を" + q.cost + "Gで修理し、耐久を" + fort.maxHP + "へ完全復旧しました。");
    return fort;
  }
  function dismantleFort(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    check(fort, "解体する砦が見つかりません。");
    check(!s.raids.active, "襲撃の迎撃中は砦を解体できません。");
    for (const pid of [...fort.garrison]) recallFromFort(s, territoryId, pid);
    const refund = Math.round(fortBuildCost(territoryId) * 0.3);
    s.gold += refund;
    delete s.forts.sites[territoryId];
    addFortReport(s, "fort", territoryId, "砦を解体（" + territoryDefs[territoryId].name + "）",
      fortSites[territoryId].name + "を解体し、資材回収で" + refund + "Gを金庫に戻しました。");
    return { refund };
  }
  function fortAssignCandidates(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return [];
    return s.roster
      .filter(p => available(s, p) && !awayMember(s, p.id) && currentHP(s, p) > 0 && !s.raids.warning?.assignments?.[p.id])
      .map(p => {
        const offense = Math.max(outfittedStat(s, p, "atk"), outfittedStat(s, p, "magic"), outfittedStat(s, p, "dex"));
        const power = Math.round((offense + outfittedStat(s, p, "def") + p.skills.length * 3 + p.level * 2) * moraleMultiplier(p));
        return { id:p.id, name:p.name, job:jobName(p.job, p.sex), level:p.level, rank:p.rank, power };
      })
      .sort((a, b) => b.power - a.power);
  }
  function assignToFort(s, territoryId, personId) {
    restoreTerritories(s);
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    check(fort, "先にこの生息域へ砦を建設してください。");
    check(!s.raids.active, "襲撃の迎撃中は配置を変更できません。");
    check(!s.town.repairs?.hall, "ギルドホールの修理中は配置を変更できません。");
    const spec = fortLevels[fort.level];
    check(fort.garrison.length < spec.maxGarrison, "この砦の配置枠（最大" + spec.maxGarrison + "人）がいっぱいです。");
    const p = person(s, personId);
    check(p && available(s, p) && !awayMember(s, p.id) && currentHP(s, p) > 0, "町にいる活動可能な所属冒険者を選んでください。");
    check(!s.raids.warning?.assignments?.[p.id], "町の守備配置中の冒険者は砦へ送れません。");
    // Remove from any prep-phase party formation since the adventurer is leaving town for the fort.
    for (const team of parties(s)) {
      if (team.phase === "prep" && team.party.includes(p.id)) {
        team.party = team.party.filter(id => id !== p.id);
        if (team.leader === p.id) team.leader = team.party[0] || null;
        delete team.questOffer;
        const num = partyNumber(s, team);
        for (const item of s.equipment) if (item.owner === num && item.wearer === p.id) item.wearer = null;
        if (s.weaponOwner === num && s.wielder === p.id) s.wielder = null;
      }
      if (team.pendingFormation?.party.includes(p.id)) {
        team.pendingFormation.party = team.pendingFormation.party.filter(id => id !== p.id);
        if (team.pendingFormation.leader === p.id) team.pendingFormation.leader = team.pendingFormation.party[0];
        if (!team.pendingFormation.party.length) delete team.pendingFormation;
      }
    }
    fort.garrison.push(p.id);
    fort.lastEvent = p.name + "が砦の守り手として着任しました。";
    const def = territoryDefs[territoryId];
    const zone = s.territories.zones[territoryId];
    if (zone) syncZoneObservation(zone, s.week);
    record(p, s.week, fortSites[territoryId].name + "（" + def.name + "）の守り手として配置された。", { fortAssign:true, territoryId });
    addFortReport(s, "fort", territoryId, "砦へ冒険者を配置（" + def.name + "）",
      p.name + "が" + fortSites[territoryId].name + "へ赴任しました（現在 " + fort.garrison.length + "/" + spec.maxGarrison + "人）。配置中は街を離れて周辺の守りと安定化を担います。");
    return fort;
  }
  function recallFromFort(s, territoryId, personId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    check(fort && fort.garrison.includes(personId), "その砦に配置中の冒険者を選んでください。");
    const p = person(s, personId);
    fort.garrison = fort.garrison.filter(id => id !== personId);
    const def = territoryDefs[territoryId];
    fort.lastEvent = (p ? p.name : "隊員") + "が街へ帰還しました。" + (fort.garrison.length ? "" : "（現在無人・安定化は停止中）");
    if (p) {
      record(p, s.week, fortSites[territoryId].name + "の配置を解かれ、街へ帰還した。", { fortRecall:true, territoryId });
      addFortReport(s, "fort", territoryId, "砦の配置を解除（" + def.name + "）",
        p.name + "を" + fortSites[territoryId].name + "から街へ呼び戻しました。" + (fort.garrison.length ? "残り配置 " + fort.garrison.length + "人。" : "砦は無人となり、周辺の安定化は止まります。"));
      if (p.awaitingLastReturn) endLifespan(s, p);
    }
    applyReadyFormations(s);
    return fort;
  }
  function fortUpkeep(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return { gold:0, food:0, baseGold:0, garrisonGold:0 };
    const spec = fortLevels[fort.level];
    const manned = fort.garrison.length > 0;
    const baseGold = manned ? spec.baseUpkeep : Math.round(spec.baseUpkeep * 0.5);
    const garrisonGold = fort.garrison.length * 10;
    return {
      gold: baseGold + garrisonGold,
      food: fort.garrison.length,
      baseGold,
      garrisonGold
    };
  }
  function fortPower(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return { power:0, garrisonPower:0, structureBonus:0, operational:false, supplyFactor:1, conditionFactor:1, capacity:0 };
    const spec = fortLevels[fort.level];
    const members = fort.garrison.map(id => person(s, id)).filter(Boolean);
    const garrisonPower = members.reduce((sum, p) => {
      const offense = Math.max(outfittedStat(s, p, "atk"), outfittedStat(s, p, "magic"), outfittedStat(s, p, "dex"));
      const blade = s.wielder === p.id ? bladeMultiplier(s.weaponQuality) : 1;
      const hpFactor = currentHP(s, p) < outfittedStat(s, p, "hp") * 0.35 ? 0.7 : 1;
      return sum + Math.round((offense * blade + outfittedStat(s, p, "def") + p.skills.length * 3 + p.level * 2) * moraleMultiplier(p) * hpFactor);
    }, 0);
    const operational = members.length > 0 && !fort.damaged;
    const supplyFactor = fort.supplied ? 1 : 0.65;
    const conditionFactor = fort.damaged ? 0.25 : (fort.hp / Math.max(1, fort.maxHP) >= 0.4 ? 1 : 0.7);
    const structureBonus = members.length > 0 ? spec.structureBonus : 0;
    const power = operational ? Math.round((garrisonPower + structureBonus) * supplyFactor * conditionFactor) : 0;
    return { power, garrisonPower, structureBonus, operational, supplyFactor, conditionFactor, capacity:spec.maxGarrison };
  }
  function fortSnapshot(s, territoryId) {
    restoreForts(s);
    const fort = s.forts.sites[territoryId];
    if (!fort) return null;
    const spec = fortLevels[fort.level];
    const powerInfo = fortPower(s, territoryId);
    const upkeep = fortUpkeep(s, territoryId);
    const repair = fortRepairQuote(s, territoryId);
    const upgrade = fortUpgradeQuote(s, territoryId);
    const members = fort.garrison.map(id => person(s, id)).filter(Boolean);
    return {
      ...fort,
      siteName: fortSites[territoryId].name,
      levelName: spec.name,
      sprite: spec.sprite,
      maxGarrison: spec.maxGarrison,
      members,
      ...powerInfo,
      upkeep,
      repair,
      upgrade
    };
  }
  function fortSummary(s) {
    restoreForts(s);
    const list = Object.keys(s.forts.sites).map(id => fortSnapshot(s, id)).filter(Boolean);
    const totalGoldUpkeep = list.reduce((sum, f) => sum + f.upkeep.gold, 0);
    const totalFoodUpkeep = list.reduce((sum, f) => sum + f.upkeep.food, 0);
    const garrisonCount = list.reduce((sum, f) => sum + f.garrison.length, 0);
    return { list, count:list.length, totalGoldUpkeep, totalFoodUpkeep, garrisonCount };
  }
  function fortEngageApproach(s, app) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    restoreForts(s);
    const fort = s.forts.sites[app.territoryId];
    if (!fort || app.status !== "approaching") return null;
    const def = territoryDefs[app.territoryId];
    const siteName = fortSites[app.territoryId].name;
    const zone = s.territories.zones[app.territoryId];
    // Unmanned fort: cannot repel, takes raid wear if monsters pass through.
    if (!fort.garrison.length || fort.damaged) {
      if (!app.fortEngaged && !fort.damaged) {
        app.fortEngaged = true;
        const dmg = app.kind === "hyakki" ? 38 : 20;
        fort.hp = Math.max(0, fort.hp - dmg);
        if (fort.hp === 0) fort.damaged = true;
        fort.lastEvent = "無人の砦が" + app.title + "に荒らされました。";
        addFortReport(s, "fort-attack", app.territoryId, "無人の砦が被害（" + def.name + "）",
          "守り手不在の" + siteName + "が" + app.title + "に襲われ、耐久が" + fort.hp + "/" + fort.maxHP + "まで低下しました" + (fort.damaged ? "（損壊・要修理）" : "") + "。", true);
      }
      return { handled:false, repelled:false, damaged:fort.damaged };
    }
    // Manned, operational fort always spots approaches in its region!
    if (!app.detected) {
      app.detected = true;
      app.detectedWeek = s.week;
      if (zone) syncZoneObservation(zone, s.week);
    }
    if (app.fortEngaged) return { handled:false, repelled:false, damaged:fort.damaged };
    app.fortEngaged = true;

    const fp = fortPower(s, app.territoryId);
    const threat = app.kind === "hyakki"
      ? Math.round(55 + app.count * 12 + app.strength * 14)
      : Math.round(32 + app.count * 8 + app.strength * 10);
    const members = fort.garrison.map(id => person(s, id)).filter(Boolean);
    const memberNames = members.map(p => p.name).join("・");
    const faction = monsterFactions[app.factionId] || monsterFactions[zone.dominant] || monsterFactions.orc;

    // Manageable horde: garrison automatically repels it!
    if (app.kind === "horde" && fp.power >= threat * 0.85) {
      app.status = "intercepted";
      app.resolvedWeek = s.week;
      app.resolvedBy = siteName + "（" + memberNames + "）";
      app.intercepts.push({ week:s.week, by:siteName, cut:app.count, repelled:true, fort:true });
      app.count = 0;

      const wear = Math.max(6, Math.min(20, Math.round(6 + threat / 15)));
      fort.hp = Math.max(fort.hp > 15 ? 10 : 0, fort.hp - wear);
      if (fort.hp === 0) fort.damaged = true;
      fort.repelledCount = (fort.repelledCount || 0) + 1;
      fort.lastEvent = app.title + "を自動撃退しました。";

      const xpGain = 5 + def.baseThreat * 2;
      for (const p of members) {
        const maxHp = outfittedStat(s, p, "hp");
        const lossRatio = Math.max(0.08, Math.min(0.28, threat / Math.max(1, fp.power * 3.5)));
        p.missingHP = Math.min(maxHp - 1, p.missingHP + Math.max(1, Math.round(maxHp * lossRatio)));
        p.spentMP = Math.min(maxMP(p), p.spentMP + Math.min(maxMP(p), 3));
        p.morale = boundedScore(p.morale + 4);
        const hundredths = Math.round(xpGain * growthRate(p) * 100) + (p.xpRemainder || 0);
        p.xp += Math.floor(hundredths / 100);
        p.xpRemainder = hundredths % 100;
        while (p.xp >= 20 * p.level ** 2) {
          p.xp -= 20 * p.level ** 2; p.level++;
          record(p, s.week, "砦の防衛戦でLv." + p.level + "に成長。能力ポイント＋2。");
        }
        record(p, s.week, siteName + "で" + app.title + "を自動撃退した。", { fortDefense:true, questSuccess:true });
      }
      if (zone) {
        zone.tension = Math.max(10, zone.tension - 24);
        zone.dangerWeeks = 0;
        if (zone.factions[faction.id] != null) zone.factions[faction.id] = Math.max(12, zone.factions[faction.id] - 18);
        recalcTerritory(zone);
        syncZoneObservation(zone, s.week);
      }
      const lootItem = faction.loot || "ore";
      s.stock[lootItem] += 1;
      s.metrics[1] = boundedScore(s.metrics[1] + 2);
      recordFeat(s, "fortRepel", siteName + "の守備隊が" + app.title + "を自動撃退");
      checkGuildPromotion(s);
      const msg = siteName + "に配置中の" + memberNames + "が、" + app.title + "を街に届く前に自動で撃退しました！（" + items[lootItem].name + "＋1・砦耐久 " + fort.hp + "/" + fort.maxHP + "）";
      addFortReport(s, "fort-repel", app.territoryId, "砦が接近する脅威を自動撃退（" + def.name + "）", msg);
      recordMonsterEvent(s, "intercept", "砦の自動撃退", msg, { territoryId:app.territoryId, approachId:app.id, fort:true, repelled:true });
      return { handled:true, repelled:true, damaged:fort.damaged };
    }

    // Overwhelming threat (Hyakki Yagyo or too-strong horde): cannot stop automatically -> delay + fort damage + urgent letter!
    const ratio = fp.power / Math.max(1, threat);
    const cut = app.kind === "hyakki"
      ? (fp.power >= 55 ? Math.min(2, Math.max(1, app.count - 2)) : 1)
      : Math.max(1, Math.min(app.count - 1, Math.round(app.count * ratio * 0.35)));
    app.count = Math.max(app.kind === "hyakki" ? 2 : 1, app.count - cut);
    app.intercepts.push({ week:s.week, by:siteName + "（足止め）", cut, repelled:false, fort:true });

    const dmg = app.kind === "hyakki"
      ? Math.max(36, Math.round(64 - fp.power * 0.14))
      : Math.max(22, Math.round(44 - fp.power * 0.12));
    fort.hp = Math.max(0, fort.hp - dmg);
    if (fort.hp === 0) fort.damaged = true;
    fort.lastEvent = app.title + "は手に余り、伝書で本隊へ援軍・判断を仰ぎました。";

    for (const p of members) {
      const maxHp = outfittedStat(s, p, "hp");
      const lossRatio = app.kind === "hyakki" ? 0.5 : 0.38;
      p.missingHP = Math.min(maxHp - 1, p.missingHP + Math.max(2, Math.round(maxHp * lossRatio)));
      p.spentMP = Math.min(maxMP(p), p.spentMP + Math.min(maxMP(p), 5));
      p.morale = boundedScore(p.morale - 3);
      const hundredths = Math.round(6 * growthRate(p) * 100) + (p.xpRemainder || 0);
      p.xp += Math.floor(hundredths / 100);
      p.xpRemainder = hundredths % 100;
      while (p.xp >= 20 * p.level ** 2) {
        p.xp -= 20 * p.level ** 2; p.level++;
        record(p, s.week, "激しい砦防衛でLv." + p.level + "に成長。能力ポイント＋2。");
      }
      record(p, s.week, siteName + "で" + app.title + "を食い止めようとしたが手に余り、本隊へ急報を送った。", { fortDefense:true, questSuccess:false });
    }
    const left = Math.max(1, app.totalSteps - app.step);
    const dmgNote = fort.damaged
      ? "砦は大きく損壊し（耐久 0/" + fort.maxHP + "）、修理が必要です。"
      : "砦も被害を受け耐久は残り " + fort.hp + "/" + fort.maxHP + " です。";
    const msg = "【砦からの伝書】" + siteName + "（" + memberNames + "）より急報：「" + app.title + "（先鋒" + cut + "体分は削いだものの残り推定" + app.count + "体）は砦の守備だけでは止めきれません！ " +
      dmgNote + " 到達まで約" + left + "週、本隊の迎撃派遣か街の防衛をご判断ください！」";
    addFortReport(s, "fort-sos", app.territoryId, "砦から急報：手に余る脅威（" + def.name + "）", msg, true);
    recordMonsterEvent(s, "fort-sos", "砦から急報・本隊へ判断要請", msg, { territoryId:app.territoryId, approachId:app.id, fort:true, cut, damaged:fort.damaged });
    return { handled:true, repelled:false, cut, damaged:fort.damaged };
  }
  function advanceForts(s) {
    restoreTerritories(s);
    restoreMonsterEvents(s);
    restoreForts(s);
    for (const [id, fort] of Object.entries(s.forts.sites)) {
      const def = territoryDefs[id];
      const zone = s.territories.zones[id];
      const spec = fortLevels[fort.level];
      const siteName = fortSites[id].name;

      // 1. Weekly upkeep & supply logistics (gold + town food).
      const upkeep = fortUpkeep(s, id);
      const foodUsed = Math.min(s.town.food, upkeep.food);
      const shortFood = upkeep.food - foodUsed;
      const totalGold = upkeep.gold + shortFood * 15;
      if (guildGold(s) >= totalGold) {
        s.town.food -= foodUsed;
        s.gold -= totalGold;
        fort.supplied = true;
      } else {
        s.town.food -= foodUsed;
        fort.supplied = false;
        for (const pid of fort.garrison) {
          const p = person(s, pid);
          if (p) p.morale = boundedScore(p.morale - 4);
        }
        fort.lastEvent = "維持費・補給が不足し、守備隊の士気と働きが落ちています。";
        addFortReport(s, "fort-supply", id, "砦の補給不足（" + def.name + "）",
          siteName + "の維持費・補給（必要" + totalGold + "G" + (foodUsed ? "・食料" + foodUsed : "") + "）が不足しました。金庫と食料を整えるまで守備力が低下します。", true);
      }

      // 2. Unmanned fort: stabilization stops; monsters may damage an empty fort in a dangerous zone.
      if (!fort.garrison.length) {
        if (!fort.damaged && zone.tension >= 65) {
          const dmg = 10 + def.baseThreat * 3;
          fort.hp = Math.max(0, fort.hp - dmg);
          if (fort.hp === 0) fort.damaged = true;
          fort.lastEvent = "無人の砦が周辺の魔物に荒らされ、耐久が低下しました。";
          addFortReport(s, "fort-attack", id, "無人の砦が襲撃を受ける（" + def.name + "）",
            "守り手のいない" + siteName + "が" + def.name + "の魔物に襲われました（耐久 " + fort.hp + "/" + fort.maxHP + (fort.damaged ? "・損壊" : "") + "）。", fort.damaged);
        }
        continue;
      }

      // 3. Garrison field rest & patrol XP when supplied.
      const members = fort.garrison.map(pid => person(s, pid)).filter(Boolean);
      if (fort.supplied && !fort.damaged) {
        for (const p of members) {
          p.missingHP = Math.max(0, p.missingHP - Math.ceil(outfittedStat(s, p, "hp") * 0.2));
          p.spentMP = Math.max(0, p.spentMP - Math.ceil(maxMP(p) * 0.2));
          const hundredths = Math.round(2 * growthRate(p) * 100) + (p.xpRemainder || 0);
          p.xp += Math.floor(hundredths / 100);
          p.xpRemainder = hundredths % 100;
          while (p.xp >= 20 * p.level ** 2) {
            p.xp -= 20 * p.level ** 2; p.level++;
            record(p, s.week, siteName + "の守備任務でLv." + p.level + "に成長。能力ポイント＋2。");
          }
        }
      }

      // Damaged fort cannot stabilize until repaired.
      if (fort.damaged) continue;

      // 4. Regional stabilization & local monster clearance!
      const fp = fortPower(s, id);
      const supplyFactor = fort.supplied ? 1 : 0.65;
      const prevStatus = zone.status;
      const domPowerBefore = zone.factions[zone.dominant] || 0;

      // Local counter-attack risk if dominant faction is extremely aggressive/dangerous and garrison is thin.
      if (zone.status === "danger" && domPowerBefore >= 75 && fp.power < 42 + def.baseThreat * 14) {
        const dmg = Math.max(14, Math.min(34, Math.round(26 + def.baseThreat * 4 - fp.power * 0.12)));
        fort.hp = Math.max(0, fort.hp - dmg);
        if (fort.hp === 0) fort.damaged = true;
        for (const p of members) {
          const maxHp = outfittedStat(s, p, "hp");
          p.missingHP = Math.min(maxHp - 1, p.missingHP + Math.max(1, Math.round(maxHp * 0.22)));
        }
        fort.lastEvent = "危険な魔物の反撃を受け、砦が被害を受けました。";
        addFortReport(s, "fort-attack", id, "砦が魔物の襲撃を受ける（" + def.name + "）",
          def.name + "の" + monsterFactions[zone.dominant].name + "が" + siteName + "へ襲来し、耐久が" + fort.hp + "/" + fort.maxHP + "に低下しました" +
          (fort.damaged ? "（損壊・要修理）" : "。守備の増員や修理をご検討ください") + "。", fort.damaged);
        if (fort.damaged) continue;
      }

      const tensionDrop = Math.round((10 + Math.min(14, fp.power / 12) + spec.stabilizeBonus) * supplyFactor);
      const powerTrim = Math.round((7 + Math.min(11, fp.power / 15)) * supplyFactor);
      for (const [fid, val] of Object.entries(zone.factions)) {
        if (fid === zone.dominant || val >= 45) {
          zone.factions[fid] = Math.max(14, val - powerTrim);
        }
      }
      zone.tension = Math.max(6, zone.tension - tensionDrop);
      zone.dangerWeeks = Math.max(0, (zone.dangerWeeks || 0) - 1);
      recalcTerritory(zone);
      syncZoneObservation(zone, s.week);

      // Gentle patrol wear when clearing active tense/dangerous zones.
      if (prevStatus !== "coexist") {
        const patrolWear = prevStatus === "danger" ? 5 : 2;
        fort.hp = Math.max(10, fort.hp - patrolWear);
      }

      // Gently slow early-stage dungeon growth in the stabilized territory.
      for (const em of Object.values(s.monsterEvents.dungeons)) {
        if (em.territoryId === id && !em.collapsed && em.stage <= 1 && em.growthPoints > 0) {
          em.growthPoints = Math.max(0, em.growthPoints - 1);
        }
      }

      // Stabilizing ripple into neighboring territories.
      const neighborDrop = Math.max(3, Math.round((4 + fort.level) * supplyFactor));
      for (const nid of def.neighbors) {
        const nz = s.territories.zones[nid];
        if (!nz) continue;
        nz.tension = Math.max(10, nz.tension - neighborDrop);
        for (const [fid, val] of Object.entries(nz.factions)) {
          if (val >= 62) nz.factions[fid] = Math.max(16, val - 4);
        }
        recalcTerritory(nz);
      }

      fort.stabilizedWeeks = (fort.stabilizedWeeks || 0) + 1;
      if (prevStatus !== "coexist" && zone.status === "coexist") {
        fort.lastEvent = "周辺の危険な魔物を排除し、生息域が安定化しました！";
        addFortReport(s, "fort-stabilize", id, "砦の働きで周辺が安定化（" + def.name + "）",
          siteName + "の守備隊が危険な魔物を排除し、" + def.name + "の勢力が安定（共存・緊張" + zone.tension + "）へ落ち着きました。");
      }
    }
  }
  // === Character Events (Interactions, Personal Episodes, Unique Stories & Choices) ===
  const characterEventRates = {
    quiet: { name:"控えめ（標準）", cooldown:2, chance:0.45, maxDry:4 },
    often: { name:"多め", cooldown:1, chance:0.75, maxDry:2 },
    off:   { name:"オフ", cooldown:999, chance:0, maxDry:999 }
  };
  const characterEventKinds = {
    interaction:  { name:"町の交流", tag:"交流" },
    personal:     { name:"個人エピソード", tag:"個人" },
    unique_visit: { name:"特別な来訪の物語", tag:"来訪" },
    unique_story: { name:"固有エピソード", tag:"固有" }
  };
  const safeJobName = p => (p?.job && jobs[p.job]) ? jobName(p.job, p.sex) : "冒険者";
  const safeSpeciesName = p => (p?.species && species[p.species]) ? species[p.species].name : "冒険者";
  const safeTraitName = p => traits[p?.trait] || "慎重";
  function eventVoiceLine(person, template, vars = {}) {
    const tags = {
      マ: person?.master || "マスター",
      私: person?.pronoun || "私",
      仲間: vars.friend || "",
      断: person?.ending || tones[person?.tone] || tones.normal,
      名: person ? familiarName(person) : "",
      子: vars.child || "",
      技: vars.skill || "",
      職: safeJobName(person),
      迷宮: vars.dungeon || ""
    };
    return template.replace(/\{(マ|私|仲間|断|名|子|技|職|迷宮)\}/gu, (_, tag) => tags[tag]);
  }
  const traitPick = (p, map) => map[p.trait] || map.careful || Object.values(map)[0];
  function eventPerson(s, id) {
    if (!id) return null;
    return knownPerson(s, id) || s.registry.find(p => p.id === id) || s.children.find(p => p.id === id) || null;
  }
  function inTownRoster(s) {
    return s.roster.filter(p => !awayMember(s, p.id) && !isGarrisoned(s, p.id) && !p.departure);
  }
  function inTownRetired(s) {
    return s.alumni.filter(p => p.departure?.kind === "retired" && p.age < raceOf(p).lifespan);
  }
  function restoreCharacterEvents(s) {
    const ce = s.characterEvents ??= {};
    if (!Object.hasOwn(characterEventRates, ce.rate)) ce.rate = "quiet";
    if (!ce.active || typeof ce.active !== "object") ce.active = null;
    if (!Array.isArray(ce.queue)) ce.queue = [];
    if (!Array.isArray(ce.history)) ce.history = [];
    if (!ce.seen || typeof ce.seen !== "object") ce.seen = {};
    if (!Array.isArray(ce.rumors)) ce.rumors = [];
    if (!ce.visitBonus || typeof ce.visitBonus !== "object") ce.visitBonus = {};
    ce.lastWeek = Number.isInteger(ce.lastWeek) ? ce.lastWeek : 0;
    ce.nextId = Number.isInteger(ce.nextId) && ce.nextId > 0 ? ce.nextId : (ce.history.length + ce.queue.length + (ce.active ? 1 : 0) + 1);
  }
  function setCharacterEventRate(s, rate) {
    check(Object.hasOwn(characterEventRates, rate), "キャライベントの頻度設定を確認してください。");
    s.characterEvents.rate = rate;
  }
  function pendingCharEvents(ce) {
    return [...(ce.active ? [ce.active] : []), ...ce.queue];
  }
  function hasPendingTemplate(ce, templateId) {
    return pendingCharEvents(ce).some(e => e.templateId === templateId);
  }
  function skillArchetype(p) {
    const j = p.job;
    if (["healer","cleric","bishop","saint","savior","apothecary","alchemist","miko","druid","spirit_lord","spirit_king"].includes(j)) return "heal";
    if (["hunter","ranger","sniper","divineBow","thief","assassin","ninja","phantom","exorcist","shadow","magatsu"].includes(j)) return "scout";
    if (["mage","sage","greatSage","archmage","bard","minstrel","idol","dancer"].includes(j)) return "craft";
    return "martial";
  }
  const uniqueVisitDefs = {
    shusai: {
      title:"道場巡りの剣豪、木もれびの広場に立つ",
      teaser:"シュウサイが木刀を手に、ホールの前を行き交う冒険者の足運びを眺めている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"朝の広場で、白髪の剣士が静かに呼吸を整えながら冒険者たちの歩幅を見つめていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「お初にお目にかかる。諸国の道場を巡る剣豪、シュウサイと申す。この町の剣筋、少し見せていただいていたところでござる」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「実戦の香りがある隊ならば、拙者の剣も役に立つはず。貴殿がここのギルドマスターでござるな」" }
      ],
      choices: (p) => [
        { id:"respect", label:"「ぜひ一度、隊の剣筋を見てください」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ほう、物怖じせぬ目をしておる。討伐の武勲が揃った折には、喜んで話を聞こうでござる」" }],
          effects:{ visitBonus:{ shusai:8 }, rumor:"剣豪シュウサイが木もれびギルドの構えを気に入り、滞在を延ばしたそうだ。" } },
        { id:"tea", label:"「まずは旅の疲れを癒やしてください」", hint:"好印象（交渉評価＋5）・町の士気＋2",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「かたじけない。心遣いの行き届くギルドは、得てして腕も確かなものでござる」" }],
          effects:{ visitBonus:{ shusai:5 }, allInTownMorale:2 } }
      ]
    },
    yuria: {
      title:"白百合の盾を携えた姫騎士の訪れ",
      teaser:"ユーリアがホールの看板を見上げ、白百合の紋章をそっと拭っている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"陽光にきらめく白百合の盾を背に、凛とした立ち姿のエルフの騎士がギルドホールの戸を叩いた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「ごきげんよう、ギルドマスター様。わたくしはユーリア。領民を安心して託せる学び舎のようなギルドを探して旅をしておりますの」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「宿の灯りと町の方々の信頼が集まる場所なら、わたくしの盾もきっとお役に立てるはずですわ」" }
      ],
      choices: (p) => [
        { id:"pledge", label:"「町の誰もが安心して帰れる場所を目指しています」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「まあ、素敵な志ですわ。信用と宿が整いましたら、ぜひ正式にお話しさせてくださいませ」" }],
          effects:{ visitBonus:{ yuria:8 }, rumor:"白百合の姫騎士ユーリアが、この町の穏やかな暮らしぶりを称えていたという。" } },
        { id:"escort", label:"「町の宿や広場をご案内しましょう」", hint:"好印象（交渉評価＋5）・15Gの心づけ",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ありがとうございますわ。こちらは旅の茶葉のお礼ですの、皆さまで召し上がってくださいまし」" }],
          effects:{ visitBonus:{ yuria:5 }, gold:15 } }
      ]
    },
    riina: {
      title:"封じ札の退魔忍と森の気配",
      teaser:"リィナがホールの軒下で、森の方角へ向けてそっと札をかざしている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"音もなくホールの入口に現れた忍装束の女性が、懐から朱印の押された封じ札を取り出した。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「お邪魔します、退魔忍のリィナです。街道の祠を巡っていて、苔むす森の奥から微かな魔の揺らぎを感じ取りました」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「森の洞を踏破できるギルドであれば、この封じ札を預けられます。お話を伺ってもよろしいですか」" }
      ],
      choices: (p) => [
        { id:"share_map", label:"「森の洞の調査記録を共有しましょう」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「助かります。用意周到なギルドですね……契約の折には、私の足と札でお返しします」" }],
          effects:{ visitBonus:{ riina:8 }, rumor:"退魔忍リィナが街道の祠の異変を調べ、木もれびギルドに目を留めたらしい。" } },
        { id:"charm", label:"「祠の見回り、お気をつけて」", hint:"好印象（交渉評価＋5）・薬草＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ありがとうございます。道中で摘んだ清めの薬草です、お役に立ててください」" }],
          effects:{ visitBonus:{ riina:5 }, herb:1 } }
      ]
    },
    yukina: {
      title:"鈴の音と山の社の薬草かご",
      teaser:"ユキナが香り高い薬草の束を抱えてホールを訪れている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"涼やかな鈴の音が響き、山の社の巫女が薬草の詰まった籠を両手で抱えて入ってきた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「こんにちは、山の社から参りましたユキナです。この町には優しい方が多いと聞いて、摘みたての薬草をお持ちしました」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「錬金術師さんのお店が開いていれば、私の薬草もきっと旅の方々の助けになると思うのです」" }
      ],
      choices: (p) => [
        { id:"welcome", label:"「ぜひこの町の癒やし手になってほしい」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「まあ、嬉しいです……！　ご縁が結べたときは、鈴の祈りで皆さまをお守りしますね」" }],
          effects:{ visitBonus:{ yukina:8 }, rumor:"山の社の巫女ユキナが届けた薬草の香りが、ホールいっぱいに広がったそうだ。" } },
        { id:"herb_gift", label:"「立派な薬草ですね、ありがたく受け取ります」", hint:"好印象（交渉評価＋5）・薬草＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「はい、ぜひ使ってください。お怪我のある方がいらっしゃれば、いつでも声をかけてくださいね」" }],
          effects:{ visitBonus:{ yukina:5 }, herb:1 } }
      ]
    },
    jobava: {
      title:"広場を見据える覇王の視察",
      teaser:"ジョバヴァが腕を組み、町の城壁と街道の方角を鋭く見渡している。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"堂々たる体躯の男が広場の中央に立ち、四方の街道と防衛線を見渡していた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「ほう、貴様がここの頭領か。余はジョバヴァ。かつて数多の軍勢を率いた男だ」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「余が測るのは金貨の山ではない。襲撃を退け、町を守り抜く胆力があるかどうかだ」" }
      ],
      choices: (p) => [
        { id:"bold_reply", label:"「この町の守りは誰にも負けません」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「はっはっは！　良い啖呵だ。襲撃を跳ね返した暁には、余の号令を貸してやろう」" }],
          effects:{ visitBonus:{ jobava:8 }, rumor:"かつての覇王ジョバヴァが、この町の守備隊の気概に感心して笑ったらしい。" } },
        { id:"tactics", label:"「防衛の要所について助言をいただけますか」", hint:"好印象（交渉評価＋5）・鉱石＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「悪くない心がけだ。街道の要を押さえよ。道中で拾った良質な鉱石も置いていってやる」" }],
          effects:{ visitBonus:{ jobava:5 }, ore:1 } }
      ]
    },
    tanaka: {
      title:"付箋だらけの手帳と名刺交換",
      teaser:"タナカが丁寧に折りたたんだ名刺を差し出し、ホールの掲示板を眺めている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"きっちり身なりを整えた男性が、色とりどりの付箋が飛び出した手帳を小脇に抱えて頭を下げた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「初めまして、タナカと申します。これまで見積もりと契約交渉を専門に担当してまいりました」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「達成済みの依頼書を拝見できれば、御ギルドの成長性も見えてまいります。ぜひ一度ご面談を」" }
      ],
      choices: (p) => [
        { id:"ledger", label:"「直近の依頼帳簿をお見せします」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「おお、とても整理されていますね！　交渉役としてご一緒できる日を楽しみにしています」" }],
          effects:{ visitBonus:{ tanaka:8 }, rumor:"凄腕の交渉人タナカが、木もれびギルドの堅実な帳簿を絶賛していたそうだ。" } },
        { id:"coffee", label:"「まずは温かいお茶でも飲みながら話しましょう」", hint:"好印象（交渉評価＋5）・15Gの節約助言",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「恐れ入ります。あ、ちなみに備品のまとめ買いで少し経費が浮きそうですよ、メモを置いておきますね」" }],
          effects:{ visitBonus:{ tanaka:5 }, gold:15 } }
      ]
    },
    shiina: {
      title:"街角に響く即興ステージ",
      teaser:"シイナが広場の石畳でくるりと回り、町の住人たちに手を振っている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"広場から軽やかな歌声と手拍子が聞こえてきた。歌い終えたシイナが目を輝かせて駆け寄ってくる。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「わあ、あなたがマスターさん？　私、シイナ！　この町の空気、すっごく温かくて歌いやすいんだよ！」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「もっと笑顔がいっぱい集まる町になったら、私ここをホームステージにしちゃおうかな！」" }
      ],
      choices: (p) => [
        { id:"encore", label:"「広場をいつでもステージに使っていいよ」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「やったー！　約束だよ、マスターさん！　みんなの満足度が高まったら、とびきりの契約しようね！」" }],
          effects:{ visitBonus:{ shiina:8 }, rumor:"街角アイドルのシイナが「次はもっと大きなライブをやる！」と宣言していたそうだ。" } },
        { id:"cheer", label:"「さっきの歌、町のみんなも喜んでいたよ」", hint:"好印象（交渉評価＋5）・町の士気＋3",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「えへへ、ありがとう！　もう一曲おまけで歌っちゃうね！」" }],
          effects:{ visitBonus:{ shiina:5 }, allInTownMorale:3 } }
      ]
    },
    goto: {
      title:"木のおたまを提げた旅の料理人",
      teaser:"ゴトウがホールの裏口からかまどの匂いを確かめるように微笑んでいる。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"香辛料の袋と年季の入った木のおたまを腰に下げた男が、気さくに声をかけてきた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「おう、ここが木もれびギルドか。俺はゴトウ、旅の厨房を渡り歩いてきた料理人だ」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「宿屋か食堂のかまどが動いてるなら、遠征帰りの連中に腹いっぱい温かいもんを食わせてやりたいんだがな」" }
      ],
      choices: (p) => [
        { id:"kitchen", label:"「温かいまかない、仲間たちが一番喜ぶはずです」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「そうこなくっちゃな！　かまどの用意ができたら、いつでも声をかけてくれ」" }],
          effects:{ visitBonus:{ goto:8 }, rumor:"旅の料理人ゴトウの作るまかないスープは、一口で疲れが飛ぶと評判らしい。" } },
        { id:"taste", label:"「よろしければ旅の保存食のコツを教えてください」", hint:"好印象（交渉評価＋5）・薬草＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「いいぜ、香り草をひとつまみ足すだけで味が締まるんだ。ほら、余りの薬草も置いてくよ」" }],
          effects:{ visitBonus:{ goto:5 }, herb:1 } }
      ]
    },
    meniya: {
      title:"朱い扇の踊り子、帰還の足音を聴く",
      teaser:"メニーヤが朱い扇をひらりと広げ、町の門のほうを見つめている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"朱色の扇が風を切る柔らかな音とともに、旅の一座の踊り子が広場の縁に腰を下ろしていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「ねぇ、マスター。遠征から仲間が揃って帰ってくるときの足音って、すごくいいリズムをしてるの知ってる？」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「私、メニーヤ。無事に帰る仲間がいるギルドなら、私の舞もきっと息が合うと思うんだ」" }
      ],
      choices: (p) => [
        { id:"dance_circle", label:"「ぜひその舞で、帰ってくる仲間を迎えてほしい」", hint:"好印象（交渉評価＋8）・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ふふ、素敵な誘い方だね。みんなの足音が揃ったら、私もその輪に入るよ！」" }],
          effects:{ visitBonus:{ meniya:8 }, rumor:"朱い扇の踊り子メニーヤが、木もれびギルドの隊と息を合わせたがっているそうだ。" } },
        { id:"footwork", label:"「扇さばきの歩法、戦闘にも活きそうですね」", hint:"好印象（交渉評価＋5）・町の士気＋2",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「おっ、見る目があるね！　ちょっとしたステップのコツ、広場の皆にも見せてあげるよ」" }],
          effects:{ visitBonus:{ meniya:5 }, allInTownMorale:2 } }
      ]
    }
  };
  const uniqueStoryDefs = {
    shusai: {
      title:"朝霧の素振りと剣豪の教え",
      teaser:"夜明けの広場で、シュウサイが静かに木刀を振っている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"朝霧が残る広場に、シュウサイの木刀が風を切る鋭い音が響いていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「おお、マスター殿。早起きでござるな。この町の朝は空気が澄んでおり、剣の冴えが違うでござる」" },
        ...(partner ? [{ speakerId:partner.id, speakerName:familiarName(partner), text:eventVoiceLine(partner, "「すごい迫力{断}……{私}もその足運び、少し見習いたいところ{断}」") }] : [])
      ],
      choices: (p, partner) => [
        { id:"lesson", label:partner ? familiarName(partner)+"にも稽古をつけてもらう" : "若手向けの稽古をお願いする", hint:"士気上昇" + (partner ? "・好感度＋6" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「うむ、喜んで引き受けよう。まずは腰を据え、一歩目を急がぬことからでござる！」" }],
          effects:{ morale:{ [p.id]:5, ...(partner ? { [partner.id]:4 } : {}) }, affinity:partner ? [[p.id, partner.id, 6]] : [], career:{ [p.id]:"朝霧の広場で仲間に剣の足運びを指南した。" } } },
        { id:"watch", label:"「その構え、じっくり見届けさせてください」", hint:"シュウサイの士気＋6・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「見取り稽古とは通でござるな。ならば渾身の一閃をお目にかけよう！」" }],
          effects:{ morale:{ [p.id]:6 }, rumor:"夜明けの広場でシュウサイが披露した一閃に、早起きの町人たちが息を呑んだそうだ。", career:{ [p.id]:"朝の広場で渾身の型を披露した。" } } }
      ]
    },
    yuria: {
      title:"白百合の盾と故郷からの手紙",
      teaser:"ユーリアがホールの窓辺で、白百合の紋章を丁寧に磨いている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"柔らかな午後の日差しの中、ユーリアが故郷から届いた封書を机に置き、盾の手入れをしていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「マスター様、少しよろしいでしょうか。故郷の領民から『元気にしているか』と便りが届きましたの」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「この町での日々を書き送りたいのですが……わたくし、少し胸がいっぱいになってしまって」" }
      ],
      choices: (p, partner) => [
        { id:"write_together", label:"「この町での活躍を誇って書いていいですよ」", hint:"ユーリアの士気＋6" + (partner ? "・好感度＋5" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ありがとうございますわ。頼もしい皆さまと巡り会えたこと、しっかり書き添えますわね」" }],
          effects:{ morale:{ [p.id]:6 }, affinity:partner ? [[p.id, partner.id, 5]] : [], career:{ [p.id]:"故郷の領民へ、木もれびギルドでの日々を綴った返書を送った。" } } },
        { id:"tea_party", label:"「故郷の茶菓子で、仲間と一息つきましょう」", hint:"町の士気＋3・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「まあ、素敵ですわ！　同封されていた焼き菓子を皆さまで分けましょう」" }],
          effects:{ morale:{ [p.id]:4 }, allInTownMorale:2, rumor:"ユーリアの故郷の焼き菓子がホールで振る舞われ、穏やかなお茶会になったそうだ。", career:{ [p.id]:"故郷の焼き菓子を仲間と分け合い、英気を養った。" } } }
      ]
    },
    riina: {
      title:"夕暮れの祠と封じ札の見回り",
      teaser:"リィナが町外れの古い祠に新しい札を貼る準備をしている。",
      lines: (p) => [
        { speakerId:null, speakerName:"ナレーション", text:"夕暮れの街道脇で、リィナが古い小さな祠に新しい封じ札を整えていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「マスター、お疲れさまです。町の外周の祠をひと通り見回っていたところです」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「今は静かですが、結界は日々の手入れが肝心ですので。あと一か所だけ確認して戻りますね」" }
      ],
      choices: (p) => [
        { id:"accompany", label:"「最後の一か所、一緒に見回ろう」", hint:"リィナの士気＋5・薬草＋1・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「お気遣いありがとうございます。道端で清浄な薬草も見つかりました、倉庫へ入れておきますね」" }],
          effects:{ morale:{ [p.id]:5 }, herb:1, rumor:"リィナの見回りのおかげで、町外れの祠の周りが清々しく保たれているらしい。", career:{ [p.id]:"マスターとともに町外れの祠を見回り、封じ札を新たにした。" } } },
        { id:"rest", label:"「見回りはここまでにして、今夜はゆっくり休んで」", hint:"リィナの士気＋7",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「……ふふ、見抜かれましたか。ではお言葉に甘えて、今夜は温かいお茶をいただきます」" }],
          effects:{ morale:{ [p.id]:7 }, career:{ [p.id]:"見回りの合間に息抜きを勧められ、英気を養った。" } } }
      ]
    },
    yukina: {
      title:"鈴の音と薬草の煎じ鍋",
      teaser:"ユキナがホールの片隅で、山の薬草を丁寧に煎じている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"心地よい薬草の湯気と、時折ちりんと鳴る鈴の音がホールに広がっている。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「マスター、山の社に伝わる疲れ取りの煎じ茶を作ってみました。少し苦いですけれど、よく効くのです」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「今ここで皆さんにお配りしましょうか、それとも遠征用の薬草として分けておきましょうか」" }
      ],
      choices: (p, partner) => [
        { id:"serve_all", label:"「町にいるみんなに一杯ずつ配ろう」", hint:"町にいる全員の士気＋3" + (partner ? "・好感度＋5" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「はい、喜んで！　皆さんに笑顔が戻ると、私まで嬉しくなってしまいます」" }],
          effects:{ allInTownMorale:3, morale:{ [p.id]:3 }, affinity:partner ? [[p.id, partner.id, 5]] : [], career:{ [p.id]:"山の社ゆかりの煎じ茶をホールの仲間に振る舞った。" } } },
        { id:"stock_herb", label:"「遠征用の薬草として備えておこう」", hint:"薬草＋1・ユキナの士気＋5",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「かしこまりました。乾燥させて小袋にまとめておきますね。きっと次の探索で役立ちます」" }],
          effects:{ herb:1, morale:{ [p.id]:5 }, career:{ [p.id]:"遠征用の薬草を丁寧に調合して倉庫へ納めた。" } } }
      ]
    },
    jobava: {
      title:"覇王の古地図と作戦談義",
      teaser:"ジョバヴァが大きなテーブルいっぱいに古い戦場地図を広げている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"ホールの長机に、使い込まれた羊皮紙の地図が広げられ、ジョバヴァが駒を並べていた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「来たか、マスター。退屈しのぎにこの周辺の地形を駒で組んでみたところだ」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「小規模な隊でも、陣形と引き際さえ押さえれば大軍を翻弄できる。少し付き合え」" }
      ],
      choices: (p, partner) => [
        { id:"debate", label:partner ? familiarName(partner)+"も呼んで作戦談義をする" : "前線の押し引きを詳しく聞く", hint:"士気上昇" + (partner ? "・好感度＋6" : "") + "・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「良い議論だった！　やはり志ある者たちと盤面を囲むのは痛快だな！」" }],
          effects:{ morale:{ [p.id]:5, ...(partner ? { [partner.id]:4 } : {}) }, affinity:partner ? [[p.id, partner.id, 6]] : [], rumor:"覇王ジョバヴァの即席作戦会議が盛り上がり、冒険者たちの士気が上がったそうだ。", career:{ [p.id]:"ホールの机で古地図を広げ、仲間と作戦談義を交わした。" } } },
        { id:"praise_home", label:"「今は戦場より、この町の暮らしが似合っていますね」", hint:"ジョバヴァの士気＋6・鉱石＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ふっ……余に向かって言うようになったな。だが、悪くない。土産に掘り出し物の鉱石をくれてやろう」" }],
          effects:{ morale:{ [p.id]:6 }, ore:1, career:{ [p.id]:"戦場の記憶を語りつつ、木もれびの町の穏やかさを認めた。" } } }
      ]
    },
    tanaka: {
      title:"付箋だらけの収支見直しメモ",
      teaser:"タナカがホールの片隅で、補給品の相場表を熱心に照らし合わせている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"机の上にずらりと並んだ領収書を前に、タナカが眼鏡を押し上げて微笑んだ。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「マスター、お疲れさまです。先月分の備品発注を見直したところ、仕入れの重複を少し見つけまして」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「今なら取引先に掛け合って端数を取り戻せますよ。いかがいたしましょう」" }
      ],
      choices: (p, partner) => [
        { id:"reclaim", label:"「さすがタナカさん、ぜひ調整をお願い！」", hint:"資金＋25G・タナカの士気＋5",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「お任せください！　交渉の成果として25Gを金庫へ戻しておきました。数字が合うと気持ちいいですね」" }],
          effects:{ gold:25, morale:{ [p.id]:5 }, career:{ [p.id]:"備品発注の見直し交渉でギルドの経費を節減した。" } } },
        { id:"break", label:"「帳簿は十分だから、今日はお茶にしよう」", hint:"タナカの士気＋6" + (partner ? "・好感度＋5" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「おや、定時上がりのお気遣いですか！　ありがたいです、では喜んでご一緒します」" }],
          effects:{ morale:{ [p.id]:6, ...(partner ? { [partner.id]:3 } : {}) }, affinity:partner ? [[p.id, partner.id, 5]] : [], career:{ [p.id]:"帳簿整理の合間に仲間と定時のお茶会を楽しんだ。" } } }
      ]
    },
    shiina: {
      title:"夕暮れの広場ミニライブ相談",
      teaser:"シイナが譜面をぱらぱらめくりながら、嬉しそうに駆け寄ってくる。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"夕焼け色に染まりはじめた広場で、シイナが手書きのセットリストを見せてくれた。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「ねえねえマスター！　今夜、広場の灯りの下でちっちゃなライブやろうと思うんだけど、どっちの曲がいいかな？」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「元気が出る応援ソングか、遠征の疲れを癒やすバラードか……マスターが決めて！」" }
      ],
      choices: (p, partner) => [
        { id:"upbeat", label:"「みんなで手拍子できる応援ソングにしよう！」", hint:"町にいる全員の士気＋3・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「了解っ！　よ〜し、広場じゅうが笑顔になるくらい全力で歌ってくるね！」" }],
          effects:{ allInTownMorale:3, morale:{ [p.id]:4 }, rumor:"夕暮れの広場でシイナの応援ソングが響き、町じゅうが手拍子に包まれたそうだ。", career:{ [p.id]:"夕暮れの広場で応援ソングを披露し、町を沸かせた。" } } },
        { id:"ballad", label:"「ゆったり聴ける優しいバラードがいいな」", hint:"シイナの士気＋6" + (partner ? "・好感度＋5" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「ふふ、それも素敵だね。みんなが明日に向けてほっとできる歌、心を込めて届けるよ」" }],
          effects:{ morale:{ [p.id]:6, ...(partner ? { [partner.id]:3 } : {}) }, affinity:partner ? [[p.id, partner.id, 5]] : [], career:{ [p.id]:"夕暮れの広場で優しいバラードを歌い、仲間の疲れを癒やした。" } } }
      ]
    },
    goto: {
      title:"新作まかないスープの試食会",
      teaser:"ゴトウが湯気の立つ小鍋を手に、味見役を探している。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"かまどの方から香ばしい匂いが漂い、ゴトウが木のスプーンを二つ差し出した。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「おうマスター、ちょうどいいところに来た！　今度のまかない用に新作スープを二つ試作したんだ」" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「香草たっぷりのスタミナ鍋と、ほっとする野菜のポタージュ……次の定番はどっちがいいと思う？」" }
      ],
      choices: (p, partner) => [
        { id:"stamina", label:"「香草たっぷりのスタミナ鍋！」", hint:"ゴトウの士気＋5・薬草＋1",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「よし、決まりだ！　余った香り草は遠征用に束ねといたから、持ってってくれよな」" }],
          effects:{ morale:{ [p.id]:5 }, herb:1, career:{ [p.id]:"新作の香草スタミナ鍋をギルドの定番まかないに加えた。" } } },
        { id:"potage", label:"「ほっとする野菜のポタージュ！」", hint:"士気上昇" + (partner ? "・好感度＋6" : "") + "・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「へへ、優しい味が一番染みるもんな。さっそく今夜のまかないでたっぷり仕込むぜ！」" }],
          effects:{ morale:{ [p.id]:5, ...(partner ? { [partner.id]:4 } : {}) }, affinity:partner ? [[p.id, partner.id, 6]] : [], rumor:"ゴトウの新作ポタージュが「帰還後のご褒美」として冒険者たちの間で話題になっている。", career:{ [p.id]:"新作の野菜ポタージュを仲間たちに振る舞った。" } } }
      ]
    },
    meniya: {
      title:"朱い扇のステップ稽古",
      teaser:"メニーヤが広場の隅で軽やかに舞い、仲間に手招きしている。",
      lines: (p, partner) => [
        { speakerId:null, speakerName:"ナレーション", text:"朱い扇がくるりと弧を描き、メニーヤが楽しそうにリズムを刻んでいる。" },
        { speakerId:p.id, speakerName:familiarName(p), text:"「あ、マスター！　ちょうどステップの稽古をしてたの。この足さばき、魔物の攻撃をかわすコツにもなるんだよ」" },
        ...(partner ? [{ speakerId:partner.id, speakerName:familiarName(partner), text:eventVoiceLine(partner, "「軽やかな動き{断}。{私}にも真似できるか気になる{断}」") }] : [])
      ],
      choices: (p, partner) => [
        { id:"join_dance", label:partner ? familiarName(partner)+"と一緒にステップを試す" : "輪に加わってリズムを合わせる", hint:"士気上昇" + (partner ? "・好感度＋6" : ""),
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「そうそう、いいリズム！　息が合ってくると、戦うときも背中を預けやすくなるんだよね！」" }],
          effects:{ morale:{ [p.id]:5, ...(partner ? { [partner.id]:4 } : {}) }, affinity:partner ? [[p.id, partner.id, 6]] : [], career:{ [p.id]:"広場で仲間と扇の舞のステップを合わせ、息を深めた。" } } },
        { id:"applaud", label:"「見事な舞だ、広場の観客と一緒に拍手を送る」", hint:"資金＋20G・噂を記録",
          reply:[{ speakerId:p.id, speakerName:familiarName(p), text:"「わっ、見物客の人たちがおひねりをくれたよ！　ギルドのお茶代にしちゃおうか！」" }],
          effects:{ gold:20, morale:{ [p.id]:4 }, rumor:"メニーヤの鮮やかな扇舞が広場の人々を魅了し、温かな拍手が湧き起こったそうだ。", career:{ [p.id]:"広場で扇舞を披露し、町の人々から喝采を浴びた。" } } }
      ]
    }
  };
  function buildInteractionEvent(s, templateId, a, b) {
    const na = familiarName(a), nb = familiarName(b);
    if (templateId === "inter_pacing_clash") {
      const aLine = traitPick(a, {
        bold: "「{仲間}、次の遠征はどんどん奥へ踏み込むのが一番{断}！ 勢いが大事{断}」",
        kind: "「{仲間}、無理のない歩調で進むのが安心{断}。みんな一緒が一番{断}」",
        shy: "「あ、あの{仲間}……{私}は慎重な道順のほうが安心{断}」",
        careful: "「{仲間}、先の見通しを立ててから進むのが定石{断}。油断は禁物{断}」"
      });
      const bLine = traitPick(b, {
        bold: "「それはそうだけど、{私}は好機を逃したくない気分{断}！」",
        kind: "「わかるけど、{私}は傷つく人が出ない段取りが優先{断}」",
        shy: "「うぅ、{仲間}の意見もわかるけど……{私}、ちょっとドキドキ{断}」",
        careful: "「勢いだけでは危うい場面も多いもの。{私}は安全策に一票{断}」"
      });
      return {
        templateId, kind:"interaction", subtype:"spat",
        title:"先を急ぐ足、確かめる足",
        teaser:na+"と"+nb+"が、次の遠征の進み方をめぐって小さな口論をしている。",
        context:na+"（"+safeTraitName(a)+"） × "+nb+"（"+safeTraitName(b)+"）",
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"ホールの地図卓の前で、"+na+"と"+nb+"が身振り手振りを交えて意見をぶつけ合っていた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, aLine, { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, bLine, { friend:na }) }
        ],
        choices:[
          { id:"balance", label:"「二人の長所を合わせれば最強の隊だよ」", hint:"好感度＋6・二人の士気＋3",
            reply:[
              { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「……{マ}がそう言うなら、{仲間}の意見も聞いてみるつもり{断}」", { friend:nb }) },
              { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「ふふ、{私}も{仲間}の頼もしさは認めているところ{断}」", { friend:na }) }
            ],
            effects:{ affinity:[[a.id, b.id, 6]], morale:{ [a.id]:3, [b.id]:3 } } },
          { id:"back_a", label:"「今回は"+na+"の考えを採ってみよう」", hint:na+"の士気＋5・好感度＋3",
            reply:[
              { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「やった！ {マ}、期待に応えてみせるつもり{断}」", { friend:nb }) },
              { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「了解。じゃあ{私}は{仲間}のフォロー役{断}」", { friend:na }) }
            ],
            effects:{ affinity:[[a.id, b.id, 3]], morale:{ [a.id]:5, [b.id]:1 } } },
          { id:"treat", label:"「議論の続きはお茶を飲みながらにしよう」", hint:"二人の士気＋4・好感度＋4・噂を記録",
            reply:[
              { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「あはは、たしかに喉が渇いたところ{断}。{仲間}、席を取っておく{断}」", { friend:na }) }
            ],
            effects:{ affinity:[[a.id, b.id, 4]], morale:{ [a.id]:4, [b.id]:4 }, rumor:na+"と"+nb+"は意見がぶつかっても最後はお茶で笑い合う、いいコンビらしい。" } }
        ]
      };
    }
    if (templateId === "inter_gear_help") {
      const aLine = traitPick(a, {
        bold: "「おっ{仲間}、留め具が緩んでるぞ！ {私}がさっと締め直してやる番{断}」",
        kind: "「{仲間}、肩当ての紐が少しほつれてるよ。今のうちに直しておこうね、{私}の得意分野{断}」",
        shy: "「あ、あの{仲間}……装備の金具、少し外れかけてて……よかったら{私}に手伝わせてほしい気持ち{断}」",
        careful: "「{仲間}、そのままでは戦闘中に緩む恐れあり。{私}が予備の革紐で補強する段取り{断}」"
      });
      const bLine = traitPick(b, {
        bold: "「おお、助かる！ 気づかなかったのは{私}の不覚{断}」",
        kind: "「ありがとう{仲間}。気にかけてもらえて本当に心強い{断}」",
        shy: "「わっ、気づいてくれたんだ……{仲間}、ほんとうにありがとう{断}」",
        careful: "「点検の目を増やしてもらえて感謝。これで次の出撃も万全{断}」"
      });
      return {
        templateId, kind:"interaction", subtype:"help",
        title:"出発前の道具直し",
        teaser:na+"が"+nb+"の装備のほつれに気づき、軒先で手入れを手伝っている。",
        context:"町の助け合い ・ 好感度 "+affinity(s, a.id, b.id),
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"ギルドホールの軒先で、"+na+"と"+nb+"が並んで武具の留め具を点検していた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, aLine, { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, bLine, { friend:na }) }
        ],
        choices:[
          { id:"praise", label:"「いい支え合いだな、と声をかける」", hint:"好感度＋6・二人の士気＋3",
            reply:[{ speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「{マ}、仲間どうし助け合うのがこのギルドの流儀{断}」") }],
            effects:{ affinity:[[a.id, b.id, 6]], morale:{ [a.id]:3, [b.id]:3 } } },
          { id:"oil", label:"「手入れ用の油と布を差し入れる」", hint:"二人の士気＋4・好感度＋4",
            reply:[{ speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「わあ、新品みたいにぴかぴか{断}！ {マ}、ありがとう{断}」") }],
            effects:{ affinity:[[a.id, b.id, 4]], morale:{ [a.id]:4, [b.id]:4 } } }
        ]
      };
    }
    if (templateId === "inter_tavern_rumor") {
      const hasInnOrTavern = hasInn(s) || hasWorkingShop(s, "kitchen") || Object.values(s.town.plots).includes("tavern");
      const openDungeonId = Object.keys(dungeons).filter(id => dungeonOpen(s, id)).at(-1) || "moss";
      const dName = getDungeon(s, openDungeonId)?.name || "苔むす森の洞";
      const rumorLine = hasInnOrTavern
        ? "「広場の店の焼きたてパン、夕方に行くとおまけが付くって噂{断}。それに"+dName+"の奥に珍しい光を見た旅人がいる話{断}」"
        : "「さっき広場を通った行商人が、"+dName+"のあたりで珍しい魔物の足跡を見たって言ってた話{断}」";
      const rumorText = hasInnOrTavern
        ? na+"と"+nb+"が広場で仕入れた噂：夕方のお店のおまけと、"+dName+"の奥の不思議な光の話。"
        : na+"と"+nb+"が広場で仕入れた噂："+dName+"周辺で珍しい足跡を見かけた行商人の話。";
      return {
        templateId, kind:"interaction", subtype:"rumor",
        title:"広場のベンチで聞いた噂",
        teaser:na+"と"+nb+"が広場の木陰で、町に流れてきた小さな噂話を交換している。",
        context:"町角の噂話",
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"風通しのいい広場のベンチで、"+na+"と"+nb+"が楽しそうに声をひそめていた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, rumorLine, { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, traitPick(b, {
            bold:"「おおっ、そいつは面白そうな話{断}！ 次に行くときの楽しみ{断}」",
            kind:"「へえ、町がにぎやかになるのは嬉しいこと{断}。{マ}にも知らせておこう」",
            shy:"「ふしぎな話……でも{仲間}と一緒なら、少しだけ気になる気分{断}」",
            careful:"「噂は話半分に聞くのが鉄則。でも記録しておく価値はある話{断}」"
          }), { friend:na }) }
        ],
        choices:[
          { id:"note", label:"「掲示板の片隅に噂メモを残しておこう」", hint:"噂を記録・好感度＋4・士気＋2",
            reply:[{ speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「さすが{マ}、聞き耳が早い{断}！ また面白い話があったら報告するつもり{断}」") }],
            effects:{ affinity:[[a.id, b.id, 4]], morale:{ [a.id]:2, [b.id]:2 }, rumor:rumorText } },
          { id:"chat", label:"「自分も輪に入って詳しく聞き返す」", hint:"噂を記録・二人の士気＋4・好感度＋3",
            reply:[{ speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「{マ}も交ざってくれると、なんだか楽しい時間{断}」") }],
            effects:{ affinity:[[a.id, b.id, 3]], morale:{ [a.id]:4, [b.id]:4 }, rumor:rumorText } }
        ]
      };
    }
    if (templateId === "inter_lunch_spat") {
      return {
        templateId, kind:"interaction", subtype:"spat",
        title:"最後の焼きパンをめぐって",
        teaser:"ホールの食卓で、残った最後の焼きパンを前に"+na+"と"+nb+"がにらめっこしている。",
        context:"ギルドの小さな小競り合い",
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"昼下がりのホール。かごの中に残った最後のくるみパンを前に、"+na+"と"+nb+"の手が同時に伸びた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, traitPick(a, {
            bold:"「待った{仲間}！ 今朝の稽古で一番お腹が空いてるのは{私}{断}！」",
            kind:"「あ、{仲間}も狙ってた？ でも……ちょっとだけ{私}も食べたい気分{断}」",
            shy:"「あ、あの……{私}、さっきからこのパンが気になってて……でも{仲間}が先なら……」",
            careful:"「{仲間}、先着順の原則に従えば{私}のほうが半歩ほど早い計算{断}」"
          }), { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, traitPick(b, {
            bold:"「いやいや、{私}だって朝から働きづめ{断}！ ここは勝負{断}！」",
            kind:"「ふふ、そんなに美味しそうだものね。どう分けるか相談しよっか、{仲間}」",
            shy:"「わわっ、取り合いになるのは恥ずかしいところ{断}……」",
            careful:"「なるほど、では公平な分配案を考えるのが先決{断}」"
          }), { friend:na }) }
        ],
        choices:[
          { id:"split", label:"「きれいに半分こにしよう」", hint:"好感度＋6・二人の士気＋3",
            reply:[{ speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「うん、{仲間}と分け合うほうがずっと美味しいもの{断}！」", { friend:nb }) }],
            effects:{ affinity:[[a.id, b.id, 6]], morale:{ [a.id]:3, [b.id]:3 } } },
          { id:"jam", label:"「戸棚の果実ジャムと紅茶も出してくるよ」", hint:"二人の士気＋5・好感度＋4",
            reply:[{ speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「わあ、急に贅沢なおやつタイム{断}！ {マ}、ごちそうさま{断}」") }],
            effects:{ affinity:[[a.id, b.id, 4]], morale:{ [a.id]:5, [b.id]:5 } } }
        ]
      };
    }
    if (templateId === "inter_quiet_tea") {
      return {
        templateId, kind:"interaction", subtype:"banter",
        title:"夕暮れのひと休み",
        teaser:na+"と"+nb+"が広場の夕焼けを眺めながら、穏やかに言葉を交わしている。",
        context:"日常のひとコマ（見届けイベント）",
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"日が傾き、広場に街灯が灯りはじめたころ。"+na+"と"+nb+"が並んで温かい湯飲みに手を添えていた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, traitPick(a, {
            bold:"「こうして見ると、この町もずいぶんにぎやかになった感じ{断}！ {仲間}、明日も気合十分{断}」",
            kind:"「夕焼けがきれいね、{仲間}。みんなが無事に帰ってこられる町って、やっぱり素敵{断}」",
            shy:"「風が涼しくて気持ちいい……{仲間}とこうして座ってると、なんだか安心{断}」",
            careful:"「明日の天気は良さそう。{仲間}、今夜はしっかり休んで備えるのが上策{断}」"
          }), { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「うん。また明日もよろしくね、{仲間}。この町の夕暮れ、{私}も好き{断}」", { friend:na }) }
        ],
        choices:[],
        ackReply:{
          text:"穏やかな夕暮れの語らいをそっと見届けた。",
          effects:{ affinity:[[a.id, b.id, 3]], morale:{ [a.id]:2, [b.id]:2 } }
        }
      };
    }
    if (templateId === "inter_close_bond") {
      const score = affinity(s, a.id, b.id);
      return {
        templateId, kind:"interaction", subtype:"bond",
        title:"言葉がなくても通じる間合い",
        teaser:"親しい"+na+"と"+nb+"が、息ぴったりの動きで荷造りを終えて笑い合っている。",
        context:"好感度 "+score+" ・ 親しい相棒",
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"言葉も交わさぬまま、"+na+"が差し出したロープを"+nb+"が流れるように結び終えた。" },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「ははっ、{仲間}とはもう言わなくても呼吸が合う感じ{断}」", { friend:nb }) },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「{私}も{仲間}が隣にいると、不思議と背中が軽くなる気分{断}」", { friend:na }) }
        ],
        choices:[
          { id:"cheer", label:"「本当に頼もしい相棒どうしになったな」", hint:"好感度＋6・二人の士気＋4・履歴に記録",
            reply:[{ speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「{マ}にそう言われると照れくさいけど……これからも二人で支え合うつもり{断}」") }],
            effects:{ affinity:[[a.id, b.id, 6]], morale:{ [a.id]:4, [b.id]:4 }, career:{ [a.id]:nb+"との息の合った連携をギルドで称えられた。", [b.id]:na+"との息の合った連携をギルドで称えられた。" } } },
          { id:"tea", label:"「二人分の香り茶を淹れて労う」", hint:"好感度＋8・二人の士気＋3",
            reply:[{ speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「わあ、いい香り！ {仲間}、ゆっくりいただこう」", { friend:na }) }],
            effects:{ affinity:[[a.id, b.id, 8]], morale:{ [a.id]:3, [b.id]:3 } } }
        ]
      };
    }
    if (templateId === "inter_retired_chat") {
      // a = active roster member, b = retired resident
      return {
        templateId, kind:"interaction", subtype:"banter",
        title:"先輩冒険者との思い出話",
        teaser:"引退して町に残った"+nb+"が、"+na+"に昔の遠征の話を聞かせている。",
        context:"世代をつなぐ交流 ・ 引退した"+nb,
        actors:[a.id, b.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"広場のベンチで、引退した"+nb+"が現役の"+na+"に懐かしそうに昔話を語っていた。" },
          { speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「昔は{私}もあの森でずいぶん冷や汗をかいたもの{断}。でも仲間がいれば乗り越えられるもの{断}」", { friend:na }) },
          { speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「{仲間}の経験談、すごく勉強になる話{断}。{私}も負けないように頑張るつもり{断}」", { friend:nb }) }
        ],
        choices:[
          { id:"listen", label:"「先輩の知恵、これからもぜひ聞かせてください」", hint:"好感度＋6・"+na+"の士気＋5・噂を記録",
            reply:[{ speakerId:b.id, speakerName:nb, text:eventVoiceLine(b, "「ははっ、いつでも話し相手になるつもり{断}。町のことも見守っているから安心{断}」") }],
            effects:{ affinity:[[a.id, b.id, 6]], morale:{ [a.id]:5, [b.id]:3 }, rumor:"引退した"+nb+"の昔話に、現役の"+na+"が目を輝かせて聞き入っていたそうだ。" } },
          { id:"thank", label:"「いつも町を温かく見守ってくれてありがとう」", hint:"二人の士気＋4・好感度＋4",
            reply:[{ speakerId:a.id, speakerName:na, text:eventVoiceLine(a, "「先輩が待っててくれる町だと思うと、遠征も心強い{断}」") }],
            effects:{ affinity:[[a.id, b.id, 4]], morale:{ [a.id]:4, [b.id]:4 } } }
        ]
      };
    }
    return null;
  }
  function buildPersonalEvent(s, templateId, p, extra = {}) {
    const name = familiarName(p);
    const firstSkill = p.skills?.[0] ? abilities[p.skills[0]]?.name || "基本の技" : "基本の技";
    const depth = deepest(p);
    if (templateId === "pers_worry_consult") {
      const worryLine = traitPick(p, {
        bold: "「{マ}、ちょっといいかな。普段は強気だけど……たまに{私}の勢いだけで突っ走ってないか、少し不安な気分{断}」",
        kind: "「{マ}、少し相談。みんなを守りたいのに、{私}の力が足りなかったらどうしようって考えちゃうことがあるの。ちょっと弱気{断}」",
        shy: "「あ、あの{マ}……{私}、ちゃんとみんなの役に立ててるかなって、ときどき心配{断}……」",
        careful: "「{マ}、少しお時間を。次の遠征の備えを考えるほど、{私}の見落としがないか気がかりな心境{断}」"
      });
      return {
        templateId, kind:"personal", subtype:"worry",
        title:name+"の小さな相談",
        teaser:name+"が少し迷った様子で、ギルドマスターに話しかけてきた。",
        context:name+"（"+safeJobName(p)+"・Lv."+(p.level ?? 1)+"）の悩み相談",
        actors:[p.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"静かなホールの執務机のそばで、"+name+"がそっと足を止めた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, worryLine) }
        ],
        choices:[
          { id:"encourage", label:"「君の持ち味を誰より頼りにしているよ」", hint:name+"の士気＋7・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「……ありがとう、{マ}。その一言で肩の荷がふっと軽くなった気分{断}！」") }],
            effects:{ morale:{ [p.id]:7 }, career:{ [p.id]:"迷いをマスターに打ち明け、自分の持ち味を信じて前を向いた。" } } },
          { id:"practical", label:"「装備と戦術を一緒に見直して備えよう」", hint:name+"の士気＋5・薬草＋1",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「うん、手順を確かめると落ち着くもの{断}。あ、荷物の整理で予備の薬草も見つかったよ！」") }],
            effects:{ morale:{ [p.id]:5 }, herb:1 } },
          { id:"rest", label:"「焦らなくていい、今日は少し息抜きしよう」", hint:name+"の士気＋6・噂を記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「ふふ、{マ}は優しいね。じゃあ広場を少し散歩して気分転換の予定{断}」") }],
            effects:{ morale:{ [p.id]:6 }, rumor:name+"は息抜きの散歩のあと、晴れやかな表情でホールに戻ってきたそうだ。" } }
        ]
      };
    }
    if (templateId === "pers_goal_ambition") {
      const targetText = depth > 0 ? "第"+(depth+1)+"層のさらに奥" : "まだ見ぬ森の奥";
      return {
        templateId, kind:"personal", subtype:"goal",
        title:name+"の新しい目標",
        teaser:name+"が目を輝かせて、これから目指したい目標を語ってくれた。",
        context:name+"の目標 ・ 得意技「"+firstSkill+"」",
        actors:[p.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"鍛錬を終えた"+name+"が、汗を拭きながら晴れやかな表情で近づいてきた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「{マ}！ {私}、次の目標を決めたところ{断}。『{技}』の精度を磨いて、"+targetText+"まで胸を張って歩けるようになりたい気持ち{断}」", { skill:firstSkill }) }
        ],
        choices:[
          { id:"support", label:"「素晴らしい目標だ、ギルド全体で応援するよ」", hint:name+"の士気＋6・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「よしっ、気合が入った！ {マ}に成長を見せられるよう頑張るつもり{断}」") }],
            effects:{ morale:{ [p.id]:6 }, career:{ [p.id]:"「"+firstSkill+"」を磨き、"+targetText+"を目指す目標を誓った。" } } },
          { id:"steady", label:"「焦らず一歩ずつ積み上げていこう」", hint:name+"の士気＋4・鉱石＋1",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「はい、着実が一番{断}。さっき練習のついでに拾った鉱石も倉庫へ入れておく予定{断}」") }],
            effects:{ morale:{ [p.id]:4 }, ore:1 } }
        ]
      };
    }
    if (templateId === "pers_skill_shine") {
      const arch = skillArchetype(p);
      const sceneMap = {
        heal:  { narr:"広場で転んで膝を擦りむいた町の子どもを、"+name+"が手際よく手当てしていた。", line:"「ほら、もう痛くないよ。{職}の腕が役立って嬉しい気持ち{断}」", rumor:name+"が町の子どもを優しく手当てし、保護者から感謝されたそうだ。" },
        scout: { narr:"道端に落ちていた小さな銀の指輪を、"+name+"が鋭い観察眼ですぐに見つけ出した。", line:"「ちょっとした痕跡を見逃さないのが{職}の持ち味{断}。持ち主も喜んでくれて安心{断}」", rumor:name+"が落とし物をあっという間に見つけ出し、町の評判になったそうだ。" },
        craft: { narr:"夕暮れの広場で、"+name+"が特技を披露すると、周囲に柔らかな笑顔の輪が広がった。", line:"「みんなが笑顔になってくれると、{私}のほうまで元気が出るもの{断}」", rumor:name+"のちょっとした特技披露に、広場の住人たちが拍手を送っていたそうだ。" },
        martial:{ narr:"荷車の車輪がぬかるみにはまった商人を、"+name+"が軽々と力を貸して引き上げた。", line:"「このくらいお安い御用！ 日頃の鍛錬の成果{断}」", rumor:name+"が商人の荷車を軽々と助け上げ、お礼の品を受け取ったそうだ。" }
      }[arch];
      return {
        templateId, kind:"personal", subtype:"skill",
        title:"町角で光る"+name+"の特技",
        teaser:name+"が町の困りごとを得意分野でさっと解決したようだ。",
        context:"特技の発揮 ・ "+safeJobName(p),
        actors:[p.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:sceneMap.narr },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, sceneMap.line) }
        ],
        choices:[
          { id:"accept_tip", label:"「町からの謝礼、ありがたく受け取ろう」", hint:"資金＋20G・"+name+"の士気＋4・噂を記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「ギルドの足しになるなら何より{断}！ また困ってる人がいたら手を貸すつもり{断}」") }],
            effects:{ gold:20, morale:{ [p.id]:4 }, rumor:sceneMap.rumor } },
          { id:"share_treat", label:"「お礼の品はホールの仲間と分け合おう」", hint:name+"の士気＋5・町にいる全員の士気＋2・噂を記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「それが一番！ みんなで分けるほうが楽しいもの{断}」") }],
            effects:{ morale:{ [p.id]:3 }, allInTownMorale:2, rumor:sceneMap.rumor } }
        ]
      };
    }
    if (templateId === "pers_backstory_echo") {
      const originLine = p.backstory
        ? "「『"+p.backstory.split("\n")[0].slice(0, 42)+"』……そんな過去を経てここへ来たけれど、今ではこのギルドが一番の居場所{断}」"
        : "「"+safeSpeciesName(p)+"として旅を続けてきたけれど、この町の木もれびは不思議と心が落ち着く場所{断}」";
      return {
        templateId, kind:"personal", subtype:"backstory",
        title:name+"の歩みと、この町の居場所",
        teaser:name+"がふと昔のことを思い出し、静かに胸の内を語ってくれた。",
        context:"個人エピソード ・ 来歴と因縁",
        actors:[p.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"窓から差し込む木もれびを見上げながら、"+name+"がぽつりと昔の話を始めた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, originLine) }
        ],
        choices:[
          { id:"home", label:"「いつでも帰ってこられる場所にしよう」", hint:name+"の士気＋7・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「……うん。{マ}、その言葉、ずっと忘れないつもり{断}」") }],
            effects:{ morale:{ [p.id]:7 }, career:{ [p.id]:"自分の来歴を語り、木もれびギルドを大切な居場所と確かめた。" } } },
          { id:"toast", label:"「これまでの歩みと、これからに乾杯しよう」", hint:name+"の士気＋5・噂を記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「ふふ、これからの物語のほうがきっと長くて楽しいはず{断}！」") }],
            effects:{ morale:{ [p.id]:5 }, rumor:name+"が「このギルドに来てよかった」と微笑んでいたという。" } }
        ]
      };
    }
    if (templateId === "pers_spouse_evening" && extra.spouse) {
      const sp = extra.spouse, sn = familiarName(sp);
      return {
        templateId, kind:"personal", subtype:"family",
        title:"ふたりで過ごす町の夕暮れ",
        teaser:"夫婦の"+name+"と"+sn+"が、肩を並べて広場を歩いている。",
        context:"家族のひとコマ ・ 夫婦",
        actors:[p.id, sp.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"仕事終わりの広場を、"+name+"と"+sn+"が穏やかな歩幅で連れ立って歩いていた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「あ、{マ}。ちょうど{仲間}と今夜の晩ごはんの相談をしていたところ{断}」", { friend:sn }) },
          { speakerId:sp.id, speakerName:sn, text:eventVoiceLine(sp, "「戦う日も休む日も、こうして帰る先があるのは本当に幸せなこと{断}」", { friend:name }) }
        ],
        choices:[
          { id:"bless", label:"「お似合いの二人だな、ゆっくり過ごして」", hint:"二人の士気＋5・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「えへへ、ありがとう{マ}。明日も二人で頑張るつもり{断}」") }],
            effects:{ morale:{ [p.id]:5, [sp.id]:5 }, career:{ [p.id]:sn+"と町の夕暮れを歩き、穏やかな時間を過ごした。" } } },
          { id:"sweets", label:"「二人分の焼き菓子をお土産に渡す」", hint:"二人の士気＋6・噂を記録",
            reply:[{ speakerId:sp.id, speakerName:sn, text:eventVoiceLine(sp, "「わあ、気遣いが嬉しい！ 家に帰って二人で分け合う予定{断}」") }],
            effects:{ morale:{ [p.id]:6, [sp.id]:6 }, rumor:name+"と"+sn+"の仲睦まじい姿が、町のほほえましい名物になっているそうだ。" } }
        ]
      };
    }
    if (templateId === "pers_parent_child" && extra.child) {
      const ch = extra.child, cn = familiarName(ch), stage = childStage(ch);
      return {
        templateId, kind:"personal", subtype:"family",
        title:"小さな背中を見つめて",
        teaser:name+"が"+stage+"の"+cn+"（"+ch.age+"歳）の成長ぶりを目を細めて見守っている。",
        context:"世代・家族のひとコマ ・ "+cn+"（"+stage+"）",
        actors:[p.id, ch.id],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"広場の隅で、"+stage+"になった"+cn+"（"+ch.age+"歳）が冒険者の真似事をして元気に駆けていた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「見てください、{マ}。{子}があんなにしっかり走れるようになって……子どもの成長って本当に早いもの{断}」", { child:cn }) },
          { speakerId:ch.id, speakerName:cn, text:eventVoiceLine(ch, "「いつか{私}も、みんなみたいに冒険に出るつもり{断}！」") }
        ],
        choices:[
          { id:"praise", label:"「きっと立派な冒険者になるよ」", hint:name+"と"+cn+"の士気上昇・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「その日が来るまで、{私}も胸を張れる背中を見せておきたい気持ち{断}」") }],
            effects:{ morale:{ [p.id]:6, [ch.id]:5 }, career:{ [p.id]:"成長する我が子"+cn+"の姿を見て、親としての決意を新たにした。" } } },
          { id:"charm", label:"「小さなお守り（木彫り）を贈る」", hint:"二人の士気上昇・噂を記録",
            reply:[{ speakerId:ch.id, speakerName:cn, text:eventVoiceLine(ch, "「わあ、大事にする約束{断}！ ありがとう、{マ}！」") }],
            effects:{ morale:{ [p.id]:5, [ch.id]:6 }, rumor:name+"の子・"+cn+"がギルドマスターから贈られた木彫りのお守りを宝物にしているそうだ。" } }
        ]
      };
    }
    if (templateId === "pers_heir_pride" && extra.parents?.length) {
      const parentNames = extra.parents.map(q => familiarName(q)).join("と");
      const livingParents = extra.parents.filter(q => !q.departure || q.departure.kind === "retired");
      return {
        templateId, kind:"personal", subtype:"heir",
        title:"親の背中を追いかけて",
        teaser:parentNames+"の子である"+name+"が、ギルドの看板を見上げて決意を新たにしている。",
        context:"世代の物語 ・ 二世冒険者",
        actors:[p.id, ...(livingParents[0] ? [livingParents[0].id] : [])],
        lines:[
          { speakerId:null, speakerName:"ナレーション", text:"二世冒険者として入団した"+name+"が、ホールの柱に刻まれた古い記録をそっとなぞっていた。" },
          { speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「{マ}、ここで"+parentNames+"が戦っていたと思うと、なんだか背筋が伸びる気分{断}。{私}も名に恥じない働きをするつもり{断}」") }
        ],
        choices:[
          { id:"own_path", label:"「親の背中を糧に、君だけの歩みを作ろう」", hint:name+"の士気＋7・親との好感度＋5・歩みに記録",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「うん！ {私}なりのやり方で、このギルドの新しい歴史を紡ぐつもり{断}！」") }],
            effects:{ morale:{ [p.id]:7 }, affinity:livingParents.map(q => [p.id, q.id, 5]), career:{ [p.id]:parentNames+"の歩みを胸に、自分だけの冒険の道を歩むと誓った。" } } },
          { id:"tell_tale", label:"「ご両親の昔の活躍を語って聞かせる」", hint:name+"の士気＋5・親との好感度＋7",
            reply:[{ speakerId:p.id, speakerName:name, text:eventVoiceLine(p, "「へえ、そんな一面もあったんだ……！ 今度、家でも詳しく聞いてみる予定{断}」") }],
            effects:{ morale:{ [p.id]:5 }, affinity:livingParents.map(q => [p.id, q.id, 7]) } }
        ]
      };
    }
    return null;
  }
  function buildUniqueVisitEvent(s, guest) {
    const def = uniqueVisitDefs[guest.id];
    if (!def) return null;
    return {
      templateId:"visit_" + guest.id,
      kind:"unique_visit",
      subtype:"visit",
      title:def.title,
      teaser:def.teaser,
      context:"特別な来訪者 ・ "+safeJobName(guest)+" "+guest.name,
      actors:[guest.id],
      lines:def.lines(guest),
      choices:def.choices(guest)
    };
  }
  function buildUniqueStoryEvent(s, p) {
    const def = uniqueStoryDefs[p.id];
    if (!def) return null;
    const others = inTownRoster(s).filter(q => q.id !== p.id);
    const partner = others.length ? others[Math.floor(Math.random() * others.length)] : null;
    return {
      templateId:"unique_" + p.id,
      kind:"unique_story",
      subtype:"unique",
      title:def.title,
      teaser:def.teaser,
      context:safeJobName(p)+" "+p.name+"の固有エピソード",
      actors:[p.id, ...(partner ? [partner.id] : [])],
      lines:def.lines(p, partner),
      choices:def.choices(p, partner)
    };
  }
  const characterEventTemplates = {
    interaction:["inter_pacing_clash","inter_gear_help","inter_tavern_rumor","inter_lunch_spat","inter_quiet_tea","inter_close_bond","inter_retired_chat"],
    personal:["pers_worry_consult","pers_goal_ambition","pers_skill_shine","pers_backstory_echo","pers_spouse_evening","pers_parent_child","pers_heir_pride"],
    unique_visit:Object.keys(uniqueVisitDefs).map(id => "visit_" + id),
    unique_story:Object.keys(uniqueStoryDefs).map(id => "unique_" + id)
  };
  function enqueueCharacterEvent(s, payload, { priority = false } = {}) {
    if (!payload) return null;
    const ce = s.characterEvents;
    const ev = {
      id:"ce-" + ce.nextId++,
      week:s.week,
      status:"pending",
      ...payload
    };
    if (!ce.active) ce.active = ev;
    else if (priority) {
      ce.queue.unshift(ce.active);
      ce.active = ev;
      if (ce.queue.length > 2) ce.queue.length = 2;
    } else if (ce.queue.length < 2) {
      ce.queue.push(ev);
    } else {
      return null;
    }
    return ev;
  }
  function pickCandidateCharacterEvent(s, opts = {}) {
    const ce = s.characterEvents;
    const inTown = inTownRoster(s);
    const recent = tid => !opts.force && ce.seen[tid] && (s.week - ce.seen[tid] < 8);
    const pending = tid => !opts.force && hasPendingTemplate(ce, tid);

    // Explicit unique_visit request
    if (opts.kind === "unique_visit" || (opts.templateId && opts.templateId.startsWith("visit_"))) {
      const gid = opts.actorId || opts.templateId?.slice(6);
      const guest = visitorList(s).find(p => uniqueGuests[p.id] && (!gid || p.id === gid));
      return guest ? buildUniqueVisitEvent(s, guest) : null;
    }

    // Explicit unique_story request or automatic priority for recruited unique members
    if (opts.kind === "unique_story" || (opts.templateId && opts.templateId.startsWith("unique_"))) {
      const uid = opts.actorId || opts.templateId?.slice(7);
      const member = inTown.find(p => uniqueStoryDefs[p.id] && (!uid || p.id === uid) && (opts.force || (!ce.seen["unique_" + p.id] && !hasPendingTemplate(ce, "unique_" + p.id))));
      return member ? buildUniqueStoryEvent(s, member) : null;
    }

    // Natural candidate pool
    const candidates = [];

    // 1. Unseen unique member stories (gentle priority when a unique member is in town)
    if (!opts.kind) {
      const unseenUniques = inTown.filter(p => uniqueStoryDefs[p.id] && !ce.seen["unique_" + p.id] && !hasPendingTemplate(ce, "unique_" + p.id));
      if (unseenUniques.length) {
        const chosen = unseenUniques[Math.floor(Math.random() * unseenUniques.length)];
        candidates.push({ weight:5, build:() => buildUniqueStoryEvent(s, chosen) });
      }
    }

    // 2. Pair interactions
    if (!opts.kind || opts.kind === "interaction") {
      const retired = inTownRetired(s);
      if (inTown.length >= 2) {
        const pairs = [];
        for (let i = 0; i < inTown.length; i++) {
          for (let j = i + 1; j < inTown.length; j++) pairs.push([inTown[i], inTown[j]]);
        }
        const pairPick = (filter = () => true) => {
          if (opts.actorId && opts.partnerId) {
            const pa = inTown.find(p => p.id === opts.actorId), pb = inTown.find(p => p.id === opts.partnerId);
            return pa && pb && pa !== pb ? [pa, pb] : null;
          }
          const matching = pairs.filter(([x, y]) => filter(x, y));
          return matching.length ? matching[Math.floor(Math.random() * matching.length)] : null;
        };
        const closePair = pairPick((x, y) => affinity(s, x.id, y.id) >= 40);
        if (closePair && (!opts.templateId || opts.templateId === "inter_close_bond") && !recent("inter_close_bond") && !pending("inter_close_bond")) {
          candidates.push({ weight:3, build:() => buildInteractionEvent(s, "inter_close_bond", closePair[0], closePair[1]) });
        }
        const contrastPair = pairPick((x, y) => x.trait !== y.trait) || pairPick();
        if (contrastPair && (!opts.templateId || opts.templateId === "inter_pacing_clash") && !recent("inter_pacing_clash") && !pending("inter_pacing_clash")) {
          candidates.push({ weight:2.5, build:() => buildInteractionEvent(s, "inter_pacing_clash", contrastPair[0], contrastPair[1]) });
        }
        for (const tid of ["inter_gear_help","inter_tavern_rumor","inter_lunch_spat","inter_quiet_tea"]) {
          if (opts.templateId && opts.templateId !== tid) continue;
          if (recent(tid) || pending(tid)) continue;
          const pair = pairPick();
          if (pair) candidates.push({ weight:2, build:() => buildInteractionEvent(s, tid, pair[0], pair[1]) });
        }
      }
      if (inTown.length >= 1 && retired.length >= 1 && (!opts.templateId || opts.templateId === "inter_retired_chat") && !recent("inter_retired_chat") && !pending("inter_retired_chat")) {
        const active = (opts.actorId && inTown.find(p => p.id === opts.actorId)) || inTown[Math.floor(Math.random() * inTown.length)];
        const vet = (opts.partnerId && retired.find(p => p.id === opts.partnerId)) || retired[Math.floor(Math.random() * retired.length)];
        if (active && vet) candidates.push({ weight:2.5, build:() => buildInteractionEvent(s, "inter_retired_chat", active, vet) });
      }
    }

    // 3. Personal & family/generation episodes
    if (!opts.kind || opts.kind === "personal") {
      const pickActor = (filter = () => true) => {
        if (opts.actorId) {
          const found = inTown.find(p => p.id === opts.actorId);
          return found && filter(found) ? found : null;
        }
        const pool = inTown.filter(filter);
        return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      };
      // Heir episode
      const heir = pickActor(p => Array.isArray(p.parents) && p.parents.length === 2);
      if (heir && (!opts.templateId || opts.templateId === "pers_heir_pride") && !recent("pers_heir_pride") && !pending("pers_heir_pride")) {
        const parents = heir.parents.map(id => knownPerson(s, id)).filter(Boolean);
        if (parents.length) candidates.push({ weight:3.5, build:() => buildPersonalEvent(s, "pers_heir_pride", heir, { parents }) });
      }
      // Parent-child episode
      if (s.children.length && (!opts.templateId || opts.templateId === "pers_parent_child") && !recent("pers_parent_child") && !pending("pers_parent_child")) {
        const parentMatches = [];
        for (const ch of s.children) {
          for (const pid of ch.parents || []) {
            const par = inTown.find(p => p.id === pid);
            if (par && (!opts.actorId || par.id === opts.actorId)) parentMatches.push([par, ch]);
          }
        }
        if (parentMatches.length) {
          const [par, ch] = parentMatches[Math.floor(Math.random() * parentMatches.length)];
          candidates.push({ weight:3, build:() => buildPersonalEvent(s, "pers_parent_child", par, { child:ch }) });
        }
      }
      // Spouse episode
      const married = pickActor(p => {
        const sp = spouseOf(s, p.id);
        return sp && homeAdult(s, sp.id);
      });
      if (married && (!opts.templateId || opts.templateId === "pers_spouse_evening") && !recent("pers_spouse_evening") && !pending("pers_spouse_evening")) {
        const sp = spouseOf(s, married.id);
        candidates.push({ weight:3, build:() => buildPersonalEvent(s, "pers_spouse_evening", married, { spouse:sp }) });
      }
      // Regular personal episodes
      const worryActor = pickActor(p => p.morale <= 60) || pickActor();
      if (worryActor && (!opts.templateId || opts.templateId === "pers_worry_consult") && !recent("pers_worry_consult") && !pending("pers_worry_consult")) {
        candidates.push({ weight:2, build:() => buildPersonalEvent(s, "pers_worry_consult", worryActor) });
      }
      for (const tid of ["pers_goal_ambition","pers_skill_shine","pers_backstory_echo"]) {
        if (opts.templateId && opts.templateId !== tid) continue;
        if (recent(tid) || pending(tid)) continue;
        const actor = pickActor();
        if (actor) candidates.push({ weight:2, build:() => buildPersonalEvent(s, tid, actor) });
      }
    }

    if (!candidates.length) return null;
    const total = candidates.reduce((sum, c) => sum + c.weight, 0);
    let roll = Math.random() * total;
    for (const c of candidates) {
      roll -= c.weight;
      if (roll <= 0) return c.build();
    }
    return candidates.at(-1).build();
  }
  function triggerCharacterEvent(s, opts = {}) {
    restoreCharacterEvents(s);
    const payload = pickCandidateCharacterEvent(s, opts);
    if (!payload) return null;
    const ev = enqueueCharacterEvent(s, payload, { priority:!!(opts.priority || opts.force) });
    if (ev && payload.kind !== "unique_visit") s.characterEvents.lastWeek = s.week;
    return ev;
  }
  function startUniqueVisitEvent(s, guestId) {
    restoreCharacterEvents(s);
    const guest = visitorList(s).find(p => p.id === guestId && uniqueGuests[p.id]);
    check(guest, "現在滞在中の特別な来訪者を選んでください。");
    const tid = "visit_" + guest.id;
    const ce = s.characterEvents;
    if (ce.active?.templateId === tid) return ce.active;
    const queuedIdx = ce.queue.findIndex(e => e.templateId === tid);
    if (queuedIdx >= 0) {
      const [found] = ce.queue.splice(queuedIdx, 1);
      if (ce.active) ce.queue.unshift(ce.active);
      ce.active = found;
      return found;
    }
    const payload = buildUniqueVisitEvent(s, guest);
    return enqueueCharacterEvent(s, payload, { priority:true });
  }
  function applyCharacterEventEffects(s, effects, ev) {
    const applied = [];
    if (!effects) return applied;
    const ce = s.characterEvents;
    if (effects.affinity) {
      for (const [a, b, delta] of effects.affinity) {
        if (!a || !b || a === b || !delta) continue;
        const pa = eventPerson(s, a), pb = eventPerson(s, b);
        if (!pa || !pb) continue;
        bondTime(s, a, b, delta);
        applied.push(familiarName(pa) + "と" + familiarName(pb) + "の好感度 ＋" + delta);
      }
    }
    if (effects.morale) {
      for (const [id, delta] of Object.entries(effects.morale)) {
        const p = eventPerson(s, id);
        if (!p || !delta) continue;
        p.morale = boundedScore((p.morale ?? 50) + delta);
        applied.push(familiarName(p) + "の士気 " + (delta > 0 ? "＋" : "−") + Math.abs(delta));
      }
    }
    if (effects.allInTownMorale) {
      const members = inTownRoster(s);
      for (const p of members) p.morale = boundedScore(p.morale + effects.allInTownMorale);
      if (members.length) applied.push("町にいる仲間の士気 ＋" + effects.allInTownMorale);
    }
    if (effects.gold) {
      s.gold += effects.gold;
      applied.push("ギルド金庫 ＋" + effects.gold + " G");
    }
    if (effects.herb) {
      s.stock.herb += effects.herb;
      applied.push("薬草 ＋" + effects.herb);
    }
    if (effects.ore) {
      s.stock.ore += effects.ore;
      applied.push("鉱石 ＋" + effects.ore);
    }
    if (effects.visitBonus) {
      for (const [gid, bonus] of Object.entries(effects.visitBonus)) {
        ce.visitBonus[gid] = Math.max(ce.visitBonus[gid] || 0, bonus);
        const guest = eventPerson(s, gid);
        applied.push((guest ? guest.name : gid) + "との契約交渉評価 ＋" + bonus);
      }
    }
    if (effects.rumor) {
      ce.rumors.unshift({ week:s.week, title:ev.title, text:effects.rumor, eventId:ev.id });
      if (ce.rumors.length > 20) ce.rumors.length = 20;
      applied.push("町のうわさに記録");
    }
    if (effects.career) {
      for (const [id, msg] of Object.entries(effects.career)) {
        const p = eventPerson(s, id);
        if (p && msg) record(p, s.week, msg, { charEvent:ev.templateId });
      }
    }
    return applied;
  }
  function takePendingEvent(ce, eventId) {
    if (ce.active && (!eventId || ce.active.id === eventId)) {
      const ev = ce.active;
      ce.active = ce.queue.shift() || null;
      return ev;
    }
    const idx = ce.queue.findIndex(e => e.id === eventId);
    if (idx >= 0) return ce.queue.splice(idx, 1)[0];
    return null;
  }
  function resolveCharacterEvent(s, eventId, choiceId = null) {
    restoreCharacterEvents(s);
    const ce = s.characterEvents;
    const target = (ce.active && (!eventId || ce.active.id === eventId))
      ? ce.active
      : ce.queue.find(e => e.id === eventId);
    check(target, "対象のキャライベントが見つかりません。");
    let chosen = null, replyLines = [], effects = null;
    if (target.choices?.length) {
      chosen = target.choices.find(c => c.id === choiceId);
      check(chosen, "選択肢を選んでください。");
      replyLines = chosen.reply || [];
      effects = chosen.effects || null;
    } else {
      replyLines = target.ackReply?.text ? [{ speakerId:null, speakerName:"ナレーション", text:target.ackReply.text }] : [];
      effects = target.ackReply?.effects || null;
    }
    takePendingEvent(ce, target.id);
    const effectsText = applyCharacterEventEffects(s, effects, target);
    ce.seen[target.templateId] = s.week;
    const recordEntry = {
      id:target.id,
      templateId:target.templateId,
      kind:target.kind,
      subtype:target.subtype,
      week:target.week,
      resolvedWeek:s.week,
      title:target.title,
      context:target.context,
      actors:target.actors,
      lines:target.lines,
      choiceId:chosen?.id || "ack",
      choiceLabel:chosen?.label || "見届ける",
      replyLines,
      effectsText,
      status:"resolved"
    };
    ce.history.unshift(recordEntry);
    if (ce.history.length > 60) ce.history.length = 60;
    return recordEntry;
  }
  function skipCharacterEvent(s, eventId) {
    restoreCharacterEvents(s);
    const ce = s.characterEvents;
    const ev = takePendingEvent(ce, eventId);
    check(ev, "スキップするキャライベントが見つかりません。");
    if (ev.kind === "unique_story") ce.seen[ev.templateId] = s.week;
    const entry = {
      id:ev.id,
      templateId:ev.templateId,
      kind:ev.kind,
      subtype:ev.subtype,
      week:ev.week,
      resolvedWeek:s.week,
      title:ev.title,
      context:ev.context,
      actors:ev.actors,
      lines:ev.lines,
      choiceId:null,
      choiceLabel:"スキップ",
      replyLines:[],
      effectsText:[],
      status:"skipped"
    };
    ce.history.unshift(entry);
    if (ce.history.length > 60) ce.history.length = 60;
    return entry;
  }
  function advanceCharacterEvents(s) {
    restoreCharacterEvents(s);
    const ce = s.characterEvents;
    // Prune stale unique_visit events if that visitor is no longer in town.
    const validVisit = ev => ev.kind !== "unique_visit" || s.visitors.includes(ev.actors?.[0]);
    ce.queue = ce.queue.filter(validVisit);
    if (ce.active && !validVisit(ce.active)) ce.active = ce.queue.shift() || null;

    const cfg = characterEventRates[ce.rate] || characterEventRates.quiet;
    if (ce.rate === "off") return null;

    // Queue arrival story for a visiting unique guest if not yet seen/pending.
    for (const gid of s.visitors) {
      if (!uniqueVisitDefs[gid]) continue;
      const tid = "visit_" + gid;
      if (ce.seen[tid] || hasPendingTemplate(ce, tid)) continue;
      const guest = s.registry.find(p => p.id === gid);
      if (guest) enqueueCharacterEvent(s, buildUniqueVisitEvent(s, guest));
    }

    // Regular character events: modest cadence, quiet in week 1, never during active raids, no piling up.
    if (s.week < 2 || s.raids?.active) return null;
    if (ce.active && ce.queue.length >= 1) return null;
    const since = s.week - (ce.lastWeek || 0);
    if (since < cfg.cooldown) return null;
    if (since < cfg.maxDry && Math.random() >= cfg.chance) return null;
    return triggerCharacterEvent(s);
  }
  function activeCharacterEvent(s) {
    return s.characterEvents?.active || null;
  }
  function characterEventSummary(s) {
    const ce = s.characterEvents || { rate:"quiet", active:null, queue:[], history:[], rumors:[] };
    return {
      rate:ce.rate,
      active:ce.active,
      queueCount:ce.queue.length,
      pendingCount:(ce.active ? 1 : 0) + ce.queue.length,
      historyCount:ce.history.length,
      rumorCount:ce.rumors.length,
      recentHistory:ce.history.slice(0, 12),
      rumors:ce.rumors.slice(0, 10)
    };
  }
  function startWeek(s) {
    // Town work covers base wages. The guild still owes contractual allowances.
    const allowances = wagesQuoted(s) ? 0 : weeklyAllowances(s);
    if (allowances) {
      s.gold -= allowances;
      s.morningMail.unshift({week:s.week,sender:"ギルド会計",message:"今週は遠征の給与精算がないため、契約手当"+allowances+"Gを金庫から支払いました。"});
    }
    const yields = facilityTotals(s.town);
    s.town.food += yields.food;
    s.stock.ore += yields.ore;
    const taxes = tourismReport(s,yields);
    s.gold += yields.income + taxes.total;
    if (taxes.total || s.town.taxHistory.length) s.town.taxHistory.unshift(taxes);
    s.metrics[0] = Math.min(100, s.metrics[0] + yields.strength);
    const residents = s.roster.filter(p => !awayMember(s,p.id));
    const concert = workingInTown(s,"shiina");
    const townspeople = [...residents,...s.children,...s.alumni.filter(p => p.departure.kind === "retired")];
    const performances = yields.theaters * (Number(concert) + Number(workingInTown(s,"meniya")));
    for (const p of townspeople) {
      const fashion = p.sex === "female" ? 7 * yields.boutiques : 0;
      p.morale = boundedScore(p.morale + fashion + 9 * yields.theaters + 4 * performances);
    }
    const fashionMood = townspeople.some(p => p.sex === "female") ? yields.boutiques : 0;
    const townMood = townspeople.length ? yields.townSatisfaction + fashionMood + performances : 0;
    const meal = workingInTown(s,"goto") && (hasInn(s) || hasWorkingShop(s,"kitchen"));
    if (yields.morale) {
      const patrons = [...residents,...s.alumni.filter(p => p.departure.kind === "retired")];
      eachPair(patrons.map(p => p.id),(a,b) => bondTime(s,a,b,2));
    }
    for (const team of parties(s).filter(t => t.leaveWeek === s.week))
      eachPair(team.party,(a,b) => bondTime(s,a,b,7));
    const familyLeave = new Set();
    for (const {partners:[a,b]} of s.marriages) {
      if (!homeAdult(s,a) || !homeAdult(s,b)) continue;
      if (![a,b].some(id => knownPerson(s,id).leaveWeek === s.week)) continue;
      familyLeave.add(a);
      familyLeave.add(b);
    }
    const retiredOnLeave = s.alumni.filter(p => p.departure.kind === "retired" && familyLeave.has(p.id));
    if (s.town.landmark === "memorial")
      for (const p of s.roster) p.morale = boundedScore(p.morale+6);
    const recoveringGuests = s.registry.filter(p=>p.injury || p.missingHP || p.spentMP);
    for (const p of [...residents,...retiredOnLeave,...recoveringGuests]) {
      if (s.town.landmark === "baths" && p.injury && p.readyWeek > s.week+1) {
        p.readyWeek--;
        p.injury.readyWeek = p.readyWeek;
      }
      const resident = residents.includes(p);
      p.morale = boundedScore(p.morale + (p.departure ? 0 : yields.morale) + (familyLeave.has(p.id) ? 2 : 0) + (concert && resident ? 5 : 0));
      const rate = ((p.leaveWeek === s.week || familyLeave.has(p.id) ? 55 : 20) + yields.recovery + (meal && resident ? 10 : 0)) / 100;
      p.missingHP = Math.max(0,p.missingHP - Math.ceil(outfittedStat(s,p,"hp") * rate));
      p.spentMP = Math.max(0,p.spentMP - Math.ceil(maxMP(p) * rate));
      if (p.injury && p.readyWeek <= s.week+1) {
        record(p,s.week+1,p.injury.kind + "が治り、出撃できるようになった。");
        p.injury = null;
      }
    }
    if (residents.length || townMood) {
      const mood = residents.reduce((sum,p) => sum + moraleBand(p),0);
      s.metrics[3] = boundedScore(s.metrics[3] + Math.sign(mood) + townMood
        + (residents.length ? yields.satisfaction + (concert ? 2 : 0) + (meal ? 2 : 0) : 0));
    }
    settleGuestMissions(s);
    for (const team of parties(s)) {
      if (team.questOffer) morningNotice(s,team,"返信期限を迎え、条件外の依頼を見送りました。");
      delete team.questOffer;
    }
    s.week++;
    scheduleHunt(s);
    for (const p of [...s.roster,...s.alumni.filter(p => p.departure.kind === "retired")]) finishRecovery(p,s.week);
    advanceAges(s);
    growFamilies(s);
    s.unlocked = s.history.length > 0;
    checkGuildPromotion(s);
    progressRepairs(s);
    advanceTerritories(s);
    advanceForts(s);
    advanceMonsterEvents(s);
    forecastIfDue(s);
    welcomeVisitors(s);
    advanceCharacterEvents(s);
    for (const team of parties(s)) {
      if (team.phase === "explore") continue;
      team.phase = "prep"; team.trip = null;
      team.party = team.party.filter(id => person(s,id));
      if (!team.party.includes(team.leader)) team.leader = team.party[0] || null;
    }
    if (!s.party.length && parties(s).length === 1) {
      s.party = s.roster.filter(p => available(s, p)).slice(0, 3).map(p => p.id);
      s.leader = s.party[0] || null;
    }
    for (const team of parties(s)) {
      for (const receipt of shopForParty(s,team))
        s.morningMail.unshift({week:s.week,partyNumber:partyNumber(s,team),message:receipt.message});
    }
    expireCalls(s);
  }
  return { tierNames, tierLevels, treeJobs, jobName, promotionStatus, variantJob, variantJobs, hairColors, characterArt, editCustomAppearance, defenseSpots, allPlots, plotCapacity, pairedPads, defenseCenter, defenseTypes, defenseStats, defenseOptions, improveDefense, guardPosts, guardPost, assignGuard, terrainAt, partyWalletCap, dispatchRescue, rescueGrace, fitWeek, prosthesisQuality, landmarks, landmarkPrice, buildLandmark, deathThreshold, debuffs, prosthesisBonus, treatDebuff, cureCost, limbCost, craftSupport, salePrice, canDetectTrap, luckyWeek, surveyDungeon, affinity, giftCost, canGift, giveGift, canMarry, marry, spouseOf, childStage, learnableSkills, yearLengths, setYearLength, calendarDate, species, entryTraining, weeksPerYear, ageYears, growthRate, abilityPower, spellDefense, inheritSpecies, welcomeChild, enlistChild, craftBonus, artisanName, guildStanding, seniorRank, guildGold, balance, bladeMultiplier, materialAvailable, expeditionFunds, supplyPower, outerPlots, territoryPlots, raidRoads, approaches, territoryRoads, raidRoute, roadNames, raidBeat, raidDefenders, raidPost, raidRecall, repairQuote, startRepair, rankName, rankLabel, partyQualifies, dungeonRank, examFocuses, examLines, examStatus, takeExam, fame, uniqueGuests, visitorList, scoutStatus, scout, offers, collectMarket,
    questKinds, questRulesFor, setQuestRules, replyQuestOffer, priorities, departureDelay, deathLimit, lossPenalty, knownPerson, currentHP, currentMP, maxMP, setPriority, morningPlans, holdDeparture, takeLeave, retire,
    gambitLimit, conditions, actions, actionList, targets, subjects, foes, setGambits, preset, conditionLabel, advanceTime, weekMillis, weekSpeeds, startingJobs, abilities, skillLimit, promotionLevel, resetCost, statGains, freePoints, spentPoints, allocate, resetAllocation, learnAbility, promote, deepest,
    rareMaterials, deepRecipes, forgeDeepGear, huntBoss, selectHuntTeam, huntReadiness, launchHunt,
    dungeons, dungeonOpen, encounterKinds, tripRooms, nextRoom, shopTypes, shopRanks, effectNames, materialStock, skillStatus, learnSkill, resetSkills, recipeRequirement, deliverMaterial,
    orderQuote, placeOrder, wearOrder, outfittedStat, emergencyParty, maxParties, parties, partyNumber, anyAway, weekStarted, unlockCost, unlockParty, restore, reportFor, postedQuests, claimed, awayMember, plots, plotForSite, buildings, buildingCatalog, commercialBuildings, tourismReport, townPrice, build, townTotals, facilityTotals, facilityEffects, facilityEffectText, moraleMultiplier, jobs, traits, policies, items, quests, nodes, enemy, tones, initial, person, stat, recruit, hireCost,
    payroll, weeklyWage, weeklyAllowances, hireStatus, offerPrice, available, damage, speak, chatterLine, chatterRates, formalName, familiarName, nameLimits, setCharacterNames, setQuest, configure, saveFormation, reservedBy, waitsForReturn, hire, register, estimate, depart, step, choices, reply,
    returnHome, sell, donate, buy, equip, nextWeek, emblemShapes, emblemSymbols, emblemFrames, validEmblemImage, setProfile, maxTributeRate,
    monsterFactions, territoryStatuses, territoryDefs, subjugationTiers, territorySnapshot, scoutAptitude, territoryScoutCandidates, dispatchScout, subjugationQuote, issueSubjugationQuest, cancelSubjugationQuest, subjugationPartyStatus, dispatchSubjugationParty, advanceTerritories,
    dungeonGrowthStages, emergentDungeonTemplates, getDungeon, allDungeonIds, dungeonInfo, dungeonGrowthStage, worldThreatStage, startMonsterApproach, spawnEmergentDungeon, growDungeon, triggerHyakkiYagyo, interceptApproachStatus, interceptApproach, advanceMonsterEvents, monsterEventSummary,
    fortLevels, fortSites, fortOfMember, isGarrisoned, fortBuildCost, fortBuildQuote, buildFort, fortUpgradeQuote, upgradeFort, fortRepairQuote, repairFort, dismantleFort, fortAssignCandidates, assignToFort, recallFromFort, fortUpkeep, fortPower, fortSnapshot, fortSummary, fortEngageApproach, advanceForts,
    characterEventRates, characterEventKinds, characterEventTemplates, setCharacterEventRate, activeCharacterEvent, characterEventSummary, triggerCharacterEvent, startUniqueVisitEvent, resolveCharacterEvent, skipCharacterEvent, advanceCharacterEvents,
    nextDay:nextWeek, dayStarted:weekStarted, dayMillis:weekMillis };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Guild;
