"use strict";
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const storageKey = "komorebi-guild-v1";
const params = new URLSearchParams(window.location.search);
const demo = params.get("view") === "dungeon" && params.get("demo") === "1";
const stackDemo = params.get("view") === "stack" && params.get("demo") === "1";
let saveWarning = "", state = Guild.initial(), freshGame = !demo && !stackDemo;
try {
  const saved = !demo && !stackDemo && localStorage.getItem(storageKey);
  if (saved) {
    freshGame = false;
    state = Guild.restore(JSON.parse(saved));
    const migrated = JSON.stringify(state);
    if (migrated !== saved) localStorage.setItem(storageKey,migrated);
  }
} catch { saveWarning = "保存を利用できないため、この画面で続けます。"; }
// Saves from before the handbook opt in from Help. Keep progress with this village.
const tourSteps = ["町を見渡す","冒険者を確認する","パーティーを編成する","ホールで依頼を選ぶ","隊を送り出す","伝書を読む","帰還と精算を確認する"];
const handbook = state.handbook ??= {status:freshGame ? "active" : "idle", step:0, party:1, goalsOpen:freshGame, goals:{}};
let page = demo ? "hall" : "town", modal = "", draft = null, customImage = "", imageBusy = false, imageTicket = 0;
const panes = { town: ["home","町の風景"], hall: ["scroll","ギルドホール"], roster: ["team","冒険者名簿"], shops: ["hammer","町のショップ"], mail: ["mail","伝書箱"], history: ["book","帰還記録"] };
const labels = ["実力","信用","生存率","満足度"];
const names = { ok: "無事", down: "戦闘不能", severe: "重傷", lost:"消失", missing:"行方不明", captured:"捕縛", resting:"療養中" };
const money = n => `${n.toLocaleString("ja-JP")} <small>G</small>`;
const signed = n => `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;
const g = Guild;
const teams = () => g.parties(state);
const selected = () => teams()[state.selectedParty - 1];
const teamName = team => esc(team.partyProfile.name);
const teamBadge = team => drawEmblem(team.partyProfile.emblem) + teamName(team);
const urgent = () => g.emergencyParty(state);
const who = id => g.knownPerson(state, id);
const assetUrl = id => `assets/${id}.webp`;
const asset = (id, cls = "", alt = "") => `<img src="${assetUrl(id)}" class="${cls}" alt="${esc(alt)}">`;
const hasUploadedPortrait = p => p.id === "custom" && /^data:image\/(png|jpeg|webp);base64,/i.test(p.portrait);
function portrait(p, cls = "") {
  const src = hasUploadedPortrait(p) && !p.useJobPortrait ? p.portrait : assetUrl(g.characterArt(p).portrait);
  return `<img class="avatar ${cls}" alt="${esc(p.name)}" src="${esc(src)}">`;
}
const action = (id, label, cls = "btn", attrs = "") => `<button type="button" class="${cls}" data-action="${id}" ${attrs}>${label}</button>`;
const tag = (txt, cls = "") => `<span class="tag ${cls}">${txt}</span>`;
const title = (symbol, txt, end = "") => `<div class="section-title"><h2>${icon(symbol,23)}${txt}</h2>${end}</div>`;
const cap = (txt, cls = "") => `<span class="caption ${cls}">${txt}</span>`;
let noticeMarkup = "", charEventNoticeMarkup = "", recordNotice, activeCharEventId = null, resolvedCharEvent = null;
function eventActor(id) {
  if (!id) return null;
  return who(id) || state.registry.find(p => p.id === id) || state.children.find(p => p.id === id) || null;
}
function refreshCharEventNotice() {
  const panel = $("#char-event-notice");
  if (!panel) return;
  const ev = g.activeCharacterEvent(state);
  const blocked = !ev || !!modal || !!urgent() || !!state.eventNotices.length;
  panel.hidden = blocked;
  if (blocked) return;
  const kind = g.characterEventKinds[ev.kind] || { name:"町の出来事", tag:"出来事" };
  const faces = (ev.actors || []).map(id => eventActor(id)).filter(Boolean).slice(0, 2).map(p => portrait(p, "mail-face")).join("");
  const markup = `<div class="char-notice-head"><span class="char-event-tag kind-${esc(ev.kind)}">${esc(kind.tag)}</span><h2>${esc(ev.title)} <small>第${ev.week}週</small></h2></div>
    <div class="char-notice-body">${faces ? `<div class="char-notice-faces">${faces}</div>` : ""}<p>${esc(ev.teaser)}</p></div>
    <div class="actions">${action("char-event-open","読む","primary",`data-id="${esc(ev.id)}"`)}${action("char-event-skip","スキップ","btn",`data-id="${esc(ev.id)}"`)}</div>`;
  if (markup !== charEventNoticeMarkup) panel.innerHTML = charEventNoticeMarkup = markup;
}
function noticeDestination(notice) {
  if (g.person(state,notice.personId)) return "character";
  if (state.visitors.includes(notice.personId)) return "guest";
  return "notice-record";
}
function refreshNotice() {
  const panel = $("#event-notice"), notice = state.eventNotices[0];
  panel.hidden = !notice || !!modal;
  if (!panel.hidden) {
    const labels = {character:"人物詳細を見る",guest:"来訪者を接待する","notice-record":"人物の記録を見る"};
    const markup = `<h2>${notice.kind === "visit" ? "特別な来訪" : "重大な負傷"} <small>第${notice.week}週</small></h2>
      <p>${esc(notice.message)}</p><div class="actions">${action("notice-open",labels[noticeDestination(notice)],"primary")}${action("notice-dismiss","閉じる")}</div>`;
    if (markup !== noticeMarkup) panel.innerHTML = noticeMarkup = markup;
  }
  refreshCharEventNotice();
}
function acknowledgeNotice(open) {
  const notice = state.eventNotices[0];
  if (!notice || modal) return;
  if (open) {
    const destination = noticeDestination(notice);
    if (destination === "guest") { guestId = notice.personId; guestOffer = "basic"; }
    else if (destination === "character") characterId = notice.personId;
    else recordNotice = notice;
    showModal(destination);
  }
  state.eventNotices.shift();
  save();
  refreshNotice();
}
function save() {
  if (demo) return;
  rememberGoals();
  rememberProgress();
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { saveWarning = "ブラウザに保存できません。この画面を開いたまま遊んでください。"; }
}
let toastTimer;
function toast(message) {
  const host = $("#dialog").open ? $("#dialog") : document.body;
  host.append($("#toast"));
  $("#toast").textContent = message; $("#toast").classList.add("visible");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3200);
}
function hallLabel() {
  if (selected().phase === "explore") return selected().trip.pending ? "通信に返信" : "遠征を見守る";
  return selected().phase === "report" ? "帰還報告" : "ギルドホール";
}
let lastNav = "";
const shortNav = {town:"町", hall:"ホール", roster:"名簿", shops:"ショップ", mail:"伝書箱", history:"記録"};
function sidebar() {
  const count = waitingLetters().length + teams().filter(team => team.questOffer).length;
  const key = page + "/" + count;
  if (lastNav === key) return;
  lastNav = key;
  $("#sidebar").innerHTML = `<nav aria-label="ギルド運営">${Object.entries(panes).map(([id,[sym,name]]) => {
    const unread = id === "mail" && count;
    return action("nav",`${icon(sym,20)}<span class="nav-full">${name}</span><span class="nav-short">${shortNav[id]}</span>${unread ? `<small class="nav-count">${count}</small>` : ""}`,
      "nav-btn"+(id===page?" active":""), `data-id="${id}" ${id===page?'aria-current="page"':""} aria-label="${name}${unread ? "、返信待ち"+count+"件" : ""}"`);
  }).join("")}</nav>`;
}
function clockText() {
  const seconds = Math.ceil((g.weekMillis - state.clock.elapsed) / (1000 * state.clock.speed));
  return "翌週まで " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2,"0");
}
function weekSpeedControl() {
  const options = g.weekSpeeds.map(speed =>
    `<option value="${speed}" ${state.clock.speed === speed ? "selected" : ""}>${g.weekMillis / (60000 * speed)}分${speed === 1 ? "（標準）" : ""}</option>`);
  return `<label>1週間の長さ <select id="week-speed">${options.join("")}</select></label>`;
}
function chatterControl() {
  const options = Object.entries(g.chatterRates).map(([id,rate]) =>
    `<option value="${id}" ${id === state.chatterRate ? "selected" : ""}>${rate.name}</option>`);
  return `<label>町・遠征の会話吹き出し <select id="chatter-rate">${options.join("")}</select></label>`;
}
function charEventRateControl() {
  const current = state.characterEvents?.rate || "quiet";
  const options = Object.entries(g.characterEventRates).map(([id,rate]) =>
    `<option value="${id}" ${id === current ? "selected" : ""}>${rate.name}</option>`);
  return `<label>キャライベントの頻度 <select id="char-event-rate">${options.join("")}</select></label>`;
}
function worldPauseButton() {
  return action("world-pause",state.clock.paused ? "全体を再開" : "全体を一時停止","btn",
    `aria-pressed="${state.clock.paused}"`);
}
const guideTopics = [
  ["運営の基本", "週初めの伝書にリーダーの予定が届きます。自分で準備する週は「今週の自動判断を止める」を押し、名簿で体調を確認しましょう。ホールで依頼を選び、出発準備で隊員・行き先・補給を決めます。"],
  ["探索と戦術オーダー", "隊は自分たちで移動・採集・戦闘を進めます。分岐の相談は伝書箱から翌週までに返信しましょう。名簿の人物詳細で「戦術オーダー」を開き、回復やかばう条件を通常攻撃より上に置くと優先されます。"],
  ["帰還と精算", "帰還すると自動で納品・精算します。帰還報告の帳簿で報酬、上納、食料や給与を確認できます。余った素材は倉庫に入り、売却や工房への納品に使えます。過去の帳簿は「帰還記録」に残ります。"],
  ["町づくりと商業", "町の空き区画を選ぶと建築費と効果を確認できます。生産施設は食料や素材を供給し、商業施設は観光や町での休息を支えます。「今週の税収見込み」で週末の入金予定を確かめましょう。"],
  ["防衛", "町に襲撃予告が届いたら、進入路と守備に就く仲間を確認します。防衛区画では建築前に射程を確認できます。襲撃後は損傷した施設を選んで修理を発注しましょう。"],
  ["世代と結婚", "共闘や贈り物で好感度が上がります。好感度100の成人同士が町にそろったら、人物手帳で結婚できます。子供の成長と成人後の入団は、名簿の「家系図と町の子供」で確認できます。"],
  ["ランクと試験", "冒険者の階級は人物手帳の昇級試験で上がり、隊員全員の階級で受けられる依頼が決まります。ギルド全体のランクは別にあり、次の昇格に必要な偉業・人数・評価はホールで確認できます。"],
  ["デバフと治療", "人物詳細で症状と復帰予定を確認します。療養が必要な仲間には休暇を。大聖堂で治せる症状や、からくり工房の義肢で補える能力は、本人の治療欄に表示されます。"]
];
const goalLabels = {quest:"依頼を1件受けて出発する", report:"遠征隊を町に迎える", build:"町に施設を1つ建てる"};
function rememberGoals() {
  const goals = handbook.goals;
  if (state.history.length || teams().some(t => t.phase === "explore")) goals.quest = true;
  if (state.history.length) goals.report = true;
  if (state.town.landmark || Object.values(state.town.plots).some(Boolean)) goals.build = true;
}
function starterGoals(inHelp = false) {
  const remaining = Object.entries(goalLabels).filter(([id]) => !handbook.goals[id]);
  if (!remaining.length) return inHelp ? "<p>最初の目標をすべて達成しました。</p>" : "";
  const list = '<ul>' + remaining.map(([,label]) => '<li>'+label+'</li>').join("") + '</ul>';
  if (inHelp) return '<details class="rules"><summary>最初の目標（残り'+remaining.length+'件）</summary>'+list+
    (state.week <= 4 ? action("toggle-goals",handbook.goalsOpen ? "町の目標を閉じる" : "町にも表示する") : "")+'</details>';
  return '<section class="starter-goals"><div><h2>最初の目標</h2>'+list+'</div>'+action("toggle-goals","閉じる","text-btn",'aria-label="最初の目標を閉じる"')+'</section>';
}
function helpPage() {
  const resume = ["active","paused"].includes(handbook.status);
  return modalHead("book","遊び方") + '<section class="guide-start"><h3>初回チュートリアル</h3><div class="actions">'+
    (resume ? action("tour-resume","「"+tourSteps[handbook.step]+"」から再開","primary") : "")+
    action("tour-restart",handbook.status === "idle" ? "町から案内を始める" : "最初から案内を見る",resume ? "btn" : "primary")+
    '</div></section>'+starterGoals(true)+'<h3>項目別ガイド</h3>'+
    guideTopics.map(([title,copy]) => '<details class="guide-topic"><summary>'+title+'</summary><p>'+copy+'</p></details>').join("")+
    '<details class="guide-topic"><summary>戦闘の計算と進み方</summary>'+combatNotes()+'</details><h3>表示と時間の設定</h3>'+
    weekSpeedControl()+chatterControl()+charEventRateControl()+'<p class="fine">進行は自動保存されます。全体を一時停止している間も、返信や編成を確認できます。</p>'+action("close","手帳を閉じる","primary wide");
}
const tourTeam = () => teams()[handbook.party - 1] || selected();
const tourHere = () => handbook.status === "active" && tourTeam() === selected();
const tourButton = (id,label) => action("tour-go",label,"btn",'data-id="'+id+'"');
function tourHint() {
  const team = tourTeam(), step = handbook.step;
  const nav = id => '#sidebar [data-id="'+id+'"]';
  const hall = tourButton("hall","隊のホールを開く");
  if (step === 0 && page !== "town") return [nav("town"),"町の地図に戻ると、空き区画と広場の位置を確認できます。",tourButton("town","町を見渡す")];
  if (step === 0) return [".village-map","広場を囲むのが町の施設です。空き区画では建築費を確認できます。まずは名簿で、遠征を任せる仲間を見てみましょう。",
    tourButton("roster",team.phase === "prep" && team.decisionWeek !== state.week ? "今週の自動出発を止めて名簿へ" : "冒険者名簿へ")];
  if (step === 1 && page !== "roster") return [nav("roster"),"冒険者名簿を開いて、仲間の職業と体調を確認しましょう。",tourButton("roster","冒険者名簿へ")];
  if (step >= 1 && step <= 4 && (team.phase !== "prep" || team.leaveWeek === state.week)) {
    if (step === 1 && team.phase !== "prep") return [".roster-card","各カードに職業・HP・MPが載っています。この隊はすでに依頼を受けました。今回は伝書と帰還を見届け、編成は次の出発前に試せます。",tourButton("mail","この隊の伝書へ")];
    if (team.phase !== "prep") return [nav("mail"),"この隊はすでに出発しました。伝書を読み、帰還後は帳簿を確認しましょう。",tourButton("mail","この隊の伝書へ")];
    return [nav("hall"),"この隊は今週は休暇です。翌週、出発前に編成できます。",page === "hall" ? "" : hall];
  }
  if (step === 1) return [".roster-card","カードで職業・HP・MPを確認します。「人物詳細・育成」では特技も読めます。準備ができたら編成を開きましょう。",tourButton("prepare","パーティーを編成する")];
  if (step === 2 && modal === "prepare") return [".pick-list","隊員を1〜3人とリーダーを選びます。初めは編成済みの仲間と「安全第一」で進められます。下の「編成を保存」を押しましょう。",tourButton("locate-save","編成を保存の位置へ")];
  if (step === 2) return [nav("roster"),"出発準備を開き、遠征メンバーを確認して編成を保存しましょう。",tourButton("prepare","編成を開く")];
  if (step === 3) return page === "hall" && team === selected() ? ['.quest:not(:disabled)',"今週の依頼を1件選びます。薬草の採集依頼は危険度が低めです。必要な素材の数と報酬を比べて、依頼札を押しましょう。",tourButton("locate","依頼札の位置へ")] :
    [nav("hall"),"ホールの掲示板で、隊に任せる仕事を選びましょう。",hall];
  if (step === 4) return modal === "prepare" ? ['[data-action="depart"]',"行き先と補給費を確認し、「この編成で出発する」を押すと受注が確定します。",tourButton("locate","出発ボタンの位置へ")] :
    ['#management [data-action="prepare"]',"選んだ依頼の出発準備を開いて、隊を送り出しましょう。",tourButton("prepare","出発準備へ")];
  if (step === 5) {
    if (page !== "mail") return [nav("mail"),"伝書箱には隊の予定や探索中の相談が届きます。隊からの知らせを読んでみましょう。",tourButton("mail","伝書箱を開く")];
    return [team.trip?.pending ? '.comms [data-party="'+handbook.party+'"]' : ($("#management .morning-mail") ? "#management .morning-mail" : "#management .pane-intro"),"分岐の相談があれば、選択肢から返信できます。リーダーが自分で道を決めることもあります。読み終えたら帰還を見届けましょう。",tourButton("watch","帰還を見届ける")];
  }
  const settled = state.history.findLast(r => r.partyNumber === handbook.party && r.week >= handbook.tripWeek);
  if (!settled && team.trip?.pending && page === "mail") return ['.comms [data-party="'+handbook.party+'"]',"隊からの相談を読み、希望する行動を選んで返信しましょう。",""];
  if (!settled && team.phase === "explore") return [page === "hall" && selected() === team ? "#trip-progress" : nav("hall"),team.trip.pending ? "隊が返事を待っています。伝書に返信すると探索が進みます。" : "隊が探索を終えると帰還報告が届きます。ホールで荷物を確認し、途中で帰還を指示することもできます。",
    team.trip.pending ? tourButton("mail","伝書に返信する") : page === "hall" && selected() === team ? "" : hall];
  const live = team.phase === "report" && (!settled || settled === g.reportFor(state,team));
  const reportPage = live ? "hall" : "history";
  if (page !== reportPage || (live && selected() !== team)) return [nav(reportPage),"隊が町に帰りました。帰還報告の帳簿を開きましょう。",tourButton(reportPage,"帰還報告を開く")];
  const account = !live && settled ? '[data-report="'+settled.partyNumber+'-'+settled.week+'"] .accounts' : ".accounts";
  const retry = handbook.missedPrep && !g.anyAway(state) && live ? tourButton("next-prep","週を締めて手動編成を試す") : "";
  return [account,"納品と精算は帰還時に済んでいます。帳簿の「実額」で報酬・給与・合計収支を確認しましょう。過去の帳簿は「帰還記録」で読み返せます。",tourButton("finish","帳簿を確認して案内を終える")+retry];
}
let highlighted;
const tourMarkup = new WeakMap();
function refreshTutorial() {
  const inPrep = modal === "prepare" && [2,4].includes(handbook.step) && tourHere();
  const host = $(inPrep ? "#dialog-tutorial" : "#tutorial");
  $("#tutorial").hidden = handbook.status !== "active" || !!modal;
  $("#dialog-tutorial").hidden = !inPrep;
  highlighted?.classList.remove("tour-target");
  highlighted = null;
  if (host.hidden) return;
  const [selector,copy,controls] = tourHint();
  highlighted = $(selector);
  highlighted?.classList.add("tour-target");
  if (handbook.step === 6 && page === "history") {
    const archive = highlighted?.closest?.("details");
    if (archive) archive.open = true;
  }
  const html = '<div class="tour-heading"><small>初回案内 '+(handbook.step+1)+' / '+tourSteps.length+'</small><b>'+tourSteps[handbook.step]+'</b></div><p>'+copy+'</p><div class="actions">'+controls+
    action("tour-pause","中断","text-btn",'aria-label="案内を中断する"')+'</div>';
  if (tourMarkup.get(host) !== html) {
    host.innerHTML = html;
    tourMarkup.set(host,html);
  }
}
function showTourTarget(selector) {
  (selector ? $(selector) : highlighted)?.scrollIntoView?.({block:"center",inline:"nearest"});
}
function tourGo(id) {
  if (handbook.status !== "active") return;
  const team = tourTeam();
  if (id === "locate" || id === "locate-save") return showTourTarget(id === "locate-save" ? '[data-action="keep-party"]' : null);
  if (id === "finish") {
    handbook.status = "done";
    refreshTutorial(); save(); toast("初回案内を終えました。遊び方はいつでも開けます。"); return;
  }
  if (id === "next-prep") {
    g.nextWeek(state);
    lastWorldTick = performance.now();
    handbook.step = 0;
    handbook.missedPrep = false;
    id = "roster";
  }
  if (id === "roster") {
    if (handbook.step === 0 && g.morningPlans(state).some(p => p.team === team)) g.holdDeparture(state,team);
    handbook.step = 1;
  } else if (id === "prepare") {
    if (team.phase !== "prep" || team.leaveWeek === state.week) return;
    if (handbook.step === 1) handbook.step = 2;
    if (selected() !== team) navigate("roster",{party:handbook.party});
    showModal("prepare"); save(); return;
  } else if (id === "mail" && handbook.step < 5) { handbook.missedPrep = true; handbook.step = 5; handbook.tripWeek = team.trip.week; }
  else if (id === "watch") handbook.step = 6;
  navigate(id === "watch" ? (team.phase === "prep" ? "history" : "hall") : id,{party:handbook.party});
  save(); showTourTarget();
}

function topbar() {
  const profile = state.guildProfile;
  document.title = profile.name + " ｜ ギルド運営手帳";
  $("#top").innerHTML = `<div class="village-title">${drawEmblem(profile.emblem)}<div><small>${esc(profile.name)}</small><h1>木もれびの里</h1></div></div>
    <div class="balances"><div class="status-cell"><small>${icon("sun",15)} 暦</small><b>${1+g.ageYears(g.calendarDate(state))}年目・第${state.week}週</b><span id="world-time">${clockText()}</span></div>
    <div class="status-cell"><small>${icon("coin",15)} ギルド金庫</small><b>${money(g.guildGold(state))}</b></div>
    <div class="status-cell"><small>${icon("flag",15)} ギルドランク</small><b>${g.guildStanding(state).grade}</b></div></div>
    <div class="top-actions">${worldPauseButton()}${action("help",icon("help",17)+" 遊び方","btn guide-help")}</div>
    ${state.raids.active || state.raids.warning ? action("nav",state.raids.active ? "襲撃中 ・ 町を見守る" : "襲撃予告 ・ 町で確認","raid-link text-btn",'data-id="town"') : ""}`;
}
function questCard(id) {
  const q = g.quests[id], chosen = selected().quest === id, taken = g.claimed(state, id, selected());
  const locked = selected().party.length && !g.partyQualifies(state,selected().party,q.rank);
  return `<button type="button" class="quest ${chosen ? "selected" : ""}" data-action="quest" data-id="${id}" aria-pressed="${chosen}" ${taken || locked?"disabled":""}>
    <span class="item-art ${q.item}">${asset(q.item)}</span>
    <span class="quest-body"><span class="quest-label">${tag(g.questKinds[q.kind]+"依頼",q.item === "herb"?"mint":"lavender")}<span class="stars" aria-label="難度">${q.risk==="低"?"★":id==="order"?"★★★":"★★"}</span></span>
    <strong>${q.name}${taken?"（受注済み）":""}</strong><span class="quest-desc">${q.note} 必要階級：${esc(g.rankLabel(state,q.rank))}${locked?"（編成の階級不足）":""}</span></span>
    <span class="selection">${chosen ? icon("check",13) : ""}</span>
    <span class="quest-meta"><span>${icon(q.item==="herb"?"leaf":"gem",15)}${g.items[q.item].name} ×${q.count}</span><span>${icon("clock",15)}今週中</span><span class="${q.risk==="低"?"calm":"risk"}">${icon("shield",15)}危険度 ${q.risk}</span><b>${icon("coin",17)}${money(q.reward)}</b></span></button>`;
}
function board() {
  const list = g.postedQuests(state);
  const prepare = action("prepare",icon("pack",17)+" 出発準備へ","primary");
  const openSubs = (state.territories?.subjugations || []).filter(q => q.status === "open" || q.status === "assigned");
  return `<section class="board">${title("scroll","今週の依頼",`<div class="actions">${cap(list.length+" 件")}${prepare}</div>`)}
    <div class="quests">${list.map(questCard).join("")}</div>${openSubs.length ? subjugationBoardList(openSubs) : ""}</section>`;
}
const moraleText = p => `士気 ${p.morale} / 100（能力 ×${g.moraleMultiplier(p).toFixed(1)}）`;
function partyRow(id, u) {
  const p = who(id), max = g.outfittedStat(state,p, "hp"), leader = (selected().trip?.leader || selected().leader) === id;
  const hp = u?.hp ?? g.currentHP(state,p);
  return `<div class="party-row">${portrait(p, "face-"+p.job)}<div class="member"><div class="name-line"><b>${esc(p.name)}</b>${leader?tag(icon("crown",11)+"リーダー","gold"):""}<small>Lv.${p.level}</small></div>
    <p>${g.jobName(p.job,p.sex)}<i>・</i>${g.traits[p.trait]}${u && u.state!=="ok"?" ・"+names[u.state]:""}${selected().trip?.fight?.shaken[id] ? " ・動揺" : ""}</p>
    <div class="hp"><i><em style="width:${100*hp/max}%"></em></i><small>HP ${hp}/${max}</small></div><small>MP ${u?.mp ?? g.currentMP(p)}/${g.maxMP(p)} ・ ${lifeStatus(p)}<br>${moraleText(p)}</small>${action("gambits","戦術オーダー","text-btn",`data-id="${id}" aria-label="${esc(p.name)}の戦術オーダーを編集"`)}</div></div>`;
}
function partyPanel() {
  const preparing = selected().phase === "prep", t = selected().trip, party = preparing ? selected().party : t.unit.map(u=>u.id);
  return `<section class="panel party-panel"><div class="panel-heading"><h2>${icon("team",22)}遠征パーティー</h2>${cap(party.length+" / 3")}</div>
   <div class="party-members">${party.map(id=>partyRow(id, preparing?null:t.unit.find(u=>u.id===id))).join("") || '<p class="muted">冒険者を編成してください。</p>'}</div>
   <div class="party-bottom"><div class="policy-line"><span>${icon("flag",16)}探索方針</span><b>${g.policies[selected().policy]}</b></div>
   ${preparing ? "" : action("nav",icon("team",17)+" 名簿を見る","btn wide",'data-id="roster"')}${preparing&&!who("shion")?action("nav","雇用候補：狩人シオン "+icon("chevron",12),"text-btn roster-link",'data-id="roster"'):""}</div></section>`;
}
function townSnippet() {
  const facilities = [["guild","ギルド"],["forge","鍛冶屋"],["inn","宿屋"],["plaza","広場"],["house","民家"]];
  const chips = facilities.map(([id, name]) => {
    const up = id === "forge" ? state.research : state.unlocked;
    return `<figure>${asset(`chip_town_${id}_${up ? "up" : "normal"}`, "", up ? "発展後" : "通常")}<figcaption>${name}</figcaption></figure>`;
  }).join("");
  return `<section class="town-panel"><div class="toto-art">${asset("toto","","鍛冶見習いトトが金床で槌を振るう")}</div><div class="town-copy"><span class="small-kicker">${icon("hammer",14)} 町のたより</span><h3>${state.research?"トトの新作が完成！":"トトの鍛冶工房"}</h3><p>${state.research?"「鉱石のおかげで、いい刃が打てたよ！」":"「鉱石がひとつあれば、新しい刃を打てるよ！」"}</p>${action("open-shop","工房をのぞく "+icon("arrow",14),"text-btn",'data-id="hall"')}</div>
    <div class="town-chips">${chips}</div></section>`;
}
function metricsPanel() {
  const {grade,points,members,minimum,bonus,score,next} = g.guildStanding(state);
  const rank = esc(g.rankLabel(state,g.seniorRank));
  const feats = state.guildProgress.feats;
  const progress = next ? `<h3>ランク${next.name}への条件</h3>
    <ul><li>偉業ポイント　${points} / ${next.points}点</li><li>「${rank}」以上の所属冒険者　${members} / ${next.members}人</li>
    <li>ギルド評価　${score} / ${next.score}</li></ul><p>昇格で掲示される依頼「${g.quests[next.quest].name}」</p>` :
    `<p>目標のランクCに到達しました。「${rank}」以上の所属冒険者は${members}人です。</p>`;
  return `<section class="panel padded metrics-panel">${title("chart","ギルドランク"+grade)}
    <div class="metric-mini">${labels.map((label,i)=>`<div><small>${label}</small><b>${state.metrics[i]}</b></div>`).join("")}</div>
    ${progress}<p class="fine">ギルド評価 ${score}（上限100）。4指標の最低値 ${minimum} に実績加点 ${bonus} を加算。偉業1点につき＋1（最大20）、上位階級の所属1人につき＋4（最大8）。</p>
    <details id="guild-feats"><summary>偉業ポイントの内訳（計${points}点）</summary>${feats.length ?
      `<ul class="logs">${feats.map(e=>`<li><small>第${e.week}週</small>${esc(e.message)}　＋${e.points}点</li>`).join("")}</ul>` :
      "<p>踏破、ボス討伐、襲撃の撃退、ヌシ討伐、昇級試験の合格がここに記録されます。</p>"}</details></section>`;
}
function guildCharter() {
  const { name, purpose, policy, emblem } = state.guildProfile;
  return `<section class="guild-charter"><div class="charter-sign">${drawEmblem(emblem)}<h2>${esc(name)}</h2></div>
    ${action("guild-settings", icon("edit",15)+" ギルド設定", "btn")}
    <dl><div><dt>目的</dt><dd>${esc(purpose) || "未設定"}</dd></div><div><dt>方針</dt><dd>${esc(policy) || "未設定"}</dd></div></dl></section>`;
}
function partyBoard(inHall) {
  const cards = teams().map((team, index) => {
    const status = team.leaveWeek === state.week ? "休暇中" : team.questOffer ? "受注の相談中" : team.phase === "prep" ? "出発前" : team.phase === "report" ? "帰還済み" :
      team.trip.pending?.type === "crisis" ? "緊急通信" : team.trip.pending ? "伝書・返信待ち" :
      team.trip.rescue ? rescueStatus(team.trip) : team.trip.paused ? "一時停止" : "遠征中";
    return action("party", `<strong>${teamBadge(team)}</strong><span>${status} ・ ${team.wallet} G${team.pendingFormation ? " ・ 編成予約あり" : ""}</span><small>${team.party.map(id => esc(who(id).name)).join("・") || "未編成"}</small>`,
      "team-card", `data-id="${index+1}" aria-pressed="${inHall && team === selected()}"`);
  }).join("");
  const price = g.unlockCost(state);
  const unlock = inHall && teams().length < g.maxParties ? action("unlock-party",
    `第${teams().length+1}隊を開設 ・ ${price} G`, "btn", g.guildGold(state) < price ? "disabled" : "") : "";
  const settings = inHall ? action("party-settings", icon("edit",15)+" 選択中の隊の設定", "btn") : "";
  return `<section class="team-board"><div class="section-title"><h2>${icon("team",20)}${inHall?"遠征隊の管理":"今週の出発・帰還"}</h2><div class="actions">${inHall && selected().phase !== "prep" ? action("prepare","次回の編成を変更","btn") : ""}${settings}${unlock}</div></div><div class="team-list">${cards}</div>${teams().map(rescueNotice).join("")}${inHall ? partyInventory() + morningControls() : morningLetters(true)}${!inHall && waitingLetters().length ? waitUntilNextWeek() : ""}</section>`;
}
function morningControls() {
  const team = selected(), resting = team.leaveWeek === state.week;
  const plan = g.morningPlans(state).find(p => p.team === team);
  const options = Object.entries(g.priorities).map(([id,name]) =>
    `<option value="${id}" ${team.priority === id ? "selected" : ""}>${name}</option>`).join("");
  return `<div class="morning-orders"><label>今週の依頼で優先するもの <select id="morning-priority">${options}</select></label>
    ${action("quest-rules","自動受注の条件（"+(team.questRules ? "隊専用" : "ギルド共通")+"）")}
    ${action("guild-quest-rules","ギルド共通の条件")}
    ${team.questOffer ? questOfferLetter(team) : ""}
    ${team.phase === "prep" && team.party.length && !resting ? action("vacation","今週は隊を休ませる") : ""}
    ${resting && !g.anyAway(state) ? action("next","休暇を終えて翌週へ") : ""}
    ${plan ? `<p>${esc(plan.message)} ${action("hold","今週の自動判断を止める","text-btn",`data-party="${state.selectedParty}"`)}</p>` : ""}</div>`;
}
function questOfferLetter(team) {
  const offer = team.questOffer, q = g.quests[offer.quest], number = g.partyNumber(state,team);
  const attrs = `data-party="${number}"`;
  const taken = g.claimed(state,offer.quest,team);
  return `<article class="comms"><h3>${teamBadge(team)} ・ 受注の相談</h3>
    <p>${esc(who(team.leader)?.name || "隊長")}より「${esc(g.getDungeon(state, offer.dungeon)?.name || offer.dungeon)}の『${q.name}』は報酬${q.reward} G。${esc(offer.reason)}です。今週だけ引き受けてもよいですか？」</p>
    <p class="fine">${taken ? "他隊がすでに受注しました。" : "今週中に返信できます。返事がなければ見送ります。"}</p>
    <div class="actions">${action("allow-quest","今回だけ許可","primary",attrs+(taken ? " disabled" : ""))}${action("decline-quest","見送る","btn",attrs)}</div></article>`;
}
function questRulesForm(guild) {
  const team = selected(), rules = (guild ? state.guildQuestRules : g.questRulesFor(state,team)) || {};
  const number = (key,label,min) => `<label>${label}<input type="number" name="${key}" min="${min}" step="1" placeholder="指定なし" value="${rules[key] ?? ""}"></label>`;
  return modalHead("flag",guild ? "ギルド共通の自動受注条件" : teamName(team)+"の自動受注条件")+
    `<form id="quest-rules-form"><p>${guild ? "隊専用の条件を作っていない隊に適用します。" : "保存すると、この隊専用の条件になります。"}</p>
    <div class="form-pair">${number("maxGap","危険度の上限（平均Lv.からの格上幅）",0)}${number("minReward","最低報酬（G）",0)}
    ${number("maxDepth","行き先の最深層（層まで）",1)}${number("maxDistance","町からの片道距離（日まで）",1)}</div>
    <p class="fine">格上幅0は同格まで。推奨Lv.は行き先の難度に、依頼の危険度が中なら1、高なら2を加えます。</p>
    <fieldset><legend>依頼の種類</legend><div class="form-pair">${Object.entries(g.questKinds).map(([id,name]) =>
      `<label>${name}<select name="${id}">${options({normal:"通常",prefer:"優先",avoid:"避ける"},rules.kinds?.[id] || "normal")}</select></label>`).join("")}</div></fieldset>
    <fieldset><legend>出発を見送る体調</legend><label><input type="checkbox" name="fullHP" ${rules.fullHP ? "checked" : ""}>負傷・HPが満タンでない仲間がいる</label>
    <label><input type="checkbox" name="fullMP" ${rules.fullMP ? "checked" : ""}>疲労・MPが満タンでない仲間がいる</label></fieldset>
    <p class="fine">範囲内では優先する種類、今週の優先条件、隊長の性格の順で選びます。「安全第一」などの探索方針は出発後の進み方に使います。</p>
    <div class="actions"><button type="submit" class="primary">条件を保存</button>
    ${action("reset-quest-rules",guild ? "共通条件を解除" : "ギルド共通に戻す","btn")}</div></form>`;
}
function specialVisitLetters(thisWeekOnly) {
  const letters = state.morningMail.filter(n => n.specialVisit && (!thisWeekOnly || n.week === state.week));
  if (!letters.length) return "";
  return `<section class="special-visits"><h3>${icon("mail",17)} 特別な来訪</h3>
    ${letters.map(n => `<p><b>第${n.week}週 ・ ${esc(n.sender)}</b><br>${esc(n.message)}</p>`).join("")}</section>`;
}
function discoveryLetters(thisWeekOnly) {
  const letters = Object.values(state.discoveries).filter(n => n && (!thisWeekOnly || n.week === state.week)).reverse();
  if (!letters.length) return "";
  return `<section class="special-visits"><h3>${icon("compass",17)} 新天地の発見報告</h3>
    ${letters.map(n => `<p><small>第${n.week}週</small>　${esc(n.message)}</p>`).join("")}</section>`;
}
function territoryLetters(thisWeekOnly) {
  const all = state.territories?.reports || [];
  const list = thisWeekOnly
    ? all.filter(r => r.week === state.week && ["hyakki","approach","spawn","growth","danger","spillover","scout","subjugation","fort-sos","fort-repel","fort-attack","fort-supply","fort-stabilize","fort"].includes(r.kind)).slice(0, 6)
    : all.slice(0, 20);
  if (!list.length) return "";
  const urgent = list.some(r => ["hyakki","approach","danger","spillover","fort-sos","fort-attack","fort-supply"].includes(r.kind));
  return `<section class="${urgent ? "raid-bulletin territory-mail" : "special-visits territory-mail"}"><h3>${icon("compass",17)} 生息域・砦・接近脅威の伝書</h3>
    ${list.map(r => `<p><small>第${r.week}週 ・ ${esc(r.title)}</small><br>${esc(r.message)} ${r.territoryId ? action("territory","生息域・砦を見る","text-btn",`data-id="${r.territoryId}"`) : ""}</p>`).join("")}</section>`;
}
function morningLetters(thisWeekOnly) {
  const plans = g.morningPlans(state);
  const notices = state.morningMail.filter(n => !n.specialVisit && (!thisWeekOnly || n.week === state.week));
  if (!plans.length && !notices.length) return "";
  return `<section class="morning-mail"><h3>${icon("mail",17)} 週初めの伝書</h3>${plans.map(({team,message}) =>
    `<p>${who(team.leader) ? portrait(who(team.leader),"mail-face") : ""}<b>${teamName(team)}</b>　${esc(message)} ${action("hold","今週の自動判断を止める","text-btn",`data-party="${g.partyNumber(state,team)}"`)}</p>`).join("")}
    ${plans.length ? '<small>週初めの支度は標準で12秒です。判断を止めると、その週は手動で指示できます。</small>' : ""}
    ${notices.map(n => `<p><small>第${n.week}週 ・ ${n.sender ? esc(n.sender) : teamName(teams()[n.partyNumber-1])}</small>　${esc(n.message)}</p>`).join("")}</section>`;
}
function lifeStatus(p) {
  return `死亡 ${p.deaths}/${g.deathThreshold(state)}回` + (p.deaths >= g.deathThreshold(state)-1 ? "（次は永久消失）" : "") +
    (p.injury ? ` ・ ${esc(p.injury.kind)}（第${p.readyWeek}週復帰）` : "") +
    (p.recovery?.pregnancy ? ` ・ 妊娠療養（第${p.recovery.pregnancy}週復帰）` : "");
}
function returnEstimate(team) {
  const t = team.trip;
  if (t.rescue) return rescueStatus(t) + " ・ 救出後に帰還";
  if (t.pending) return "返信待ち ・ 帰還時期は返信後に更新";
  if (t.paused || state.clock.paused || urgent()) return "一時停止中 ・ 帰還時期は再開後に更新";
  const rooms = g.tripRooms(t);
  // Count walking beats to the nearest exit along the currently open routes.
  let next = [t.node], steps = 0;
  const visited = new Set();
  while (next.length && !next.some(id => rooms[id].event === "exit")) {
    const following = [];
    for (const id of next) {
      if (visited.has(id)) continue;
      visited.add(id);
      const routes = rooms[id].next;
      following.push(...(id === t.node && routes.includes(t.route) ? [t.route] : routes));
    }
    next = following;
    steps++;
  }
  return "帰還まで最短" + steps + "歩（移動約" + steps*2/stepSpeed(team) + "秒＋戦闘・相談）";
}
function assignmentHint(p) {
  const fort = g.fortOfMember(state, p.id);
  if (fort) return g.fortSites[fort.territoryId].name + "に配置中（編成不可）";
  const owner = teams().find(team => team.party.includes(p.id));
  const reserved = g.reservedBy(state,p.id,selected());
  let status = "在町";
  if (owner?.phase === "explore") status = teamName(owner) + "・探索中 ・ " + returnEstimate(owner);
  else if (owner && owner !== selected()) status += " ・ "+teamName(owner)+"から移籍";
  if (p.leaveWeek === state.week) status += " ・ 今週は休暇";
  else if (g.fitWeek(p) > state.week) status += " ・ 第"+g.fitWeek(p)+"週から出発可";
  return reserved ? status + " ・ "+teamName(reserved)+"で予約済み" : status;
}
const waitingLetters = () => teams().filter(team => team.phase === "explore" && team.trip.pending);
const waitUntilNextWeek = () => `<p class="fine">翌週になると、今週受注したすべての依頼が納品期限を過ぎます。</p>` + action("next","返信せず翌週へ","btn");
const deadlineText = c => `第${c.expiresWeek}週の始めまでに返事がなければ、リーダーが判断します。`;
const choiceLabel = (id, trip) => choiceText[id] ?? g.tripRooms(trip)[id].name + "へ進む";
function charEventLinesMarkup(lines) {
  return (lines || []).map(line => {
    if (!line.speakerId) return `<p class="char-event-narration">${esc(line.text)}</p>`;
    const actor = eventActor(line.speakerId);
    return `<div class="speech char-event-line">${actor ? portrait(actor, "mail-face") : ""}<div><b>${esc(line.speakerName)}</b><p>${esc(line.text)}</p></div></div>`;
  }).join("");
}
function charEventModal() {
  const ce = state.characterEvents || { active:null, queue:[], history:[] };
  if (resolvedCharEvent) {
    const rec = resolvedCharEvent;
    const kind = g.characterEventKinds[rec.kind] || { name:"町の出来事", tag:"出来事" };
    const nextPending = g.activeCharacterEvent(state);
    return modalHead("mail", esc(rec.title)) + `<div class="char-event-dialog">
      <p class="char-event-meta"><span class="char-event-tag kind-${esc(rec.kind)}">${esc(kind.name)}</span><span>第${rec.week}週</span>${rec.context ? `<span>${esc(rec.context)}</span>` : ""}</p>
      <div class="char-event-script">${charEventLinesMarkup(rec.lines)}</div>
      <section class="char-event-outcome">
        <h4>${rec.status === "skipped" ? "スキップした出来事" : "選んだ対応：" + esc(rec.choiceLabel)}</h4>
        ${rec.replyLines?.length ? `<div class="char-event-script">${charEventLinesMarkup(rec.replyLines)}</div>` : ""}
        ${rec.effectsText?.length ? `<ul class="char-event-effects">${rec.effectsText.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="fine">${rec.status === "skipped" ? "この出来事は見送りました。" : "穏やかなひとときを過ごしました。"}</p>`}
      </section>
      <div class="actions">${action("close","閉じる","primary")}${nextPending ? action("char-event-open","次の出来事を読む","btn",`data-id="${esc(nextPending.id)}"`) : ""}</div>
    </div>`;
  }
  const ev = (ce.active && (!activeCharEventId || ce.active.id === activeCharEventId))
    ? ce.active
    : ce.queue.find(e => e.id === activeCharEventId) || ce.active;
  if (!ev) return modalHead("mail", "町の出来事") + `<p class="fine">現在表示できる出来事はありません。</p><div class="actions">${action("close","閉じる","primary")}</div>`;
  const kind = g.characterEventKinds[ev.kind] || { name:"町の出来事", tag:"出来事" };
  const choicesMarkup = ev.choices?.length
    ? `<section class="char-event-choices"><h4>どう応える？</h4><div class="char-choice-list">${ev.choices.map(c =>
        action("char-event-choose", `<strong>${esc(c.label)}</strong><small>${esc(c.hint || "")}</small>`, "catalog-item char-choice-btn", `data-id="${esc(ev.id)}" data-choice="${esc(c.id)}"`)
      ).join("")}</div></section>`
    : `<div class="actions">${action("char-event-choose","見届ける","primary",`data-id="${esc(ev.id)}" data-choice="ack"`)}</div>`;
  return modalHead("mail", esc(ev.title)) + `<div class="char-event-dialog">
    <p class="char-event-meta"><span class="char-event-tag kind-${esc(ev.kind)}">${esc(kind.name)}</span><span>第${ev.week}週</span>${ev.context ? `<span>${esc(ev.context)}</span>` : ""}</p>
    <div class="char-event-script">${charEventLinesMarkup(ev.lines)}</div>
    ${choicesMarkup}
    <div class="actions char-event-foot">${action("char-event-skip","スキップ","btn",`data-id="${esc(ev.id)}"`)}${action("close","あとで読む","text-btn")}</div>
  </div>`;
}
function charEventHistoryList(entries) {
  return `<ul class="char-event-history">${entries.map(h => {
    const kind = g.characterEventKinds[h.kind] || { tag:"出来事" };
    const outcome = h.status === "skipped" ? "スキップ" : (h.effectsText?.length ? h.effectsText.join("・") : esc(h.choiceLabel));
    return `<li><div class="char-hist-head"><span class="char-event-tag kind-${esc(h.kind)}">${esc(kind.tag)}</span><b>第${h.week}週 ・ ${esc(h.title)}</b>${action("char-event-review","読み返す","text-btn",`data-id="${esc(h.id)}"`)}</div>
      <small>${h.status === "skipped" ? "見送り（スキップ）" : "選択：" + esc(h.choiceLabel) + (h.effectsText?.length ? " ／ " + esc(h.effectsText.join("・")) : "")}</small></li>`;
  }).join("")}</ul>`;
}
function characterEventMailboxSection() {
  const sum = g.characterEventSummary(state);
  const pending = [...(sum.active ? [sum.active] : []), ...(state.characterEvents?.queue || [])];
  if (!pending.length && !sum.historyCount && !sum.rumorCount) return "";
  const pendingHtml = pending.map(ev => {
    const kind = g.characterEventKinds[ev.kind] || { tag:"出来事" };
    const faces = (ev.actors || []).map(id => eventActor(id)).filter(Boolean).slice(0, 2).map(p => portrait(p, "mail-face")).join("");
    return `<article class="char-event-card"><div class="char-notice-head"><span class="char-event-tag kind-${esc(ev.kind)}">${esc(kind.tag)}</span><h4>${esc(ev.title)} <small>第${ev.week}週</small></h4></div>
      <div class="char-notice-body">${faces ? `<div class="char-notice-faces">${faces}</div>` : ""}<p>${esc(ev.teaser)}</p></div>
      <div class="actions">${action("char-event-open","読む","primary",`data-id="${esc(ev.id)}"`)}${action("char-event-skip","スキップ","btn",`data-id="${esc(ev.id)}"`)}</div></article>`;
  }).join("");
  const rumorsHtml = sum.rumorCount ? `<details class="rules"><summary>集まった町のうわさ（${sum.rumorCount}件）</summary><ul>${sum.rumors.map(r => `<li><small>第${r.week}週</small>　${esc(r.text)}</li>`).join("")}</ul></details>` : "";
  const histHtml = sum.historyCount ? `<details class="rules"><summary>キャライベント履歴（${sum.historyCount}件）</summary>${charEventHistoryList(state.characterEvents.history.slice(0, 20))}</details>` : "";
  return `<section class="panel padded char-event-mailbox">${title("book","町の出来事・キャライベント",cap(g.characterEventRates[sum.rate]?.name || "控えめ"))}
    ${pendingHtml || '<p class="fine">いま届いている町の出来事はありません。</p>'}${rumorsHtml}${histHtml}</section>`;
}
function mailbox() {
  const pending = waitingLetters().map(team => {
    const t = team.trip, c = t.pending, sender = who(t.leader);
    const reply = g.choices(state,team).map(id => action("reply",choiceLabel(id,t),"btn",
      `data-party="${g.partyNumber(state,team)}" data-id="${id}"`)).join("");
    return `<article class="comms ${c.priority === "urgent" ? "urgent" : ""}"><h3>${teamBadge(team)} ・ ${c.type === "crisis" ? "緊急通信" : "分岐の相談"}</h3>
      <div class="speech">${portrait(sender)}<div><b>${esc(c.senderName ?? sender.name)}</b><p>${esc(c.line)}</p></div></div>
      <p>${g.quests[t.quest].name} ・ ${g.tripRooms(t)[t.node].name} ・ 薬 ${t.meds} 本</p>
      <p>${c.type === "crisis" ? lifeStatus(who(c.target)) : t.dungeon === "moss" ? "採集路は薬草2・鉱石1。岩場の近道は戦闘に勝つごとに鉱石2。" : ""} ${deadlineText(c)}</p>
      <div class="actions">${reply}</div></article>`;
  });
  const records = [...teams().filter(t => t.phase === "explore").map(t => ({
    ...t.trip, partyNumber:g.partyNumber(state,t) })), ...state.history];
  const archive = records.flatMap(r => r.log.filter(e => e.letter?.answer).map(e =>
    `<li>${who(r.leader) ? portrait(who(r.leader),"mail-face") : ""}<b>第${e.letter.answeredWeek ?? r.week}週 ・ ${teamBadge(teams()[r.partyNumber - 1])}</b>　${esc(e.letter.senderName ?? who(r.leader)?.name)}<p>${esc(e.letter.line)}</p><small>${esc(e.letter.decision || "返信済み")} ・ ${choiceLabel(e.letter.answer,r)}</small></li>`));
  const archiveTitle = records.some(r => r.log.some(e => e.letter?.decision)) ? "通信履歴" : "返信済み";
  const promotions = state.milestones.filter(e => e.guildGrade);
  const guildMail = promotions.length ? `<section class="panel padded">${title("mail","ギルド昇格の伝書")}
    ${promotions.map(e => `<p><small>第${e.week}週</small>　${esc(e.message)}</p>`).join("")}</section>` : "";
  return '<p class="pane-intro">隊から届いた相談に返信できます。</p>' +
    (teams().filter(team => team.questOffer).map(questOfferLetter).join("") + pending.join("") || '<p class="fine">返信を待っている隊はありません。</p>') +
    (pending.length ? waitUntilNextWeek() : "") + teams().map(rescueNotice).join("") + characterEventMailboxSection() + monsterEventBulletin() + territoryLetters(false) + discoveryLetters(false) + guildMail + huntBulletin() + raidBulletin() + specialVisitLetters(false) + morningLetters(false) +
    (archive.length ? `<details class="rules"><summary>${archiveTitle}（${archive.length}件）</summary><ul>${archive.join("")}</ul></details>` : "");
}
function hall() {
  if (selected().phase === "explore") return explore();
  if (selected().phase === "report") return report(g.reportFor(state, selected()),true);
  if (selected().leaveWeek === state.week) return `<section class="panel padded"><h2>今週は休暇です</h2><p>隊は町で休み、翌週のHP・MP回復量が増えます。</p></section>`;
  const newOrder = state.unlocked && state.history.length===1 && state.week===state.history[0].week+1;
  return `<div class="dashboard"><div class="left-col">${newOrder ? '<p class="fine">マルタから、ひとつ大きな注文が届きました。</p>' : ""}${board()}${townSnippet()}</div><div class="right-col">${partyPanel()}</div></div>`;
}
function ageLabel(p) {
  return g.species[p.species].name+" ・ "+p.age+"歳"+({female:" ・ 女性",male:" ・ 男性"}[p.sex] || "");
}
function ageDetails(p) {
  const r = g.species[p.species];
  const decline = r.decline === null ? "加齢による能力低下はありません。" :
    r.decline+"歳から年に"+r.annualLoss+"％ずつ基礎能力が低下します（累計上限75％）。";
  return `<section><h3>${ageLabel(p)}</h3><p>${r.description} ${decline}</p>
    <p>経験値倍率 ${Math.round(100*g.growthRate(p))}％ ・ 加齢による低下 ${p.frailty}％ ・ 寿命 ${r.lifespan}歳</p>
    <p>魔力 ${g.stat(p,"magic")} ・ 精神 ${g.stat(p,"spirit")} ・ 器用 ${g.stat(p,"dex")} ・ 対魔術防御 ＋${g.spellDefense(p)}</p>
    <small>${r.favored.length ? "得意職："+r.favored.map(id=>g.jobName(id,p.sex)).join("・")+"。 " : ""}魔力は魔術と回復、精神は最大MPと対魔術防御、器用は弓技に影響します。</small></section>`;
}
function yearLengthControl() {
  return `<label>1年の長さ <select id="year-length">${g.yearLengths.map(n =>
    `<option value="${n}" ${state.calendar.length === n ? "selected" : ""}>${n}週</option>`).join("")}</select></label>`;
}
const axes = {...g.effectNames,dex:"器用",magic:"魔力",spirit:"精神"};
function inheritanceText(p) {
  return [p.jobAffinity ? g.jobName(p.jobAffinity,p.sex)+"系の経験値＋5％" : g.jobName(p.job,p.sex)+"向き", g.traits[p.trait], p.aptitude && axes[p.aptitude]+"に素質",
    p.skillTalent && "家伝の技「"+g.abilities[p.skillTalent].name+"」"].filter(Boolean).join(" ・ ");
}
function relationshipPanel(p) {
  const spouse = g.spouseOf(state,p.id);
  const friends = [...state.roster,...state.alumni].filter(q => q !== p &&
    (!q.departure || q.departure.kind === "retired" || g.affinity(state,p.id,q.id)))
    .sort((a,b) => g.affinity(state,p.id,b.id)-g.affinity(state,p.id,a.id));
  return `<section><h3>好感度と家族</h3>
    ${p.parents ? `<p>${p.parents.map(id => esc(who(id).name)).join("と")}の子 ・ ${inheritanceText(p)}</p>` : ""}
    ${spouse ? `<p>配偶者　${esc(spouse.name)}。町で一緒に休暇を過ごすと、二人とも休暇の回復と士気＋2を得ます。</p>` : ""}
    <p class="fine">共闘・かばう・救出・酒場・休暇で親しくなります。好感度40から同じ敵への連携、かばい合い、帰還時の士気に効果があります。100になると町にいる成人同士が結婚できます。</p>
    <div class="training-rows">${friends.map(q => {
      const score = g.affinity(state,p.id,q.id), id = `data-id="${esc(q.id)}"`;
      const status = q.departure ? {retired:"引退",lost:"消失", missing:"行方不明",lifespan:"天寿"}[q.departure.kind] : "";
      return `<div><span><b>${esc(q.name)}</b>　${score} / 100 <small>${[q === spouse ? "配偶者" : "",status].filter(Boolean).join(" ・ ")}</small></span>
        ${g.canMarry(state,p.id,q.id) ? action("marry","結婚する","primary",id) :
        score < 100 && (!q.departure || q.departure.kind === "retired") ? action("give-gift","贈り物（"+g.giftCost+"G）","btn",id+(g.canGift(state,p.id,q.id) ? "" : " disabled")) : ""}</div>`;
    }).join("")}</div><small>贈り物は町にいる二人に週1回。好感度が12上がります。</small></section>`;
}
function familyPanel() {
  const households = new Map();
  function household(parents) {
    const key = [...parents].sort().join("|");
    if (!households.has(key)) households.set(key,{parents,children:[]});
    return households.get(key);
  }
  for (const m of state.marriages) household(m.partners).week = m.week;
  for (const p of [...state.children,...state.roster,...state.alumni]) {
    if (p.parents) household(p.parents).children.push(p);
  }
  const retired = state.alumni.filter(p => p.departure.kind === "retired");
  const departed = p => ({lost:"（消失）",lifespan:"（天寿）",retired:"（引退）"})[p.departure?.kind] || "";
  function childRow(p) {
    const inTown = state.children.includes(p), adult = p.age >= g.species[p.species].adult;
    const status = inTown ? g.childStage(p) : departed(p) || "所属冒険者";
    return `<li data-person="${esc(p.id)}"><b>${esc(p.name)}</b> ・ ${ageLabel(p)} ・ ${status}
      ${inTown ? `<small>${inheritanceText(p)} ・ ${g.species[p.species].adult}歳から入団</small>` : ""}
      ${inTown && adult ? action("enlist-child","ギルドに迎える","btn",`data-id="${esc(p.id)}" ${g.weekStarted(state) ? "disabled" : ""}`) : ""}</li>`;
  }
  return `<details class="panel padded" id="family-panel"><summary>家系図と町の子供</summary>
    <p>夫婦がそろって町にいると、子供が生まれることがあります。幼年期・少年期・見習いを経て、種族ごとの成人年齢から週初めに入団できます。</p>
    ${yearLengthControl()}
    ${[...households.values()].map(h => `<section><h3>${h.parents.map(id => { const p = who(id); return esc(p.name)+departed(p); }).join(" と ")}</h3>
      ${h.week ? `<small>第${h.week}週に結婚</small>` : ""}
      ${h.children.length ? `<ul>${h.children.map(childRow).join("")}</ul>` : "<p>子供の記録はまだありません。</p>"}</section>`).join("")}
    ${retired.length ? `<h3>引退した住人</h3>${retired.map(p => action("resident-family",esc(p.name)+"の交友","btn",`data-id="${esc(p.id)}"`)).join(" ")}` : ""}
    </details>`;
}
function roster() {
  const candidate = !who("shion");
  const card = p=>{
    const visitor = !who(p.id), fort = visitor ? null : g.fortOfMember(state, p.id), resting = !fort && !g.available(state,p);
    const offer = visitor ? g.hireStatus(state,p) : null;
    const owner = teams().find(team => team.party.includes(p.id));
    const unit = owner?.trip?.unit.find(u=>u.id===p.id);
    const status = visitor?"雇用候補":fort?"砦配置・"+g.fortSites[fort.territoryId].name:p.leaveWeek === state.week?"休暇中":unit && owner.phase==="report" ? (unit.injury || unit.state==="severe"?"療養予定":"帰還") :unit && unit.state!=="ok" ? names[unit.state] :resting?"療養中":owner?teamName(owner)+(owner.phase==="explore"?"・遠征中":"・編成中"):"控え";
    return `<article class="panel roster-card" data-person="${esc(p.id)}">${tag(status,visitor||fort?"gold":resting?"rose":"mint")}${portrait(p)}
      <h2>${esc(g.formalName(p))}</h2><p>${g.jobName(p.job,p.sex)} ・ ${g.traits[p.trait]} ・ Lv.${p.level}</p><p>${ageLabel(p)}</p><p>階級　${esc(g.rankName(state,p))}</p>
      <div class="character-stats"><span>HP <b>${g.outfittedStat(state,p,"hp")}</b></span><span>攻 <b>${g.outfittedStat(state,p,"atk")}</b></span><span>防 <b>${g.outfittedStat(state,p,"def")}</b></span><span>速 <b>${g.outfittedStat(state,p,"spd")}</b></span></div>
      <p class="fine">${visitor?"採集時に薬草＋1個。契約時の週給 "+offer.wage+"G":resting && g.fitWeek(p)>state.week+(selected().phase==="report"?1:0)?"復帰予定：第"+g.fitWeek(p)+"週の始め":"経験値 "+p.xp+" / "+(20*p.level**2)+"　週給 "+g.weeklyWage(p)+"G"}</p>
      ${visitor ? "" : `<p class="fine">現在HP ${owner?.phase === "explore" ? unit.hp : g.currentHP(state,p)}/${g.outfittedStat(state,p,"hp")} ・ MP ${unit?.mp ?? g.currentMP(p)}/${g.maxMP(p)}<br>${moraleText(p)} ・ ${lifeStatus(p)}</p>`}
      ${p.backstory ? `<p class="backstory-excerpt">${esc(p.backstory)}</p>` : ""}
      ${visitor ? "" : action("character","人物詳細・育成","primary wide",`data-id="${p.id}" aria-label="${esc(p.name)}の人物詳細・育成"`)}
      ${offer?.reason ? `<p class="fine">${esc(offer.reason)}</p>` : ""}
      ${visitor?action("hire",offer.price+" G で雇う","btn wide",offer.reason?"disabled":""):action("prepare",icon("team",16)+" 編成する","btn wide")}</article>`;
  };
  return '<p class="pane-intro">仲間の得意な仕事を確かめて、今週の遠征を任せましょう。</p>'+
    `<div class="section-title"><h2>${icon("team")}所属冒険者 ${state.roster.length} 人</h2>${!who("custom")?action("create","＋ 自作冒険者を登録","btn"):""}</div><div class="roster-grid">${state.roster.map(card).join("")}</div>
    ${candidate ? `<h2>所属を希望する応募者</h2><div class="roster-grid">${card(g.recruit(state))}</div>` : ""}${visitorBoard()}${familyPanel()}`;
}
function examPanel(p) {
  const exam = g.examStatus(state,p);
  const focusNotes = {practice:"攻撃・防御", knowledge:"習得技の数・最大MP", record:"依頼参加回数", escort:"最深到達層・防御"};
  return `<section><h3>階級　${esc(g.rankName(state,p))}</h3>
    ${exam.next < state.ranks.names.length ? `<p>次の階級：${esc(g.rankLabel(state,exam.next))}</p>
      ${exam.requirements.length ? `<h4>受験条件</h4><ul>${exam.requirements.map(r =>
        `<li>${r.label}　${r.current} / ${r.needed}（${r.current >= r.needed ? "達成" : "あと"+(r.needed-r.current)}）</li>`).join("")}</ul>
        <p class="fine">戦力は装備・士気を含む攻撃・魔力・器用の最高値と防御の合計です。個人功績は依頼達成で2点、ボス討伐・襲撃防衛への貢献・合同討伐参加で各4点です。</p>` : ""}
      <p>${g.examFocuses[state.ranks.focus]}（${focusNotes[state.ranks.focus]}を審査）・ ${g.examLines[state.ranks.strictness]}<br>
      合格見込み ${exam.chance}% ／ 合格時の名声 ＋${exam.renown}</p>
      ${action("exam","昇級試験を受ける","btn",exam.reason?"disabled":"")}` : ""}
    ${exam.reason ? `<p class="fine">${esc(exam.reason)}</p>` : ""}</section>`;
}
let guestId, guestOffer;
function visitorBoard() {
  const visitors = g.visitorList(state), market = state.market;
  const ordered = visitors.filter(p => g.uniqueGuests[p.id]).concat(visitors.filter(p => !g.uniqueGuests[p.id]));
  return `<section class="panel padded guest-board" tabindex="-1">${title("team","今週の来訪者",cap("名声 "+g.fame(state)))}
    <p class="fine">複数のギルドで仕事をする冒険者です。週の前半はホールで会えます。専属契約を結ぶと所属冒険者として編成できます。週後半は一般冒険者向けの継続依頼に出発します。</p>
    <div class="guest-list">${ordered.map(p=>action("guest",portrait(p)+`<span><b>${g.uniqueGuests[p.id] ? "特別な来訪 ・ " : ""}${esc(p.name)}</b><small>${g.jobName(p.job,p.sex)} ・ ${esc(g.rankName(state,p))} ・ ${ageLabel(p)}</small>
      <small>${p.mission ? (p.mission.subjugationId ? esc(g.territoryDefs[p.mission.territoryId].name)+"へ早期討伐に出発中" : esc(g.getDungeon(state, p.mission.dungeon)?.name || p.mission.dungeon)+"で「"+g.quests[p.mission.quest].name+"」を受注中") : "ホールに滞在中"}</small></span>`,"btn",`data-id="${p.id}"`)).join("") || "今週の来訪者はいません。"}</div>
    <details><summary>訪問のうわさ</summary>${Object.values(state.discoveries).filter(n=>n?.rumor).map(n=>`<p>第${n.week}週　${esc(n.message)}</p>`).join("")}${(state.characterEvents?.rumors || []).slice(0, 8).map(r=>`<p>第${r.week}週　${esc(r.text)}</p>`).join("")}${state.registry.filter(p=>g.uniqueGuests[p.id]).map(p=>`<p>${g.jobName(p.job,p.sex)}${esc(p.name)}（${ageLabel(p)}）　${g.uniqueGuests[p.id].invitation}</p>`).join("")}</details>
    ${market.returns.length || market.gold ? `<details><summary>町に届いた分け前</summary>
      ${market.returns.map(r=>r.subjugation
        ? `<p>${esc(r.name)}が早期討伐「${esc(r.title)}」から帰還（${r.success ? "討伐成功・" + g.items[r.lootItem || "ore"].name + "1個と" + r.gold + "G" : "撤退"}）。</p>`
        : `<p>${esc(r.name)}が「${g.quests[r.quest].name}」から帰還。町に${g.items[g.quests[r.quest].item].name}1個と${r.gold}Gを納めました。</p>`).join("")}
      ${action("market",`金庫と倉庫へ（${market.gold}G・薬草${market.herb}・鉱石${market.ore}）`,"btn",market.gold || market.herb || market.ore ? "" : "disabled")}</details>` : ""}</section>`;
}
function guestDetail() {
  const p = g.visitorList(state).find(p=>p.id===guestId);
  if (!p) return modalHead("team","今週の訪問は終わりました");
  const status = g.scoutStatus(state,p,guestOffer);
  const unique = g.uniqueGuests[p.id];
  const visitStoryDone = unique ? state.characterEvents?.history?.find(h => h.templateId === "visit_" + p.id && h.status === "resolved") : null;
  return modalHead("team",esc(p.name)+"の登録票")+`<div class="character-detail"><section>
    ${portrait(p)}<p>${unique ? "特別な来訪者" : "一般冒険者"} ・ ${g.jobName(p.job,p.sex)} ・ ${g.traits[p.trait]} ・ Lv.${p.level}</p>
    <p>${esc(p.backstory || "他のギルドの仕事も引き受け、町を行き来している。")}</p>
    <p>得意技　${p.skills.map(id=>g.abilities[id].name).join("・")}</p>
    ${unique ? (visitStoryDone
      ? `<p class="fine">来訪時の語らい済み（${esc(visitStoryDone.choiceLabel)}） ${action("char-event-review","やり取りを読み返す","text-btn",`data-id="${esc(visitStoryDone.id)}"`)}</p>`
      : `<div class="actions">${action("unique-visit-talk","来訪者と話す（固有の出会い）","primary",`data-id="${esc(p.id)}"`)}</div>`) : ""}</section>
    <section><h3>専属契約の交渉</h3><p>この町で終えた依頼 ${p.contacts || 0}件 ・ ギルドの信用 ${state.metrics[1]}</p>
    ${status.negotiation ? `<p>タナカが交渉に同席しています（評価 ＋${status.negotiation}）。</p>` : ""}
    ${status.storyBonus ? `<p>来訪時のやり取りで好印象を得ています（評価 ＋${status.storyBonus}）。</p>` : ""}
    ${unique ? `<p>固有条件（${status.qualified ? "達成" : "未達成"}）　${unique.invitation}</p>` : ""}
    <label>提示する条件<select id="guest-offer">${Object.entries(g.offers).map(([id,o])=>
      `<option value="${id}" ${id===guestOffer?"selected":""}>${o.name} ${g.offerPrice(p,id)}G</option>`).join("")}</select></label>
    <p class="fine">階級・レベル・依頼や昇級の実績・希少さを支度金と週給に反映します。契約時の支度金は${status.price}G、週給は${status.wage}Gです。</p>
    ${action("scout","条件を提示する","primary",status.reason?"disabled":"")}
    ${status.reason && status.reason !== unique?.invitation ? `<p>${esc(status.reason)}</p>` : ""}</section>
    ${ageDetails(p)}${examPanel(p)}
    <section><h3>活動の履歴</h3>${p.career.slice().reverse().map(e=>`<p>第${e.week}週　${esc(e.message)}</p>`).join("") || "まだ記録がありません。"}</section></div>`;
}
let characterId;
function skillDescription(id,p) {
  const a = {...g.abilities[id]};
  if (p) for (const key of ["atk","def","spd","heal"]) a[key] = g.abilityPower(p,id,key);
  const effect = a.heal ? `行動時、傷を負った仲間で残りHPが最も低い1人を${a.heal}回復` :
    a.spd ? `行動順の速さ＋${a.spd}` : a.def ? `被攻撃時の防御＋${a.def}` : `攻撃時の攻撃力＋${a.atk}`;
  return (a.round ? `第${a.round}ラウンド以降、` : "") + effect +
    (a.feint ? `。扇で敵を惑わせ、その敵の次の一撃を最大${a.feint}ダメージ軽減` : "");
}
function debuffCare(p) {
  return Object.entries(p.debuffs || {}).map(([kind,bonus]) => {
    const symptom = g.debuffs[kind];
    if (!symptom) return "";
    const away = g.awayMember(state,p.id);
    const treated = p.treatment?.[kind];
    const service = kind === "pregnancy" ? "療養を発症から4週に短縮" : kind === "breakdown" ? "4週間の治療を開始" : "大聖堂で完治";
    const guidance = kind === "pregnancy" ? "大聖堂で療養を発症から4週に短縮できます。" :
      kind === "breakdown" ? "大聖堂で4週間の治療を受けられます。" : "大聖堂で完治できます。";
    const cure = treated ? "大聖堂で治療中" : state.town.landmark === "cathedral" ? action("cure-debuff",service+" ・ "+g.cureCost+" G","btn",
      `data-id="${kind}" ${away || g.guildGold(state)<g.cureCost ? "disabled" : ""}`) : guidance;
    const limb = symptom.limb ? action("fit-limb","からくり工房の"+symptom.limb+" ⭐"+g.prosthesisQuality(state)+"（補正＋"+g.prosthesisBonus(state)+"％） ・ "+g.limbCost+" G","btn",
      `data-id="${kind}" ${away || bonus>=g.prosthesisBonus(state) || g.guildGold(state)<g.limbCost || state.town.repairs.hall || state.town.smithReadyWeek>state.week ? "disabled" : ""}`) : "";
    const effect = symptom.axes.length ? symptom.axes.map(key=>axes[key]).join("・")+"が基礎値の"+(50+bonus)+"％" : "戦闘不可";
    const recovery = p.recovery?.[kind] ? " ・ 第"+p.recovery[kind]+"週に回復" : "";
    return `<div><b>${symptom.name}</b> ・ ${effect}${recovery}<div class="actions">${limb}${cure}</div></div>`;
  }).join("");
}
function nextJobs(job) {
  return g.treeJobs.filter(id => g.jobs[id].from?.includes(job));
}
function jobPanel(p,away) {
  const current = g.jobs[p.job], name = id => g.jobName(id,p.sex);
  if (current.tier == null) return `<section><h3>職業</h3><p>${name(p.job)}（固有職）</p></section>`;
  const row = id => {
    const job = g.jobs[id], {missing} = g.promotionStatus(p,id);
    const known = p.jobHistory.includes(id), skills = job.skills.map(key => g.abilities[key].name).join("・");
    const route = job.from ? `Lv.${g.tierLevels[job.tier]} ・ ${job.from.map(name).join("／")}から` : "レベル条件なし";
    const status = missing.length ? "あと必要な条件：" + missing.join(" ／ ") : away ? "帰還後に転職できます" : "転職できます";
    return `<div><span><b>${name(id)}</b> ・ ${job.specialty}<small>${known ? "経験済み" : route} ｜ 技：${skills}</small>
      <small>${status}</small></span>${action("promote",known ? "復職" : "転職","btn",
        `data-id="${id}" aria-label="${name(id)}に転職" ${away || missing.length ? "disabled" : ""}`)}</div>`;
  };
  const next = nextJobs(p.job);
  const others = g.tierNames.map((tier,i) => {
    const ids = [...g.treeJobs,...p.jobHistory.filter(id => g.jobs[id].tier === 0)].filter(id =>
      id !== p.job && !next.includes(id) && g.jobs[id].tier === i);
    return ids.length ? `<details class="rules" id="job-tier-${i}"><summary>${tier}（${ids.length}職）</summary><div class="training-rows">${ids.map(row).join("")}</div></details>` : "";
  }).join("");
  return `<section><h3>職業と転職</h3><p><b>${name(p.job)}</b>（${g.tierNames[current.tier]}） ・ ${current.specialty}</p>
    <p class="fine">経験した職：${p.jobHistory.map(name).join("・")}。町では別の下位職に就いたり、経験した職に戻ったりできます。</p>
    ${next.length ? `<h4>${name(p.job)}から進める職</h4><div class="training-rows">${next.map(row).join("")}</div>` : ""}
    <h4>ほかの転職先と条件</h4>${others}</section>`;
}
function characterProgress(p) {
  const fort = g.fortOfMember(state, p.id);
  const away = g.awayMember(state,p.id), points = g.freePoints(p);
  const fortBanner = fort ? `<section class="fort-member-banner"><h3>${icon("shield",16)} 砦に配置中（街を離れています）</h3>
    <p>現在 <strong>${esc(g.fortSites[fort.territoryId].name)}</strong>（${esc(g.territoryDefs[fort.territoryId].name)}）の守り手として赴任中です。遠征編成や街での育成・転職を行うには配置を解除してください。</p>
    <div class="actions">${action("recall-fort","街へ呼び戻す","primary",`data-territory="${fort.territoryId}" data-person="${p.id}"`)}${action("territory","配置先の砦を見る","btn",`data-id="${fort.territoryId}"`)}</div></section>` : "";
  const rows = Object.entries(g.statGains).map(([key,gain]) =>
    `<div><span>${g.effectNames[key]} <b>${g.outfittedStat(state,p,key)}</b><small>配分 ${p.allocation[key]} pt</small></span>
      ${action("allocate",`＋${gain}`,"btn",`data-id="${key}" aria-label="${g.effectNames[key]}に1ポイント配分" ${away || !points ? "disabled" : ""}`)}</div>`).join("");
  const learned = p.skills.map(id => `<li><b>${g.abilities[id].name}</b>　${skillDescription(id,p)}</li>`).join("");
  const choices = g.learnableSkills(p,state).filter(id => !p.skills.includes(id)).map(id =>
    `<div><span><b>${g.abilities[id].name}</b><small>${skillDescription(id,p)}</small></span>${action("learn-ability","習得","btn",
      `data-id="${id}" aria-label="${g.abilities[id].name}を習得" ${away || p.skills.length >= g.skillLimit ? "disabled" : ""}`)}</div>`).join("");
  const counts = new Map();
  for (const e of p.career) if (e.quest) counts.set(e.quest,(counts.get(e.quest) || 0) + 1);
  return fortBanner + ageDetails(p) + relationshipPanel(p) + examPanel(p) + `<section><h3>能力配分 <small>残り ${points} pt</small></h3>
    <p>${g.jobName(p.job,p.sex)} ・ Lv.${p.level} ・ 経験値 ${p.xp} / ${20*p.level**2}</p>
    <p class="fine">${fort ? "砦に配置中です。育成は配置解除後にできます。" : away ? "遠征中です。育成は帰還後にできます。" : "1レベルにつき2ポイント。表示値には装備と士気の効果も含みます。"}</p>
    <p>${moraleText(p)}。士気70以上で能力1.1倍、30以下で0.9倍。依頼達成で＋6、未達で−4、負傷して帰るとさらに−4。週末に町にいる仲間は、士気の高い人が低い人より多いと満足度＋1、少ないと−1。</p>
    <div class="training-rows">${rows}</div>
    ${action("reset-allocation",`配分を戻す（${g.resetCost} G）`,"btn",away || !state.allowStatReset || !g.spentPoints(p) || g.guildGold(state) < g.resetCost ? "disabled" : "")}
    ${state.allowStatReset ? "" : '<small>ギルド設定で振り直しが無効です。</small>'}</section>
    <section><h3>スキル <small>習得 ${p.skills.length} / ${g.skillLimit} 枠</small></h3><ul>${learned}</ul>
    <p class="fine">技は現在の職で習得し、転職後も使えます。習得枠は全職共通です。家伝の技は職を問わず、通常の空き枠で習得できます。学院があると、対象の職では上位技も先修できます。</p>
    ${choices ? `<h4>現在習得できる技</h4><div class="training-rows">${choices}</div>` : "<p>この職業の技はすべて習得済みです。</p>"}
    </section>${jobPanel(p,away)}
    <section><h3>健康と引退</h3><p>${lifeStatus(p)}。死亡${g.deathThreshold(state)}回で永久消失します。</p>
    ${debuffCare(p)}
    ${action("retirement","引退について相談する","btn",away ? "disabled" : "")}</section>
    <section><h3>歩みの記録</h3><p>最深到達　${g.deepest(p) ? "第"+g.deepest(p)+"層" : "未記録"}</p>
    <p>依頼参加　${[...counts].map(([quest,n])=>g.quests[quest].name+" ×"+n+"回").join(" ／ ") || "未記録"}</p>
    <ol class="logs career-log">${[...p.career].reverse().map(e=>`<li><small>第${e.week}週</small><span>${esc(e.message)}</span></li>`).join("") || "<li>まだ記録がありません。</li>"}</ol></section>`;
}
function gambitEditor() {
  const p = who(characterId);
  const select = (index,field,label,choices,current) =>
    `<label>${label}<select data-rule="${index}" data-field="${field}">${Object.entries(choices).map(([id,name]) =>
      `<option value="${esc(id)}" ${String(current) === id ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
  const rows = p.gambits.map((r,i) => {
    const hasSubject = ["hp","status"].includes(r.condition);
    const control = (cmd,label,disabled) => action("rule-"+cmd,label,"btn",`data-id="${i}" aria-label="${i+1}番を${label}" ${disabled ? "disabled" : ""}`);
    const pool = g.subjects(state,r);
    if (r.condition === "status") delete pool.foe;
    return `<li><div class="rule-head"><b>優先 ${i+1}</b><div class="actions">${control("up","上へ",!i)}${control("down","下へ",i === p.gambits.length-1)}${control("remove","削除")}</div></div>
      <div class="rule-fields">${select(i,"condition","条件",g.conditions,r.condition)}
      ${hasSubject ? select(i,"subject","誰が",pool,r.subject) : ""}
      ${r.condition === "hp" ? `<label>残HP（％以下）<input type="number" min="1" max="100" value="${r.value}" data-rule="${i}" data-field="value"></label>` : ""}
      ${r.condition === "count" ? select(i,"value","敵の数",{1:"1体以上",2:"2体以上"},r.value) : ""}
      ${select(i,"action","行動",g.actionList(p),r.action)}${select(i,"target","誰に",g.targets(state,r.action,p.id),r.target)}
      ${r.action === "cover" && r.target === "lowest" ? select(i,"hpOrder","残HPの比べ方",{amount:"残りHPの実数",ratio:"最大HPに対する割合"},r.hpOrder || "amount") : ""}</div>
      ${r.action === "cover" ? "<small>次の自分の手番まで、選んだ仲間への攻撃を1回、自分の防御で引き受けます。</small>" : ""}</li>`;
  }).join("");
  return modalHead("flag",esc(p.name)+"の戦術オーダー") +
    `<div class="rule-intro"><p>上から順に調べ、最初に実行できる行動を選びます。該当しないときは従来の自動戦闘を行います。変更は次の手番から有効です。</p>${worldPauseButton()}</div>
    <div class="rule-presets"><b>プリセットで置き換え</b>${action("rule-preset","回復役","btn",'data-id="healer"')}${action("rule-preset","攻撃役","btn",'data-id="attacker"')}${action("rule-preset","盾役","btn",'data-id="tank"')}</div>
    <ol class="gambit-list">${rows}</ol><div class="actions">${action("rule-add","＋ 条件を追加","primary",p.gambits.length >= g.gambitLimit ? "disabled" : "")}<small>${p.gambits.length} / ${g.gambitLimit} 件 ・ 自動保存</small></div>`;
}
function storeRules(rules,focus) {
  g.setGambits(state,characterId,rules);
  save();
  drawModal();
  if (focus) $(focus)?.focus({preventScroll:true});
}
function editRule(cmd,id) {
  const p = who(characterId), rules = [...p.gambits], i = Number(id);
  if (cmd === "rule-preset") return storeRules(g.preset(p,id));
  if (cmd === "rule-add") rules.push({condition:"always",subject:"self",value:50,action:"attack",target:"nearest"});
  else if (cmd === "rule-remove") rules.splice(i,1);
  else {
    const to = i + (cmd === "rule-up" ? -1 : 1);
    if (!rules[to]) return;
    [rules[i],rules[to]] = [rules[to],rules[i]];
  }
  storeRules(rules);
}

function characterNameFields(p = {}) {
  return `<div class="form-pair"><label>愛称（任意）<input name="nickname" maxlength="${g.nameLimits.nickname}" value="${esc(p.nickname)}"></label>
    <label>二つ名（任意）<input name="epithet" maxlength="${g.nameLimits.epithet}" value="${esc(p.epithet)}"></label></div>`;
}
function characterDetail() {
  const p = who(characterId);
  return modalHead("book",esc(g.formalName(p))+"の人物手帳") +
    `<div class="character-detail"><div class="character-identity">${portrait(p)}${p.id === "custom" ?
      action("appearance","職業・外見を編集","btn",g.awayMember(state,p.id) ? "disabled" : "") : ""}</div><form id="character-names">${characterNameFields(p)}<button type="submit" class="btn">愛称・二つ名を保存</button></form>
    ${action("gambits","戦術オーダーを編集（"+p.gambits.length+" / 10）","btn",`data-id="${p.id}"`)}<section><label>過去・生い立ち<textarea data-note="backstory" rows="3" placeholder="出身や、ギルドを訪れた理由">
${esc(p.backstory)}</textarea></label>
    <label>手書きメモ<textarea data-note="memo" rows="2" placeholder="覚えておきたい出来事">
${esc(p.memo)}</textarea></label>
    <small>入力すると自動で保存されます。</small></section><div id="character-progress">${characterProgress(p)}</div></div>`;
}
function refreshCharacter() {
  if (modal !== "character") return;
  if (!g.person(state,characterId)) { closeModal(); return; }
  const panel = $("#character-progress");
  const openTiers = Array.from(panel.querySelectorAll?.("details[id][open]") || [], el => el.id);
  const focused = document.activeElement?.dataset;
  panel.innerHTML = characterProgress(who(characterId));
  for (const id of openTiers) {
    const tier = panel.querySelector("#"+id);
    if (tier) tier.open = true;
  }
  if (focused?.action) panel.querySelector(`[data-action="${focused.action}"]${focused.id ? '[data-id="'+focused.id+'"]' : ""}`)?.focus({preventScroll:true});
}
const stars = quality => "⭐".repeat(quality);
const slotName = {weapon:"武器",armor:"防具",charm:"アクセサリ"};
const supplyEffect = (key,quality) => {
  const power = g.supplyPower(key,quality);
  return {medicine:`HP ${power} 回復`,ration:"食費10 G節約"+(power ? `・HP ${power} 回復` : ""),tonic:`全員の攻撃＋${power}`,spark:`初戦で${power}ダメージ`}[key];
};
function supplyList(store) {
  const rows = [];
  for (const [key,count] of Object.entries(store.supplies)) {
    const lots = store.lots.filter(l => l.key === key);
    const plain = count-lots.reduce((n,l) => n+l.count,0);
    for (const lot of [...(plain ? [{count:plain,quality:1}] : []), ...lots])
      rows.push(`<li>${g.effectNames[key]} ×${lot.count}　${stars(lot.quality)}（${supplyEffect(key,lot.quality)}）</li>`);
  }
  return rows.length ? '<ul>'+rows.join("")+'</ul>' : '<p class="fine">補給品なし</p>';
}
function equipmentList(owner,site) {
  return state.equipment.map((item,i) => {
    if (item.owner !== g.partyNumber(state,owner) || (site && item.shopId !== site)) return "";
    const locked = owner?.phase === "explore" || g.awayMember(state,item.wearer);
    return `<label class="made-item"><span><b>${esc(item.mark || "")} ${esc(item.name)}</b><small>${item.relic ? "一点物の" : ""}${slotName[item.slot]} ・ ${stars(item.quality)} ・ ${effectText(item.effects)}</small></span>
      <select data-equipment="${i}" aria-label="${esc(item.name)}の装備者" ${locked ? "disabled" : ""}>${wearerOptions(item.wearer,owner)}</select></label>`;
  }).join("");
}
function partyInventory() {
  const team = selected(), t = team.phase === "explore" && team.trip;
  return `<details class="rules" id="party-inventory"><summary>${teamName(team)}の持ち物・装備　${team.wallet} G</summary>
    <p class="fine">帰還時と週初めに、財布に${g.partyWalletCap} Gを残せる範囲で装備を整えます。安全第一は防具、大胆なら武器、素材優先は魔法具を好みます。職業にも合う品を優先し、装備が手薄な仲間から選びます。</p>
    ${t ? `<p>今回の採集　薬草 ×${t.cargo.herb} ・ 鉱石 ×${t.cargo.ore} ／ 携行薬 ×${t.meds}
      ${t.meds ? "（次の1本 "+supplyEffect("medicine",t.packed?.medicine[0]?.quality || 1)+"）" : ""}</p>` : ""}
    ${supplyList(team.bag)}${equipmentList(team) || '<p class="fine">隊の装備品なし</p>'}
    ${state.weapon && state.weaponOwner === state.selectedParty ? bladeSelect() : ""}</details>`;
}
function deepForge() {
  if (!g.dungeonOpen(state,"caldera")) return "";
  const stock = state.endgame.materials;
  const rows = Object.entries(g.deepRecipes).map(([key,recipe]) => {
    const costs = Object.entries(recipe.cost);
    const ready = buyer()?.phase !== "explore" && costs.every(([id,n]) => stock[id] >= n);
    return `<li><b>${recipe.name}</b> ・ ${effectText(recipe.effects)}<br>${costs.map(([id,n])=>g.rareMaterials[id]+" ×"+n+"（所持 "+stock[id]+"）").join(" ／ ")}
      ${action("forge-deep","鍛造","btn",`data-id="${key}" ${ready ? "" : "disabled"}`)}</li>`;
  });
  return `<section class="panel padded">${title("hammer","討伐素材の鍛造")}<p>ボスが落とした素材を使い、選んだ受取先の装備を作ります。</p><ul>${rows.join("")}</ul></section>`;
}
function stockPanel() {
  const stock = key => g.materialAvailable(state,key);
  return `<section class="panel padded">${title("bag","ギルド倉庫")}
    ${Object.entries(g.items).map(([key,it])=>`<div class="stock-row">${asset(key)}<div><b>${it.name} ×${stock(key)}</b><small>売値 ${g.salePrice(state,key)} G / 個</small></div>${action("sell","1個売る","btn",`data-id="${key}" ${stock(key)?"":"disabled"}`)}</div>`).join("")}
    ${g.dungeonOpen(state,"caldera") ? `<p>討伐素材　${Object.entries(g.rareMaterials).map(([id,name])=>name+" ×"+state.endgame.materials[id]).join(" ／ ")}　${action("open-shop","トトに鍛造を頼む","text-btn",'data-id="hall"')}</p>` : ""}
    <div class="stock-choice">${action("donate",state.research?"鉱石研究は完了":"鉱石1個をトトに卸す","btn wide",!state.town.repairs.hall&&!(state.town.smithReadyWeek>state.week)&&stock("ore")&&!state.research?"":"disabled")}<small>研究完成後、準備中に武器を80Gで購入可</small></div></section>`;
}
let activeShop = null, shopView = "orders", recipeId, finishId, buyerNumber = 0;
const buyer = () => teams()[buyerNumber-1] || null;
function shopSite(id) {
  const plot = g.plotForSite(id);
  if (!plot) return "ギルド併設";
  return plot.name + (g.plotCapacity(plot,state.town.plots) > 1 ? "（"+(plot.sites.indexOf(id)+1)+"軒目）" : "");
}
function buildingName(site) {
  const shop = state.town.workshops[site];
  return shop ? g.shopTypes[shop.type].name : g.buildingCatalog[state.town.plots[site]].name;
}
const materialName = type => g.items[type.material]?.name || "畑の食料";
const effectText = effects => Object.entries(effects).map(([key,value]) => g.effectNames[key] + signed(value)).join(" ／ ");
const shopStock = type => g.materialAvailable(state,type.material);
function buyerPicker() {
  return `<label>支払い・受取先<select id="shop-buyer">${[null,...teams()].map((team,i) =>
    `<option value="${i}" ${i === buyerNumber ? "selected" : ""}>${team ? teamName(team) : "ギルド"}（${g.balance(state,team)} G${team?.phase === "explore" ? "・遠征中" : ""}）</option>`).join("")}</select></label>`;
}

function shops() {
  if (activeShop) return shopPanel();
  const workshops = Object.entries(state.town.workshops);
  return '<p class="pane-intro">店を選んで、素材の納品や加工を依頼できます。</p>' +
    '<div class="shop-list">' + workshops.map(([id,shop]) => {
      const type = g.shopTypes[shop.type];
      return action("open-shop", asset("scenery_"+type.building) +
        `<span><small>${shopSite(id)}</small><strong>${type.name}</strong>${g.artisanName(shop)} ・ ${g.shopRanks[shop.level-1]}</span>${tag(state.town.repairs[id] || (id==="hall" && state.town.smithReadyWeek>state.week) ? "休業中" : "Lv."+shop.level,"gold")}`,
        "shop-card", `data-id="${id}"`);
    }).join("") + '</div><p class="fine">空き地に鍛冶屋・専門商店・酒場を建てると、店が増えます。同じ業種でも一軒ずつ育ちます。</p>' + stockPanel();
}
function shopTree(shop, type) {
  function nodeCard(node) {
    const status = g.skillStatus(shop,node), cost = node.parent ? 2 : 1;
    return `<div class="skill-node ${shop.skills.includes(node.id) ? "learned" : ""}">
      <b>${node.name}</b>${type.recipes.filter(r=>r.skill===node.id).map(r=>`<small>新商品「${r.name}」</small>`).join("")}<small>仕上げ「${node.finish}」</small><span>${effectText(node.effects)}</span>
      ${action("learn-skill", status || `習得 ・ ${cost} pt`, "btn", `data-id="${node.id}" ${status ? "disabled" : ""}`)}</div>`;
  }
  return `<section class="panel padded">${title("sprout","職人のスキルツリー",tag(shop.points+" pt","mint"))}
    <p>専門は一系統を選びます。${type.canReset ? "料理の専門は選び直せます。" : "一度選ぶと変更できません。"}店 Lv.3 でその系統の奥義を習得できます。</p>
    <div class="skill-root">基礎加工</div><div class="skill-branches">${type.skills.filter(n=>!n.parent).map(root=>
      '<div class="skill-branch">'+nodeCard(root)+type.skills.filter(n=>n.parent===root.id).map(nodeCard).join("")+'</div>').join("")}</div>
    ${type.canReset && shop.skills.length ? action("reset-skills","料理の専門を選び直す（ポイント返還）","btn") : ""}</section>`;
}
function bladeSelect() {
  const owner = teams()[state.weaponOwner-1];
  return `<label>木洩れ日の刃 ${stars(state.weaponQuality)}（攻撃×${g.bladeMultiplier(state.weaponQuality)}）の装備者<select id="equip" ${(owner || selected()).phase !== "prep" || g.awayMember(state,state.wielder) ? "disabled" : ""}>${wearerOptions(state.wielder,owner)}</select></label>`;
}
function legacyBlade() {
  const owner = buyer(), team = owner || selected();
  const smith = state.town.workshops.hall;
  const quality = smith.level+smith.skills.length+g.craftBonus(smith)+g.craftSupport(state);
  return `<section class="panel padded">${title("hammer","トトの研究品")}<h3>木洩れ日の刃</h3>
    <p>余剰鉱石1個を研究に卸すと、木洩れ日の刃を80Gで購入できます。${!state.weapon ? stars(quality)+" 攻撃×"+g.bladeMultiplier(quality) : ""}</p>
    ${!state.research ? action("donate","研究に鉱石1個を卸す","btn",g.materialAvailable(state,"ore") ? "" : "disabled") :
      !state.weapon ? action("buy","木洩れ日の刃を購入 ・ 80 G","primary",team.phase === "prep" && g.balance(state,owner)>=80 ? "" : "disabled") :
      (state.weaponOwner || 0) === buyerNumber ? bladeSelect() : "購入済み"}</section>`;
}
function wearerOptions(wearer, owner) {
  return `<option value="" ${wearer ? "" : "selected"}>保管中</option>` +
    state.roster.filter(p => !owner || owner.party.includes(p.id)).map(p=>`<option value="${p.id}" ${p.id===wearer ? "selected" : ""} ${g.awayMember(state,p.id) ? "disabled" : ""}>${esc(p.name)}</option>`).join("");
}
function shopOrders(shop, type) {
  const owner = buyer(), funds = g.balance(state,owner);
  const quote = g.orderQuote(state,activeShop,recipeId,finishId);
  const material = materialName(type);
  const powers = type.slot ? "" : Object.keys(quote.effects).map(key => {
    const quality = quote.supplyQuality[key];
    return g.effectNames[key]+" "+stars(quality)+" "+supplyEffect(key,quality);
  }).join(" ／ ");
  const stock = type.slot ? equipmentList(owner,activeShop) : supplyList(owner?.bag || state);
  return `<section class="panel padded">${title("hammer","加工の注文")}
    <div class="form-pair"><label>品揃え<select id="shop-recipe">${type.recipes.map(r=>{
      const needs = g.recipeRequirement(shop,r);
      return `<option value="${r.id}" ${recipeId===r.id?"selected":""} ${needs?"disabled":""}>${r.name}${needs?"（"+needs+"）":""}</option>`;
    }).join("")}</select></label>
    <label>仕上げ<select id="shop-finish"><option value="plain">標準仕上げ</option>${type.skills.filter(n=>shop.skills.includes(n.id)).map(n=>
      `<option value="${n.id}" ${finishId===n.id?"selected":""}>${n.finish}</option>`).join("")}</select></label></div>
    <div class="ledger"><div>仕上がり ・ ${stars(quote.quality)}<b>${effectText(quote.effects)}</b></div>
    ${powers ? `<p>${powers}</p>` : ""}<div>加工料<b>${quote.fee} G</b></div><div>ギルド倉庫から使う素材<b>${material} ×${quote.cost}（在庫 ${shopStock(type)}）</b></div></div>
    ${action("place-order",quote.name+"を注文","primary wide",owner?.phase !== "explore" && funds>=quote.fee && shopStock(type)>=quote.cost?"":"disabled")}
    ${action("purchase-order",`素材込みで購入 ・ ${quote.price} G`,"btn wide",owner?.phase !== "explore" && funds>=quote.price?"":"disabled")}</section>
    <section class="panel padded">${title("bag",type.slot?"仕立てた装備":"補給品")}${stock || '<p class="fine">注文した装備はここで冒険者に渡せます。</p>'}</section>
    ${activeShop==="hall" ? deepForge() + legacyBlade() : ""}`;
}
function shopPanel() {
  const shop = state.town.workshops[activeShop], type = g.shopTypes[shop.type];
  if (state.town.repairs[activeShop] || (activeShop==="hall" && state.town.smithReadyWeek>state.week)) {
    return '<section class="panel padded">'+
      title("hammer",type.name+" ・ 休業中")+repairStatus(activeShop)+
      (activeShop==="hall" && state.town.smithReadyWeek>state.week ? '<p>'+g.artisanName(shop)+'は第'+state.town.smithReadyWeek+'週まで療養中です。</p>' : "")+'</section>';
  }
  const max = shop.level === g.shopRanks.length;
  return `<div class="shop-panel">
    <div class="forge-intro">${asset(activeShop==="hall"?"toto":"scenery_"+type.building,"smith")}
    <div><small>${shopSite(activeShop)} ・ 店 Lv.${shop.level}</small><h3>${g.shopRanks[shop.level-1]}の${g.artisanName(shop)}</h3><p>「${type.lines[shop.level-1]}」</p>
    ${activeShop!=="hall" ? `<small>${buildingEffect(type.building,g.plotForSite(activeShop),shop)}</small>` : ""}</div></div>
    ${buyerPicker()}
    <section class="shop-training"><div><b>${max?"親方の腕前":"店の経験 "+shop.xp+" / "+(3*shop.level)+" EXP"}</b>
    <small>${max?"最高品質で加工できます。":"納品で1 EXP、加工で2 EXP。店の成長で品質が上がります。"}</small></div>
    ${!max ? action("deliver",materialName(type)+"を倉庫から1個納品（在庫 "+shopStock(type)+"）","btn",shopStock(type)>0?"":"disabled") : ""}</section>
    <div class="shop-tabs">${[["orders","注文・品揃え"],["tree","スキルツリー"]].map(([id,label])=>
      action("shop-view",label,"btn",`data-id="${id}" aria-pressed="${shopView===id}"`)).join("")}</div>
    ${shopView==="tree"? shopTree(shop,type) : shopOrders(shop,type)}
    <section class="shop-training"><div><b>工房の技術継承 ・ ${shop.lineage.generation}代目</b>
    <p>${g.species[shop.lineage.species].name} ・ 職人 ${shop.lineage.age}歳 ／ 見習い ${shop.lineage.apprenticeAge}歳（修業${shop.lineage.apprenticeYears}年・実習${shop.lineage.lessons}/6）</p>
    <small>営業4年ごとに加工品の品質と主効果＋1（上限＋8、現在＋${g.craftBonus(shop)}）。見習いは4年で継承の準備が整います。納品・加工で実習が6に達すると3年に短縮されます。代替わり後も店の技・品質を受け継ぎます。</small></div></section>
    ${activeShop === "hall" ? `<section class="shop-training"><div><b>からくり工房</b><p>義肢の品質 ⭐${g.prosthesisQuality(state)} ・ 補正＋${g.prosthesisBonus(state)}％ ・ ${g.limbCost} G</p><small>職人の腕と品質で補正は最大＋80％。帰還後に人物手帳から注文できます。</small>
      <div class="actions">${state.roster.filter(p=>Object.keys(p.debuffs).some(k=>g.debuffs[k]?.limb) && !g.awayMember(state,p.id)).map(p=>action("character",esc(p.name)+"の義肢を選ぶ","btn",`data-id="${p.id}"`)).join("")}</div></div></section>` : ""}
</div>`;
}
function openShop(id) {
  const origin = currentView();
  const shop = state.town.workshops[id];
  if (!shop) return;
  activeShop = id;
  recipeId = g.shopTypes[shop.type].recipes[0].id;
  finishId = "plain";
  shopView = "orders";
  navigate("shops", {keepShop:true, origin});
}
function tourismDetails(r) {
  return `観光客 ${r.visitors}人 ・ 町内消費税 ${r.visitorTax} G（1人2 G）・ 土産物税 ${r.souvenirTax} G（売上 ${r.souvenirSales} Gの2割、端数切り捨て）・ 市場税 ${r.marketTax} G`;
}
function journalPage() {
  return '<p class="pane-intro">遠征の判断と、仲間が持ち帰った成果の記録。</p>'+
    (state.town.taxHistory.length ? `<details class="panel archive"><summary>週ごとの観光・税収</summary><ul>${state.town.taxHistory.map(r =>
      `<li><b>第${r.week}週　ギルド金庫 ＋${r.total} G</b><br>${tourismDetails(r)}</li>`).join("")}</ul></details>` : "") +
    state.endgame.reports.map(huntReport).join("") +
    state.raids.reports.map(r => `<details class="panel archive"><summary>第${r.week}週の町の防衛</summary><p>${raidReport(r)}</p></details>`).join("") +
    (state.characterEvents?.history?.length ? `<details class="panel archive"><summary>ギルドの日常・キャライベント履歴（${state.characterEvents.history.length}件）</summary>${charEventHistoryList(state.characterEvents.history)}</details>` : "") +
    state.milestones.map(e => `<p class="panel padded">第${e.week}週　${esc(e.message)}</p>`).join("") +
    state.alumni.slice().reverse().map(p => `<details class="panel archive"><summary>第${p.departure.week}週　${esc(p.departure.message)}</summary>
      <p>${ageLabel(p)}</p><ol class="logs">${p.career.map(e => `<li><small>第${e.week}週</small>${esc(e.message)}</li>`).join("")}</ol></details>`).join("") +
    (state.history.length ? state.history.map((r,i)=>`<details class="panel archive" data-report="${r.partyNumber}-${r.week}" ${i===0?"open":""}><summary>第${r.week}週　${teamName(teams()[r.partyNumber - 1])}　${g.quests[r.quest].name}　${r.success?"達成":"未達"}</summary>${report(r,false)}</details>`).join("") :
    `<div class="empty panel">${icon("book",36)}<h2>最初の帰還を待っています</h2><p>遠征から帰ると、ここに精算と判断の記録が残ります。</p>${action("nav",hallLabel(),"btn",'data-id="hall"')}</div>`);
}
function townPeople() {
  const villagers = [...state.roster.filter(p => !g.awayMember(state, p.id)), ...state.alumni.filter(p => p.departure.kind === "retired")];
  if (!who("shion")) villagers.push(g.recruit(state));
  return [...villagers.map(p => ({ id: p.id, voice:p, sprite: g.characterArt(p).stack, name: g.familiarName(p), role: p.departure ? "引退した"+g.jobName(p.job,p.sex) : g.jobName(p.job,p.sex) })),
    ...state.children.map(p => ({id:p.id,voice:p,growing:true,name:g.familiarName(p),sprite:g.characterArt(p).stack,
      role:g.childStage(p)+" ・ "+p.age+"歳",scale:.5+.5*Math.min(1,p.age/g.species[p.species].adult)})),
    { id: "toto", voice:{trait:"kind",pronoun:"おいら",tone:"casual"}, sprite: "toto", name: g.artisanName(state.town.workshops.hall), role: "鍛冶屋 ・ "+g.shopRanks[state.town.workshops.hall.level-1] }];
}
const touristRoutes = [
  ["hunter_female_brown","gald"], ["mage_male_gold","mina"], ["thief_female_gold","popo"],
  ["healer_male_brown","custom"], ["mage_female_brown","shion"], ["hunter_male_gold","toto"]
];
function touristWalkers(visitors) {
  return touristRoutes.slice(0,Math.ceil(visitors / 4)).map(([sprite,route],i) => ({
    id:"tourist-"+i, sprite, route, name:"観光客", voice:{trait:"careful",pronoun:"私",tone:"polite"}
  }));
}
function selectTownPerson(id) {
  if (id.startsWith("tourist-")) return toast("観光客が町を散策しています。"+tourismDetails(g.tourismReport(state)));
  if (id === "toto") return openShop("hall");
  if (g.visitorList(state).some(p=>p.id===id)) {
    guestId = id;
    guestOffer = "basic";
    return showModal("guest");
  }
  const resident = who(id);
  if (resident) {
    characterId = id;
    return showModal(resident.departure ? "resident-family" : "character");
  }
  navigate("roster");
  if (state.children.some(p=>p.id===id)) $("#family-panel").open = true;
  $(`#management [data-person="${CSS.escape(id)}"]`)?.scrollIntoView({block:"nearest"});
}
function expeditionPeople(t) {
  return [t.unit.find(u => u.id === t.leader), ...t.unit.filter(u => u.id !== t.leader)]
    .map(u => ({ ...u, name:g.familiarName(who(u.id)), voice:who(u.id), maxHP:g.outfittedStat(state,who(u.id),"hp"), sprite: g.characterArt(who(u.id)).stack }));
}
const townViewKey = "komorebi-town-view";
const townMaxZoom = GuildScenery.maxWorldZoom || GuildScenery.maxTownZoom;
let townZoom = 1.5, townStep = 0, townCamera = GuildVoxel.townCamera(townStep);
let showTerritories = true, selectedTerritoryId = null;
try {
  const savedView = JSON.parse(localStorage.getItem(townViewKey));
  if (Number.isInteger(savedView?.step)) {
    townStep = GuildVoxel.townCamera(savedView.step).step;
    townCamera = savedView.mode === "paint" ? null : GuildVoxel.townCamera(townStep);
  }
} catch { /* The view controls also work without browser storage. */ }

// Once surveyed, the outer territory remains part of the simulation in either view.
if (townCamera) state.town.outerTerritory = true;
function territoryOverlayData() {
  return Object.keys(g.territoryDefs).map(id => {
    const snap = g.territorySnapshot(state, id);
    const faction = snap.displayDominant && g.monsterFactions[snap.displayDominant];
    const leadApproach = snap.approaches.find(a => a.kind === "hyakki") || snap.approaches[0] || null;
    const growthStage = Math.max(
      snap.staticGrowth?.stage || 0,
      ...snap.emergentDungeons.map(d => d.stage || 0),
      0
    );
    return {
      id,
      status: snap.displayStatus,
      dominant: snap.displayDominant,
      factionColor: faction?.color || null,
      tension: snap.displayTension,
      activeSub: !!snap.activeSub,
      observed: !!snap.displayStatus,
      fresh: snap.fresh,
      emergentCount: snap.emergentDungeons.length,
      growthStage,
      approach: leadApproach ? {
        id: leadApproach.id,
        kind: leadApproach.kind,
        step: leadApproach.step,
        totalSteps: leadApproach.totalSteps,
        ratio: Math.min(1, leadApproach.step / Math.max(1, leadApproach.totalSteps))
      } : null
    };
  });
}
function fortOverlayData() {
  return g.fortSummary(state).list.map(f => ({
    id: f.territoryId,
    territoryId: f.territoryId,
    level: f.level,
    damaged: f.damaged,
    supplied: f.supplied,
    operational: f.operational,
    garrisonCount: f.garrison.length,
    maxGarrison: f.maxGarrison,
    sprite: f.sprite
  }));
}
function fortMapData() {
  const sites = state.forts?.sites;
  if (!sites || !Object.keys(sites).length) return null;
  const map = {};
  for (const f of g.fortSummary(state).list) {
    map[f.territoryId] = { territoryId: f.territoryId, level: f.level, damaged: f.damaged, sprite: f.sprite };
  }
  return map;
}
function fortMarkerPosition(id) {
  const view = GuildVoxel.views.world;
  const [x, y] = GuildVoxelMaps.fortPoint(id, townCamera);
  return `left:${100 * x / view.width}%;top:${100 * y / view.height}%`;
}
function fortMarkers() {
  const list = g.fortSummary(state).list;
  if (!list.length) return "";
  return list.map(f => {
    const stateClass = f.damaged ? "is-damaged" : !f.garrison.length ? "is-unmanned" : !f.supplied ? "is-short" : "is-active";
    const stateText = f.damaged ? "損壊・要修理" : !f.garrison.length ? "無人" : !f.supplied ? "補給不足" : `守備${f.garrison.length}/${f.maxGarrison}`;
    const aria = `${f.siteName}、Lv.${f.level}、${stateText}、耐久${f.hp}/${f.maxHP}`;
    return action("territory",
      `<span class="fort-shield" aria-hidden="true"></span><strong>${esc(f.siteName)}</strong><small>Lv.${f.level} ・ ${stateText}</small>`,
      `fort-marker ${stateClass}`,
      `data-id="${f.territoryId}" aria-haspopup="dialog" aria-label="${esc(aria)}" style="${fortMarkerPosition(f.territoryId)}"`);
  }).join("");
}
function territoryMarkerPosition(id) {
  const view = GuildVoxel.views.world;
  const [x, y] = GuildVoxelMaps.territoryPoint(id, townCamera);
  return `left:${100 * x / view.width}%;top:${100 * y / view.height}%`;
}
function territoryMarkers() {
  if (!showTerritories) return "";
  return Object.keys(g.territoryDefs).map(id => {
    const snap = g.territorySnapshot(state, id);
    const status = snap.displayStatus || "unknown";
    const statusLabel = snap.displayStatus ? g.territoryStatuses[snap.displayStatus].short : "未偵察";
    const faction = snap.displayDominant ? g.monsterFactions[snap.displayDominant].name : "情報なし";
    const leadApproach = snap.approaches.find(a => a.kind === "hyakki") || snap.approaches[0] || null;
    const maxStage = Math.max(snap.staticGrowth?.stage || 0, ...snap.emergentDungeons.map(d => d.stage || 0), 0);
    const approachBadge = leadApproach
      ? (leadApproach.kind === "hyakki"
        ? ` ・ 百鬼夜行あと${Math.max(1, leadApproach.totalSteps - leadApproach.step)}週`
        : ` ・ 接近あと${Math.max(1, leadApproach.totalSteps - leadApproach.step)}週`)
      : "";
    const dungeonBadge = maxStage >= 3
      ? " ・ 洞臨界!"
      : (snap.emergentDungeons.length ? ` ・ 新洞${maxStage ? "成長" + maxStage : ""}` : (maxStage ? ` ・ 洞成長${maxStage}` : ""));
    const subBadge = snap.activeSub
      ? (snap.activeSub.status === "assigned" ? " ・ 討伐向かう" : " ・ 討伐募集中")
      : "";
    const aria = `${snap.def.name}、${statusLabel}、${faction}${approachBadge}${dungeonBadge}${subBadge}`;
    return action("territory",
      `<span class="territory-dot" aria-hidden="true"></span><strong>${esc(snap.def.name)}</strong><small>${statusLabel}${snap.displayDominant ? " ・ " + esc(faction) : ""}${approachBadge}${dungeonBadge}${subBadge}</small>`,
      `territory-marker status-${status}${snap.activeSub ? " has-sub" : ""}${leadApproach ? (leadApproach.kind === "hyakki" ? " has-hyakki" : " has-approach") : ""}${maxStage >= 3 ? " has-critical" : ""}${snap.displayStatus && !snap.fresh ? " stale" : ""}`,
      `data-id="${id}" aria-haspopup="dialog" aria-label="${esc(aria)}" style="${territoryMarkerPosition(id)}"`);
  }).join("");
}
function markerPosition(id) {
  const view = GuildVoxel.views.world, townView = GuildVoxel.views.town;
  const { offsetX, offsetY } = view;
  if (id === "hill") {
    const [x,y] = GuildVoxelMaps.hillPoint(townCamera);
    return `left:${100*(x+offsetX)/view.width}%;top:${100*(y+offsetY)/view.height}%`;
  }
  const site = id === "hall" ? GuildVoxelMaps.hallSite :
    GuildVoxel.projectGround(...GuildVoxelMaps.plotCenter(g.allPlots.find(p=>p.id===id)),0,townView);
  const [x,y] = townCamera ? townCamera.project(...site) : site;
  return `left:${100*(x+offsetX)/view.width}%;top:${100*(y+offsetY)/view.height}%`;
}
function changeTownView(stack,delta=0) {
  const next = GuildVoxel.townCamera(townStep + delta);
  townStep = next.step;
  townCamera = stack ? next : null;
  if (stack) state.town.outerTerritory = true;
  townScene.viewport.dataset.mode = stack ? "stack" : "paint";
  townScene.stop.setCamera(townCamera);
  for (const marker of townScene.viewport.querySelectorAll(".plot-marker"))
    marker.style.cssText = markerPosition(marker.dataset.id);
  for (const marker of townScene.viewport.querySelectorAll(".territory-marker"))
    marker.style.cssText = territoryMarkerPosition(marker.dataset.id);
  for (const marker of townScene.viewport.querySelectorAll(".fort-marker"))
    marker.style.cssText = fortMarkerPosition(marker.dataset.id);
  const controls = $(".town-view-controls");
  for (const button of controls.querySelectorAll("[data-action=town-mode]"))
    button.setAttribute("aria-pressed",String(stack === (button.dataset.id === "stack")));
  for (const button of controls.querySelectorAll("[data-action=town-turn]")) button.disabled = !stack;
  controls.querySelector(".town-turns output").textContent = stack ? townStep*360/GuildVoxel.directions+"°" : "固定";
  try { localStorage.setItem(townViewKey,JSON.stringify({mode:stack ? "stack" : "paint",step:townStep})); }
  catch { /* Keep the current view for this session. */ }
}
function updateTownZoom(value) {
  townZoom = value;
  const controls = $(".town-zoom");
  controls.querySelector("output").textContent = Math.round(value*100)+"%";
  controls.querySelector('[data-id="-1"]').disabled = value <= 1;
  controls.querySelector('[data-id="1"]').disabled = value >= townMaxZoom;
}
function townViewControls() {
  return `<div class="town-view-controls" role="group" aria-label="町の表示">
    ${action("town-mode","立体地形","btn",`data-id="stack" aria-pressed="${!!townCamera}"`)}
    ${action("town-mode","水彩地図","btn",`data-id="paint" aria-pressed="${!townCamera}"`)}
    ${action("toggle-territories","勢力図","btn",`aria-pressed="${showTerritories}"`)}
    <div class="town-turns" role="group" aria-label="視点の回転">
    ${action("town-turn","↶","btn",`data-id="-1" aria-label="左に回転" ${townCamera?"":"disabled"}`)}
    <output>${townCamera ? townStep*360/GuildVoxel.directions+"°" : "固定"}</output>
    ${action("town-turn","↷","btn",`data-id="1" aria-label="右に回転" ${townCamera?"":"disabled"}`)}</div>
    <div class="town-zoom" role="group" aria-label="町のズーム">
    ${action("town-zoom","−","btn",`data-id="-1" aria-label="町を縮小" ${townZoom<=1?"disabled":""}`)}
    <output>${Math.round(townZoom*100)}%</output>
    ${action("town-zoom","＋","btn",`data-id="1" aria-label="町を拡大" ${townZoom>=townMaxZoom?"disabled":""}`)}</div></div>`;
}
function plotMarkers() {
  const hallDamage = state.town.repairs.hall;
  const hallMarker = action("nav",hallDamage ? "ホール ・ "+(hallDamage.remaining ? "修理中" : "損傷") : panes.hall[1],"plot-marker developed"+(hallDamage ? " damaged" : ""),
    `data-id="hall" aria-controls="management" style="${markerPosition("hall")}"`);
  const hill = g.landmarks[state.town.landmark];
  const hillMarker = action("plot",hill?.name || "見晴らしの丘 ・ 建築","plot-marker hill-marker",
    `data-id="hill" aria-haspopup="dialog" aria-expanded="false" style="${markerPosition("hill")}"`);
  return hallMarker + hillMarker + g.allPlots.map(plot => {
    const occupied = plot.sites.filter(site => state.town.plots[site]);
    const name = occupied.map(site => {
      const job = state.town.repairs[site];
      return buildingName(site)+(job ? (job.remaining ? " ・ 修理中" : " ・ 損傷") : "");
    }).join("・") || "空き地";
    const capacity = g.plotCapacity(plot,state.town.plots);
    const capacityText = "容量 "+occupied.length+"/"+capacity;
    const controls = capacity === 1 && state.town.workshops[plot.id] ? 'aria-controls="management"' : 'aria-haspopup="dialog" aria-expanded="false"';
    const damaged = occupied.some(site => state.town.repairs[site]);
    return action("plot", plot.name+" ・ "+name+" ・ "+capacityText, "plot-marker"+(plot.defenseOnly ? " defense-spot" : "")+(plot.road ? " outer-plot" : "")+(occupied.length ? " developed" : "")+(damaged ? " damaged" : ""),
      `data-id="${plot.id}" ${controls} aria-label="${plot.name}、${name}、${plot.size**2}タイル、${capacityText}" style="${markerPosition(plot.id)}"`);
  }).join("");
}
function panorama(kind, label) {
  const town = kind === "town";
  const {width,height} = town ? GuildVoxel.views.world : {width:900,height:300};
  return `<div class="panorama-scroll ${kind}-scroll" ${town ? `data-mode="${townCamera ? "stack" : "paint"}" ${townZoom>1?"data-zoomed ":""}style="--town-zoom:${townZoom}" tabindex="0" role="region" aria-label="町と周辺地域の地図。ドラッグ・ズームまたは矢印キーで外の世界まで見渡せます"` : ""}>
    <div class="panorama"><canvas width="${width}" height="${height}" data-scene="${kind}" role="img" aria-label="${esc(label)}"></canvas><div class="scene-bubble" hidden><b></b><span></span></div>${town ? plotMarkers() + territoryMarkers() + fortMarkers() : ""}</div></div>`;
}
function sceneHead(symbol, section, name, detail) {
  return `<div class="scene-head"><div><span class="small-kicker">${icon(symbol,15)}${section}</span><h1>${name}</h1></div>${detail}</div>`;
}
function siteName(id) {
  if (id==="hall") return "ギルドホール";
  return shopSite(id)+"の"+buildingName(id);
}
function repairStatus(id) {
  const job = state.town.repairs[id];
  if (!job) return "";
  if (job.remaining) return '<p class="repair-job">修理中 ・ あと'+job.remaining+'週'+(job.delayed ? "（追加工事）" : "")+'</p>';
  const q = g.repairQuote(state,id);
  return '<div class="repair-job"><p>損傷のため休止中 ・ '+(q.local ? "町の職人" : "外部の職人")+
    'が担当。工期 '+q.weeks+'週、予定通りに仕上がる確率 '+Math.round(100*q.chance)+'％。'+(q.subsidy ? "交易会館の修理資金から "+q.subsidy+" G 補助。" : "")+'</p>'+
    action("repair","修理を発注 ・ "+q.cost+" G","btn",`data-id="${id}" ${g.guildGold(state)<q.cost || state.town.defenses[id] && state.raids.active ? "disabled" : ""}`)+'</div>';
}
function guardAssignments(plan) {
  if (!plan.routeVersion) return "";
  const defenders = g.raidDefenders(state);
  return '<fieldset class="guard-assignments"><legend>守備配置</legend><p>持ち場を指定した隊員とその隊は、自動出発を見合わせます。広場を突破されると町が被害を受けます。</p>'+
    defenders.map((p,i)=>{
      const selected = plan.assignments?.[p.id] || "auto";
      const choices = {auto:"自動",...g.guardPosts};
      return '<label>'+esc(p.name)+'<select data-guard="'+esc(p.id)+'">'+Object.entries(choices).map(([id,name])=>
        '<option value="'+id+'" '+(id===selected ? "selected" : "")+'>'+name+(id==="auto" ? "（"+g.guardPosts[g.guardPost({...plan,assignments:{}},p,i).key]+"）" : "")+'</option>').join("")+'</select></label>';
    }).join("")+(defenders.length ? "" : "<p>現在、町で守備につける冒険者はいません。</p>")+'</fieldset>';
}
function raidContributions(r) {
  const rows = Object.values(r.contributions || {}).filter(v=>v.damage || v.delay || v.support || v.lastAction);
  return rows.map(v=>'<span class="raid-contribution"><b>'+esc(v.name)+'</b>（'+esc(v.post)+'） '+
    [v.damage && v.damage+"ダメージ",v.kills && v.kills+"体討伐",v.delay && v.delay+"拍足止め",v.support && "支援"+v.support+"回",v.lastAction && esc(v.lastAction)].filter(Boolean).join(" ・ ")+'</span>').join("");
}
function defenseDescription(spec) {
  return spec.effect+" ／ 射程 "+spec.range+" ／ "+(spec.power ? "威力 "+spec.power+" ・ "+spec.interval+"拍ごと" : spec.delay+"拍足止め");
}
function rangeDiagram(site,kind) {
  const spec = g.defenseStats(state,site,kind);
  const [x,y] = g.defenseCenter(site,{...state.town.plots,[site]:kind});
  const radius = spec.range, width = radius*3, height = radius*1.36;
  const paths = [], terrain = [];
  let nearestStop, nearestDistance = Infinity;
  for (const road of Object.values(g.territoryRoads)) {
    paths.push('<polyline points="'+road.map(([x,y])=>x+','+y).join(" ")+'"/>');
    for (const p of road) {
      if (g.terrainAt(p)) terrain.push('<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4"/>');
      const distance = Math.hypot(p[0]-x,2*(p[1]-y));
      if (distance<nearestDistance) { nearestStop=p; nearestDistance=distance; }
    }
  }
  const splash = spec.splash && nearestDistance<=radius ? '<ellipse cx="'+nearestStop[0]+'" cy="'+nearestStop[1]+'" rx="'+spec.splash+'" ry="'+spec.splash/2+'" fill="#8574ba35" stroke="#8166a3" stroke-dasharray="4 3"/>' : "";
  return '<svg class="range-diagram" role="img" aria-label="'+g.buildingCatalog[kind].name+'の射程と周辺街道" viewBox="'+[x-width/2,y-height/2,width,height].join(" ")+'"><g fill="none" stroke="#a48a65" stroke-width="4">'+paths.join("")+'</g><ellipse cx="'+x+'" cy="'+y+'" rx="'+radius+'" ry="'+radius/2+'" fill="#578b6926" stroke="#387157" stroke-width="2"/>'+splash+'<g fill="#a5722d">'+terrain.join("")+'</g><circle cx="'+x+'" cy="'+y+'" r="5" fill="#28573d"/></svg>'+
    '<small>緑の楕円は射程、茶線は街道、金の点は橋・隘路。要点では威力＋2または足止め＋1拍。'+(splash ? "紫の楕円は街道に着弾した場合の攻撃範囲。" : "")+'</small>';
}
function defensePreview(site,kind) {
  const spec = g.defenseStats(state,site,kind);
  return '<p>'+defenseDescription(spec)+'</p>'+rangeDiagram(site,kind);
}
function defensePanel(site,kind) {
  const spec = g.defenseStats(state,site), funds = g.guildGold(state);
  const disabled = !!state.town.repairs[site] || !!state.raids.active;
  const upgrade = spec.upgradeCost ? action("upgrade-defense","Lv."+(spec.level+1)+"へ強化 ・ "+spec.upgradeCost+" G","btn",
    'data-id="'+site+'" '+(disabled || spec.upgradeCost>funds ? "disabled" : "")) : "最大レベル";
  const maintenance = !disabled && spec.hp<spec.maxHP ? action("repair","修理を発注 ・ "+g.repairQuote(state,site).cost+" G","btn",
    'data-id="'+site+'" '+(g.repairQuote(state,site).cost>funds ? "disabled" : "")) : "";
  return '<section class="defense-panel"><b>Lv.'+spec.level+'　耐久 '+spec.hp+' / '+spec.maxHP+'</b>'+defensePreview(site,kind)+
    '<p>'+upgrade+' '+maintenance+'</p><h4>追加装備（1枠・付け替え可）</h4><div class="defense-options">'+spec.options.map(id=>{
      const opt = g.defenseOptions[id];
      return action("equip-defense",opt.name+(spec.option===id ? " ・ 装備中" : " ・ "+opt.cost+" G")+'<small>'+opt.effect+'</small>',"catalog-item",
        'data-id="'+site+'" data-option="'+id+'" '+(disabled || spec.option===id || funds<opt.cost ? "disabled" : ""));
    }).join("")+'</div></section>';
}
function raidReport(r) {
  const losses = r.damaged.length ? r.damaged.map(id=>esc(siteName(id))).join("・")+"が損傷" : "建物の被害なし";
  const label = r.hyakki ? "百鬼夜行" : (r.surprise ? "奇襲" : "襲撃");
  return `第${r.week}週 ・ ${g.roadNames[r.road]}の${label}　${r.repelled ? "撃退" : "防衛戦終了"}（討伐 ${r.ore}/${r.count}体）${r.knights ? " ・ 騎士団派遣" : ""}<br>${losses}。略奪 ${r.gold} G・食料 ${r.food}、満足度 −${r.discontent}。${r.injured.length ? "負傷："+r.injured.map(esc).join("・")+"。" : ""} 工房用の倉庫へ鉱石 ${r.ore}・薬草 ${r.herb}。信用 ＋${r.credit}。${r.subsidy ? "交易会館から修理資金 "+r.subsidy+" G。" : ""}${raidContributions(r)}`;
}
function raidDays() {
  const warning = state.raids.warning;
  return Math.max(1,7*((warning.dueWeek ?? state.week)-state.week) + Math.ceil(7*(warning.due-state.clock.elapsed)/g.weekMillis));
}
function raidScouting(warning) {
  if (warning.routeVersion !== 2 || !warning.kinds) return "";
  const kinds = [...new Set(warning.kinds)].filter(kind=>warning.observed || !g.foes[kind].boss);
  return kinds.length ? "<p>目撃情報　"+kinds.map(kind=>g.foes[kind].name).join("・")+"。</p>" : "";
}
function huntReport(r) {
  const outcome = r.missed ? "見送り" : r.won ? "撃破" : "撤退";
  return `<details class="panel padded"><summary>第${r.week}週　天鯨の合同討伐 ・ ${outcome}</summary>${r.missed ? "天鯨は雲海へ去りました。" :
    `<p>${r.won ? "報酬　"+g.huntBoss.gold+" G・天鯨の銀鱗 ×2。ギルド偉業＋32点、名声＋8。" : "天鯨の残りHP "+r.hp+"。討伐報酬はありません。"}
    </p><ul>${r.parties.map(p=>`<li>${esc(p.name)}　総攻撃量 ${p.damage} ・ ${p.fallen.length ? "負傷："+p.fallen.map(esc).join("・") : "全員生還"}</li>`).join("")}</ul>
    <p>各ラウンド後の天鯨のHP　${r.rounds.map(x=>x.hp).join(" → ")}</p>`}</details>`;
}
function huntBulletin() {
  const {hunt,reports,nextWeek} = state.endgame;
  if (!hunt) return reports.length ? huntReport(reports[0])+`<p class="fine">次の天鯨の予兆は第${nextWeek}週。</p>` : "";
  const due = hunt.due === state.week, boss = g.huntBoss;
  const choices = teams().map((team,i) => {
    const number = i+1, selected = hunt.teams.includes(number);
    const issue = due ? g.huntReadiness(state,team) : "";
    const label = teamName(team)+(selected ? "（参加）" : "（未参加）")+(issue ? " ・ "+esc(issue) : "");
    return action("hunt-team",label,"btn",`data-id="${number}" aria-pressed="${selected}" ${selected || g.partyQualifies(state,team.party,boss.rank) ? "" : "disabled"}`);
  });
  const ready = due && hunt.teams.length >= 2 && hunt.teams.every(n=>!g.huntReadiness(state,teams()[n-1]));
  return `<section class="raid-bulletin">${title("flag",due ? "天鯨が雲海に到着" : "雲海に天鯨の予兆")}<p>合同討伐「${boss.name}」　決行は第${hunt.due}週。隊員全員が${esc(g.rankLabel(state,boss.rank))}以上の隊を2隊以上選んでください。参加隊は通常遠征を休みます。</p>
    <p>HP ${boss.hp} ・ ${boss.rounds}ラウンド以内に合同で撃破。天鯨は各隊のリーダーを狙い、3ラウンドごとに全員を攻撃します。HPを失った隊員は骨折します。</p>
    <p>報酬　${boss.gold} G・天鯨の銀鱗 ×2・ギルド偉業32点</p><div class="actions">${choices.join("")}</div>
    <p>参加 ${hunt.teams.length}隊　${action("launch-hunt",due ? "選んだ隊で討伐する" : "第"+hunt.due+"週に出撃可能","primary",ready ? "" : "disabled")}</p></section>`;
}
function monsterEventBulletin() {
  const summary = g.monsterEventSummary(state);
  const { approaches, emergentDungeons, grownStaticDungeons } = summary;
  const urgentDungeons = [...emergentDungeons, ...grownStaticDungeons].filter(d => d.stage >= 2);
  if (!approaches.length && !urgentDungeons.length) return "";
  const approachCards = approaches.map(app => {
    const def = g.territoryDefs[app.territoryId];
    const hyakki = app.kind === "hyakki";
    const leftText = app.remainingWeeks <= 0 ? "街道外縁に待機中（まもなく到達）" : `到達まで約 ${app.remainingWeeks} 週`;
    const partyButtons = teams().map((team, i) => {
      const num = i + 1, issue = g.interceptApproachStatus(state, app.id, num);
      return action("intercept-approach", `${teamName(team)}で迎撃`, hyakki ? "primary" : "btn", `data-id="${app.id}" data-party="${num}" ${issue ? `disabled title="${esc(issue)}"` : ""}`);
    }).join("");
    return `<article class="approach-card ${hyakki ? "is-hyakki" : "is-horde"}">
      <div>
        <span class="territory-pill ${hyakki ? "status-hyakki" : "status-danger"}">${hyakki ? "百鬼夜行" : "接近中"}</span>
        <strong>${esc(app.title)}</strong>
        <p class="fine">${esc(def.name)} → ${g.roadNames[app.road]}方面 ／ 推定 ${app.count} 体 ／ ${leftText}${app.intercepts.length ? `（迎撃済み ${app.intercepts.length}回）` : ""}</p>
        <p class="fine">${hyakki ? "防衛施設の増強、討伐隊の迎撃派遣、または発生元ダンジョンの踏破で勢力を削ぎ・食い止められます。" : "生息域から早期討伐依頼を出すか、討伐隊を迎撃に出すと到達前に止められます。"}</p>
      </div>
      <div class="actions">${partyButtons}${action("territory","生息域で対策する","text-btn",`data-id="${app.territoryId}"`)}</div>
    </article>`;
  }).join("");
  const growthCards = urgentDungeons.map(d => {
    const st = g.dungeonGrowthStages[d.stage];
    return `<p class="dungeon-omen-row"><span class="territory-pill ${d.stage >= 3 ? "status-hyakki" : "status-tense"}">${st.short}</span> <strong>${esc(d.name)}</strong>（現在 ${d.floors} 層）— ${esc(st.note)}</p>`;
  }).join("");
  const hasHyakki = approaches.some(a => a.kind === "hyakki") || urgentDungeons.some(d => d.stage >= 3);
  return `<section class="${hasHyakki ? "raid-bulletin hyakki-bulletin" : "raid-bulletin approach-bulletin"}">
    ${title(hasHyakki ? "shield" : "compass", hasHyakki ? "重大な異変：百鬼夜行・ダンジョン臨界の兆し" : "接近する脅威・ダンジョン成長の兆し")}
    ${approachCards}${growthCards}
  </section>`;
}
function raidBulletin() {
  const {warning,active} = state.raids;
  if (warning) return `<section class="${warning.hyakki ? "raid-bulletin hyakki-bulletin" : "raid-bulletin"}">${title("mail",warning.hyakki ? "緊急警報：百鬼夜行が街道に迫る！" : (warning.observed ? "天文台の襲撃予報" : "斥候からの伝書"))}<p>第${warning.dueWeek ?? state.week}週、<b class="raid-days">${raidDays()}</b>日後に${g.roadNames[warning.road]}から${warning.hyakki ? "<strong>百鬼夜行</strong>の大規模襲撃" : "襲撃の兆し"}${warning.sourceDungeonName ? "（" + esc(warning.sourceDungeonName) + "から溢れた魔物の大群）" : (warning.sourceTerritory ? "（" + esc(g.territoryDefs[warning.sourceTerritory].name) + "の危険勢力から波及）" : "")}。${warning.observed || warning.hyakki ? `敵は${warning.count}体。ヌシ${warning.boss ? "あり" : "なし"}。` : `斥候の見立ては約${warning.count}体です。`}${warning.outer ? "立体地形図で" + g.defenseSpots.filter(p=>p.road===warning.road).map(p=>p.name).join("・") + "などの防衛専用地を選べます。" : ""}</p>${raidScouting(warning)}${guardAssignments(warning)}<div class="actions">${teams().filter(team=>team.phase==="prep" && team.decisionWeek!==state.week && team.party.length).map(team=>action("hold",teamName(team)+"を町に残す","btn",`data-party="${g.partyNumber(state,team)}"`)).join("")}</div></section>`;
  if (!active) return "";
  const fallen = active.enemies.filter(e=>!e.hp).length;
  const defenders = g.raidDefenders(state);
  return `<section class="${active.hyakki ? "raid-bulletin hyakki-bulletin" : "raid-bulletin"}">${title("shield",g.roadNames[active.road]+(active.hyakki ? "で百鬼夜行を迎撃中！" : (active.surprise ? "から奇襲" : "で迎撃中")))}<p>討伐 ${fallen} / ${active.count}体 ・ 町の守り手 ${defenders.map(p=>esc(p.name)).join("・") || "なし"}${active.sourceDungeonName ? " ・ " + esc(active.sourceDungeonName) + "から溢れ" : (active.sourceTerritory ? " ・ " + esc(g.territoryDefs[active.sourceTerritory].name) + "から波及" : "")}${active.knights ? " ・ 城の騎士団が参戦" : ""}${active.boss ? " ・ ヌシ出現" : ""}${active.kinds && active.routeVersion===2 ? " ／ "+[...new Set(active.kinds)].map(kind=>g.foes[kind].name).join("・") : ""}</p>${active.routeVersion===2 ? defenders.map((p,i)=>esc(p.name)+" → "+g.guardPosts[g.guardPost(active,p,i).key]).join(" ／ ") + raidContributions(active) : ""}<div class="actions">${teams().filter(t=>t.phase==="explore" && !t.trip.rescue).map(t=>action("raid-recall",teamName(t)+"を緊急帰還","btn",`data-id="${g.partyNumber(state,t)}"`)).join("")}</div></section>`;
}
function raidAftermath() {
  const jobs = Object.keys(state.town.repairs);
  const report = state.raids.reports[0];
  return (jobs.length ? '<section class="panel padded">'+title("hammer","町の復旧")+
    jobs.map(id=>'<div class="repair-row"><strong>'+esc(siteName(id))+'</strong>'+repairStatus(id)+'</div>').join("")+'</section>' : "")+
    (report ? '<details class="panel padded"><summary>直近の防衛報告</summary><p>'+raidReport(report)+'</p></details>' : "");
}
function townRaidScene() {
  const raid = state.raids.active;
  if (!raid) return null;
  const extra = state.clock.paused || document.hidden ? 0 : (performance.now()-lastWorldTick)*state.clock.speed;
  return {raid,defenders:g.raidDefenders(state),fraction:Math.min(1,(raid.elapsed+extra)/g.raidBeat)};
}

function subjugationBoardList(subs) {
  return `<div class="subjugation-board"><h3>${icon("swords",17)} 発令中の早期討伐依頼</h3>
    <p class="fine">所属パーティーを派遣できるほか、未受注のまま週後半を迎えると条件を満たす一般冒険者も受注して向かいます。</p>
    <div class="subjugation-list">${subs.map(sub => {
      const def = g.territoryDefs[sub.territoryId];
      const assigneeText = sub.status === "assigned" && sub.assignee
        ? (sub.assignee.kind === "guest" ? `一般冒険者 ${esc(sub.assignee.name)} が向かっています` : `${esc(sub.assignee.name)} が討伐中`)
        : `募集中（第${sub.expiresWeek}週まで）`;
      const partyButtons = sub.status === "open" ? teams().map((team,i) => {
        const num = i + 1, issue = g.subjugationPartyStatus(state, sub.id, num);
        return action("subjugation-party", `${teamName(team)}を派遣`, "btn", `data-id="${sub.id}" data-party="${num}" ${issue ? `disabled title="${esc(issue)}"` : ""}`);
      }).join("") : "";
      return `<article class="subjugation-card"><div><strong>${esc(sub.title)}</strong>
        <p class="fine">${esc(def.name)}（${def.direction}） ／ 報奨 ${sub.reward} G ／ 必要階級 ${esc(g.rankLabel(state,sub.rank))}以上 ／ ${assigneeText}</p></div>
        <div class="actions">${partyButtons}${sub.status === "open" ? action("cancel-subjugation","依頼を取り下げる","text-btn",`data-id="${sub.id}"`) : ""}${action("territory","生息域を見る","text-btn",`data-id="${sub.territoryId}"`)}</div></article>`;
    }).join("")}</div></div>`;
}
function territoryOverviewPanel() {
  const snaps = Object.keys(g.territoryDefs).map(id => g.territorySnapshot(state, id));
  const counts = { danger:0, tense:0, coexist:0, unknown:0 };
  for (const s of snaps) counts[s.displayStatus || "unknown"]++;
  const ev = g.monsterEventSummary(state);
  const forts = g.fortSummary(state);
  const activeSubs = (state.territories?.subjugations || []).filter(q => q.status === "open" || q.status === "assigned");
  const recentSubs = (state.territories?.subjugations || []).filter(q => q.status === "completed" || q.status === "failed").slice(0, 3);
  return `<section class="panel padded territory-panel">${title("compass","モンスター生息域・勢力図・辺境の砦",`<div class="actions">${action("scout-patrol","広域偵察を送る","btn")}</div>`)}
    <p class="fine">街の外の各生息域ではモンスター勢力が共存・対立・拡大します。偵察・早期討伐に加え、生息域を選んで<strong>砦</strong>を建て所属冒険者を配置すると、周辺の魔物をある程度自動で撃退して生息域を安定化してくれます。</p>
    <div class="territory-summary">
      <span class="territory-pill status-danger">危険 ${counts.danger}</span>
      <span class="territory-pill status-tense">緊張 ${counts.tense}</span>
      <span class="territory-pill status-coexist">共存 ${counts.coexist}</span>
      <span class="territory-pill status-unknown">未偵察 ${counts.unknown}</span>
      ${forts.count ? `<span class="territory-pill status-fort">砦 ${forts.count}か所（配置 ${forts.garrisonCount}人 ・ 維持 ${forts.totalGoldUpkeep}G/週${forts.totalFoodUpkeep ? "・食料" + forts.totalFoodUpkeep : ""}）</span>` : ""}
      ${ev.approaches.length ? `<span class="territory-pill status-hyakki">接近中 ${ev.approaches.length}</span>` : ""}
      ${ev.emergentDungeons.length ? `<span class="territory-pill status-emergent">湧出洞 ${ev.emergentDungeons.length}</span>` : ""}
    </div>
    ${activeSubs.length ? subjugationBoardList(activeSubs) : ""}
    <div class="territory-grid">${snaps.map(snap => {
      const status = snap.displayStatus || "unknown";
      const statusLabel = snap.displayStatus ? g.territoryStatuses[snap.displayStatus].short : "未偵察";
      const faction = snap.displayDominant ? g.monsterFactions[snap.displayDominant].name : "未確認";
      const leadApp = snap.approaches[0];
      const fortBit = snap.fort
        ? (snap.fort.damaged ? `砦Lv.${snap.fort.level}損壊` : snap.fort.garrison.length ? `砦Lv.${snap.fort.level}・守備${snap.fort.garrison.length}/${snap.fort.maxGarrison}` : `砦Lv.${snap.fort.level}・無人`)
        : "";
      const extraBits = [
        fortBit,
        leadApp ? (leadApp.kind === "hyakki" ? "百鬼夜行接近中" : "群れ接近中") : "",
        snap.emergentDungeons.length ? `湧出洞×${snap.emergentDungeons.length}` : "",
        snap.staticGrowth ? `洞成長${snap.staticGrowth.stage}` : "",
        snap.activeSub ? "討伐発令中" : ""
      ].filter(Boolean).join(" ／ ");
      return action("territory",
        `<span class="territory-card-head"><span class="territory-pill status-${status}">${statusLabel}</span><small>${snap.def.direction}・${g.roadNames[snap.def.road]}方面</small></span>
        <strong>${esc(snap.def.name)}</strong>
        <small>${esc(faction)}${snap.displayTension != null ? " ／ 緊張 " + snap.displayTension : ""}${extraBits ? " ／ " + extraBits : ""}</small>`,
        `territory-card status-${status}${leadApp ? " has-approach" : ""}${snap.fort?.operational ? " has-fort" : ""}`, `data-id="${snap.id}"`);
    }).join("")}</div>
    ${recentSubs.length ? `<details class="rules"><summary>直近の早期討伐結果（${recentSubs.length}件）</summary>${recentSubs.map(q =>
      `<p><small>第${q.result?.week ?? q.issuedWeek}週 ・ ${esc(q.title)}</small><br>${esc(q.result?.summary || "")}</p>`).join("")}</details>` : ""}
  </section>`;
}
function fortSectionHtml(def, fort) {
  if (!fort) {
    const q = g.fortBuildQuote(state, def.id);
    return `<section class="territory-section fort-section"><h3>${icon("shield",16)} 辺境の砦を建設</h3>
      <p class="fine">この生息域に<strong>${esc(q.name)}</strong>（${q.levelSpec.name}・配置枠 ${q.levelSpec.maxGarrison}人）を建てられます。所属冒険者を配置すると、近づく危険なモンスターをある程度まで自動で撃退し、周辺の危険度を下げて安定化します。手に余る強敵・百鬼夜行は伝書で本隊へ知らせが届きます。</p>
      <p>建設費：<strong>${q.cost} G</strong> ／ 週維持費：${q.upkeep} G〜（配置1人につき＋10 G・食料1）</p>
      <div class="actions">${action("build-fort", `砦を建設する ・ ${q.cost} G`, "primary", `data-id="${def.id}" ${q.reason ? "disabled" : ""}`)}</div>
      ${q.reason ? `<p class="fine">${esc(q.reason)}</p>` : ""}</section>`;
  }
  const statePill = fort.damaged
    ? `<span class="territory-pill status-danger">損壊・機能停止（要修理）</span>`
    : !fort.garrison.length
      ? `<span class="territory-pill status-unknown">無人（安定化停止中）</span>`
      : !fort.supplied
        ? `<span class="territory-pill status-tense">補給不足（守備力低下）</span>`
        : `<span class="territory-pill status-fort">稼働中（周辺を安定化）</span>`;
  const candidates = g.fortAssignCandidates(state, def.id);
  const freeSlots = fort.maxGarrison - fort.garrison.length;
  const garrisonList = fort.members.length
    ? `<ul class="fort-garrison-list">${fort.members.map(p =>
      `<li>${portrait(p,"mail-face")}<div><strong>${esc(p.name)}</strong>（${g.jobName(p.job,p.sex)}・Lv.${p.level}・HP ${g.currentHP(state,p)}/${g.outfittedStat(state,p,"hp")}）<br><small>街を離れて砦の守り手として活動中</small></div>
      ${action("recall-fort", "配置解除", "btn", `data-territory="${def.id}" data-person="${p.id}"`)}</li>`).join("")}</ul>`
    : `<p class="fine">現在、守り手は配置されていません。冒険者を配置すると自動撃退と周辺安定化が機能します。</p>`;
  const assignBlock = freeSlots > 0 ? `<div class="fort-assign-block"><h4>冒険者を配置する（空き ${freeSlots} 枠）</h4>
    <p class="fine">配置された冒険者は街を離れている扱いとなり、遠征・街の防衛には参加しません。配置の付け外しはいつでも行えます。</p>
    <div class="scout-choices">${candidates.map(c => action("assign-fort",
      `${esc(c.name)}（${esc(c.job)}・Lv.${c.level}・守備力${c.power}）を配置`, "btn",
      `data-territory="${def.id}" data-person="${c.id}" ${state.raids.active || state.town.repairs.hall ? "disabled" : ""}`)).join("") || '<p class="fine">現在、町から配置できる所属冒険者はいません。</p>'}</div></div>` : "";
  return `<section class="territory-section fort-section"><h3>${icon("shield",16)} ${esc(fort.siteName)}（${esc(fort.levelName)} Lv.${fort.level}）</h3>
    <div class="fort-stats">${statePill}
      <span>耐久 <b>${fort.hp} / ${fort.maxHP}</b></span>
      <span>守備戦力 <b>${fort.power}</b></span>
      <span>配置 <b>${fort.garrison.length} / ${fort.maxGarrison}人</b></span>
      <span>維持費 <b>${fort.upkeep.gold} G${fort.upkeep.food ? "・食料" + fort.upkeep.food : ""} / 週</b></span>
      <span>自動撃退 <b>${fort.repelledCount}回</b></span>
    </div>
    ${fort.lastEvent ? `<p class="fine">直近の状況：${esc(fort.lastEvent)}</p>` : ""}
    <div class="actions">
      ${fort.hp < fort.maxHP || fort.damaged ? action("repair-fort", `砦を修理 ・ ${fort.repair.cost} G`, "primary", `data-id="${def.id}" ${fort.repair.reason ? "disabled" : ""}`) : ""}
      ${fort.upgrade.nextSpec ? action("upgrade-fort", `${fort.upgrade.nextSpec.name}へ増築 ・ ${fort.upgrade.cost} G`, "btn", `data-id="${def.id}" ${fort.upgrade.reason ? "disabled" : ""}`) : ""}
      ${action("dismantle-fort", "砦を解体する", "text-btn", `data-id="${def.id}" ${state.raids.active ? "disabled" : ""}`)}
    </div>
    <h4>配置中の守り手</h4>
    ${garrisonList}
    ${assignBlock}
  </section>`;
}
function territoryModal() {
  const snap = g.territorySnapshot(state, selectedTerritoryId);
  const { def, zone, fresh, displayStatus, activeSub, approaches, emergentDungeons, staticGrowth, fort } = snap;
  const known = !!displayStatus;
  const statusInfo = displayStatus ? g.territoryStatuses[displayStatus] : null;
  const candidates = g.territoryScoutCandidates(state);
  const stdQuote = g.subjugationQuote(state, def.id, "standard");
  const genQuote = g.subjugationQuote(state, def.id, "generous");
  const factionRows = known ? Object.entries(zone.factions).sort((a,b)=>b[1]-a[1]).map(([fid,power]) => {
    const f = g.monsterFactions[fid];
    return `<li><span class="faction-swatch" style="background:${f.color}"></span><div><strong>${esc(f.name)}</strong>（勢力 ${power}）<br><small>${esc(f.note)}</small></div></li>`;
  }).join("") : "<li>未偵察のため、勢力の詳細はまだ分かっていません。偵察を派遣して調べてください。</li>";
  const approachSection = approaches.length ? `<section class="territory-section"><h3>街へ接近中の脅威</h3>
    ${approaches.map(app => {
      const hyakki = app.kind === "hyakki";
      const left = Math.max(0, app.totalSteps - app.step);
      const buttons = teams().map((team, i) => {
        const num = i + 1, issue = g.interceptApproachStatus(state, app.id, num);
        return action("intercept-approach", `${teamName(team)}で迎撃`, hyakki ? "primary" : "btn", `data-id="${app.id}" data-party="${num}" ${issue ? `disabled title="${esc(issue)}"` : ""}`);
      }).join("");
      return `<div class="approach-card ${hyakki ? "is-hyakki" : "is-horde"}">
        <p><span class="territory-pill ${hyakki ? "status-hyakki" : "status-danger"}">${hyakki ? "百鬼夜行" : "接近中"}</span> <strong>${esc(app.title)}</strong>（推定 ${app.count} 体 ・ ${left ? `到達まで約${left}週` : "まもなく到達"}）</p>
        <div class="actions">${buttons}</div>
      </div>`;
    }).join("")}</section>` : "";
  const dungeonRows = [
    ...emergentDungeons.map(d => ({ name: d.name, floors: d.floors, stage: d.stage, emergent: true, rank: d.rank })),
    ...(staticGrowth ? [{ name: staticGrowth.name, floors: g.dungeonInfo(state, staticGrowth.id).floors, stage: staticGrowth.stage, emergent: false, rank: g.dungeonRank(staticGrowth.id, state) }] : [])
  ];
  const dungeonSection = dungeonRows.length ? `<section class="territory-section"><h3>この地域の湧出・成長ダンジョン</h3>
    <ul class="faction-list">${dungeonRows.map(d => {
      const st = g.dungeonGrowthStages[d.stage || 0];
      return `<li><span class="territory-pill ${d.stage >= 3 ? "status-hyakki" : d.emergent ? "status-emergent" : "status-tense"}">${d.emergent ? "新出" : "成長"}・${st.short}</span>
        <div><strong>${esc(d.name)}</strong>（現在 ${d.floors} 層 ／ 必要階級 ${esc(g.rankLabel(state, d.rank))}以上）<br><small>${esc(st.note)}</small></div></li>`;
    }).join("")}</ul>
    <p class="fine">ギルドホールの出発準備から行き先に選んで踏破すると、ダンジョンの成長を鎮静化できます。</p></section>` : "";
  const subSection = activeSub ? `
    <div class="subjugation-active">
      <p><strong>発令中：${esc(activeSub.title)}</strong>（報奨 ${activeSub.reward} G ／ 必要階級 ${esc(g.rankLabel(state,activeSub.rank))}以上）</p>
      <p class="fine">${activeSub.status === "assigned" && activeSub.assignee
        ? (activeSub.assignee.kind === "guest" ? `一般冒険者の${esc(activeSub.assignee.name)}が受注し、現地へ向かっています。週末に結果が届きます。` : `${esc(activeSub.assignee.name)}が討伐にあたっています。`)
        : `現在募集中です（第${activeSub.expiresWeek}週まで）。所属パーティーを派遣するか、週後半に一般冒険者が受注するのを待てます。`}</p>
      <div class="actions">${activeSub.status === "open" ? teams().map((team,i) => {
        const num = i + 1, issue = g.subjugationPartyStatus(state, activeSub.id, num);
        return action("subjugation-party", `${teamName(team)}を派遣`, "primary", `data-id="${activeSub.id}" data-party="${num}" ${issue ? `disabled title="${esc(issue)}"` : ""}`);
      }).join("") + action("cancel-subjugation","依頼を取り下げる（返金）","btn",`data-id="${activeSub.id}"`) : ""}</div>
    </div>` : `
    <p class="fine">危険・緊張状態、または接近中の脅威が確認された生息域へ、ギルドから早期討伐依頼を出せます。所属パーティーだけでなく、条件を満たす一般冒険者も受注して向かいます。</p>
    <p>対象勢力：<strong>${esc(stdQuote.faction.name)}</strong> ／ 必要階級：${esc(g.rankLabel(state,stdQuote.rank))}以上 ／ 危険度：${stdQuote.risk}</p>
    <div class="actions">
      ${action("issue-subjugation", `早期討伐依頼を出す ・ ${stdQuote.reward} G`, "primary", `data-id="${def.id}" data-tier="standard" ${stdQuote.reason ? "disabled" : ""}`)}
      ${action("issue-subjugation", `厚遇で早期討伐を出す ・ ${genQuote.reward} G`, "btn", `data-id="${def.id}" data-tier="generous" ${genQuote.reason ? "disabled" : ""}`)}
    </div>
    ${stdQuote.reason ? `<p class="fine">${esc(stdQuote.reason)}</p>` : ""}`;
  return modalHead("compass", `${def.name}（${def.direction}）`) + `
    <div class="territory-modal-head">
      <span class="territory-pill status-${displayStatus || "unknown"}">${statusInfo ? statusInfo.name : "未偵察"}</span>
      <span>${g.roadNames[def.road]}方面${g.dungeonOpen(state, def.dungeon) ? " ／ 近隣ダンジョン：" + esc(g.dungeons[def.dungeon].name) : ""}</span>
      <span>${zone.observedWeek ? `第${zone.observedWeek}週に確認${fresh ? "" : "（情報が古くなっています）"}` : "まだ偵察されていません"}</span>
    </div>
    <p>${known ? esc(zone.situation) : "まだ偵察の報告がありません。狩人や盗賊など偵察に長けた冒険者を送ると、勢力の状態や危険の兆しを早めに掴めます。"}</p>
    ${known ? `<div class="tension-meter"><span>緊張度 ${zone.tension} / 100</span><div class="tension-bar"><i class="status-${displayStatus}" style="width:${zone.tension}%"></i></div></div>` : ""}
    ${zone.lastEvent && known ? `<p class="fine">直近の動き：${esc(zone.lastEvent)}</p>` : ""}
    ${approachSection}
    ${fortSectionHtml(def, fort)}
    ${dungeonSection}
    <section class="territory-section"><h3>生息するモンスター勢力</h3><ul class="faction-list">${factionRows}</ul></section>
    <section class="territory-section"><h3>早期討伐依頼</h3>${subSection}</section>
    <section class="territory-section"><h3>この生息域を偵察する</h3>
      <p class="fine">狩人・盗賊・感知職など偵察に長けた冒険者は、周辺1〜2域も合わせて調査できます（個人 20 G ／ 隊 30 G）。</p>
      <div class="scout-choices">
        ${candidates.solo.slice(0, 6).map(c => action("dispatch-scout", `${esc(c.name)}（${esc(c.job)}・${c.label}）・${c.cost}G`, "btn",
          `data-territory="${def.id}" data-person="${c.id}" ${g.guildGold(state) < c.cost || state.raids.active || state.town.repairs.hall ? "disabled" : ""}`)).join("") || '<p class="fine">現在偵察に向かえる所属冒険者はいません。</p>'}
        ${candidates.group.map(c => action("dispatch-scout", `${esc(c.name)}で偵察（${c.label}）・${c.cost}G`, "btn",
          `data-territory="${def.id}" data-party="${c.partyNumber}" ${g.guildGold(state) < c.cost || state.raids.active || state.town.repairs.hall ? "disabled" : ""}`)).join("")}
      </div>
    </section>`;
}
function scoutPatrolModal() {
  const candidates = g.territoryScoutCandidates(state);
  return modalHead("compass","周辺の広域偵察を派遣") + `
    <p>未調査または緊張が高まっていそうな生息域を優先して偵察し、結果を伝書で報告します。偵察に長けた冒険者（狩人・盗賊・感知職）ほど広い範囲を一度に調べられます。</p>
    <section class="territory-section"><h3>個人で偵察（20 G）</h3>
      <div class="scout-choices">${candidates.solo.map(c => action("dispatch-scout",
        `${esc(c.name)}（${esc(c.job)}・${c.label}）・${c.cost}G`, c.specialist ? "primary" : "btn",
        `data-person="${c.id}" ${g.guildGold(state) < c.cost || state.raids.active || state.town.repairs.hall ? "disabled" : ""}`)).join("") || '<p class="fine">現在、町で偵察に向かえる所属冒険者はいません。</p>'}</div></section>
    <section class="territory-section"><h3>パーティーで偵察（30 G）</h3>
      <div class="scout-choices">${candidates.group.map(c => action("dispatch-scout",
        `${esc(c.name)}（${c.members.map(esc).join("・")}・${c.label}）・${c.cost}G`, "btn",
        `data-party="${c.partyNumber}" ${g.guildGold(state) < c.cost || state.raids.active || state.town.repairs.hall ? "disabled" : ""}`)).join("") || '<p class="fine">現在、待機中で偵察に向かえるパーティーはありません。</p>'}</div></section>`;
}
function townView(people,taxes) {
  const totals = g.townTotals(state.town);
  const omen = state.town.landmark === "observatory" ? `<p class="raid-bulletin"><b>今週の星読み ・ ${g.luckyWeek(state.week) ? "吉" : "凶"}</b>　${g.luckyWeek(state.week) ? "深層の罠は静かです。宝箱では星図の導きで鉱石をもう1個拾えます。" : "深層の罠が活発です。星図を携えた隊は罠を感知できます。"}</p>` : "";
  return (page === "town" && handbook.goalsOpen && state.week <= 4 ? starterGoals() : "") + (page === "town" ? huntBulletin() : "") + raidBulletin() + (page === "town" ? monsterEventBulletin() + territoryLetters(true) + discoveryLetters(true) : "") + specialVisitLetters(true) + omen + `<figure class="village-map">${townViewControls()}${panorama("town","円形広場にギルドホールが面する木もれびの里と、森・山・洞窟へ続く周辺の世界。町の空き区画を選ぶと建築できます。")}
    <figcaption>${icon("map",17)} 空きのある区画を選んで建築 <span>ドラッグやズームで外の世界の生息域・勢力図まで見渡せます。${showTerritories ? "（緑：共存 ／ 黄：緊張 ／ 赤：危険 ／ 灰：未偵察）" : ""}</span></figcaption></figure>
    ${territoryOverviewPanel()}
    ${partyBoard(false)}<dl class="town-ledger">
      <div><dt>${icon("home",16)} 通常区画の建築数</dt><dd>${g.territoryPlots.filter(plot=>state.town.plots[plot.id]).length}<small> / ${g.territoryPlots.length} 区画</small></dd></div>
      <div><dt>${icon("flag",16)} 防衛専用地</dt><dd>${g.defenseSpots.filter(p=>state.town.plots[p.id]).length}<small> / ${g.defenseSpots.length} か所</small></dd></div>
      <div><dt>${icon("shield",16)} 防衛値</dt><dd>${totals.defense}</dd></div>
      <div><dt>${icon("sprout",16)} 食料ストック</dt><dd>${state.town.food}<small>（＋${totals.food} / 週）</small></dd></div>
      <div><dt>${icon("coin",16)} 施設収入</dt><dd>${totals.income}<small> G / 週</small></dd></div>
      <div><dt>${icon("map",16)} 今週の観光客</dt><dd>${taxes.visitors}<small> 人</small></dd></div>
    </dl><details class="rules"><summary>今週の税収見込み　${taxes.total} G</summary>
      <p>${tourismDetails(taxes)}</p><p>週末にギルド金庫へ入金します。観光客は観光施設・名声・ギルドランク・町の建築数に応じて増えます。</p></details>${facilityList()}${raidAftermath()}<section class="panel padded"><h2>ホールの来訪者</h2><p>${g.visitorList(state).filter(p=>!p.mission).length}人が滞在中 ・ 名声 ${g.fame(state)}</p>${action("nav","来訪者に会う","btn",'data-id="roster" data-section="guests"')}</section><details class="town-residents"><summary>住人・雇用候補のうち町にいる人（${people.length}人）</summary>
    <ul>${people.map(p => `<li>${p.voice.job ? portrait(p.voice,"resident-portrait") : asset("px_"+p.sprite+"_front","resident-art")}<div><b>${esc(p.name)}</b><small>${p.role}</small></div></li>`).join("")}</ul></details>`;
}

function sceneChatterRate(kind) {
  if (state.chatterRate === "off" || modal || document.hidden || state.clock.paused) return "off";
  if (kind === "town" && page !== "town") return "off";
  if (kind === "dungeon" && (page !== "hall" || selected().trip?.paused || selected().trip?.pending)) return "off";
  if (urgent()) return "off";
  return state.chatterRate;
}
let townScene, stopDungeon, previousDrawer, restoringView;
function render() {
  rememberGoals();
  refreshNotice();
  const people = townPeople();
  const taxes = g.tourismReport(state);
  const walkers = people.concat(g.visitorList(state).filter(p=>!p.mission).map(p=>({id:p.id,sprite:g.characterArt(p).stack,name:g.familiarName(p),voice:p})),touristWalkers(taxes.visitors));
  const repairs = Object.entries(state.town.repairs).map(([id,job])=>[id,job.remaining>0]);
  const built = GuildVoxelMaps.townAppearances(state.town);
  const fortList = fortOverlayData();
  const fortDigest = fortList.map(f => [f.id, f.level, f.damaged, f.supplied, f.garrisonCount]);
  const territoryDigest = showTerritories ? territoryOverlayData().map(t => [t.id, t.status, t.dominant, t.activeSub, t.fresh, t.emergentCount, t.growthStage, t.approach?.id, t.approach?.step]) : false;
  const layout = JSON.stringify([built,state.town.landmark,repairs,walkers.map(p=>[p.id,p.sprite,p.name,p.scale]),territoryDigest,fortDigest]);
  const previous = townScene;
  const scroll = previous?.viewport.clientWidth ? [previous.viewport.scrollLeft, previous.viewport.scrollTop] : previous?.scroll;
  const featsOpen = $("#guild-feats")?.open;
  const familyOpen = $("#family-panel")?.open;
  const inventoryOpen = $("#party-inventory")?.open;
  const drawerScroll = $("#management")?.scrollTop || 0;
  stopDungeon?.();
  stopDungeon = null;
  sidebar(); topbar();
  // Keep the hall ready behind the closed drawer, including restored expedition controls.
  const drawerId = page==="town" ? "hall" : page;
  const [symbol,tabLabel] = panes[drawerId];
  const label = drawerId === "hall" ? hallLabel() : drawerId === "shops" && activeShop ? (activeShop === "hall" ? "町の鍛冶屋" : g.shopTypes[state.town.workshops[activeShop].type].name) : tabLabel;
  let drawer;
  if (drawerId === "hall") {
    drawer = selected().phase === "prep" ? partyBoard(true) + hall() : hall() + partyBoard(true);
    drawer += (page === "hall" ? huntBulletin() : "") + visitorBoard() + guildCharter() + metricsPanel() + facilityList();
  } else {
    drawer = ({roster,shops,mail:mailbox,history:journalPage}[drawerId])();
  }
  $("#screen").innerHTML = (saveWarning?`<p role="status" class="warning">${esc(saveWarning)}</p>`:"")+
    `<div class="town-overview">${townView(people,taxes)}</div><section id="management" aria-label="${label}" ${page==="town"?"hidden":""}>
    <div class="drawer-bar">${icon(symbol,19)}<h2>${label}</h2>
    ${action("close-drawer",icon("arrow",16)+" 戻る","btn back-btn",'aria-label="前の画面に戻る"')}</div>
    <div class="drawer-body">${drawer}</div></section>`;
  if (familyOpen && $("#family-panel")) $("#family-panel").open = true;
  if (featsOpen && $("#guild-feats")) $("#guild-feats").open = true;
  if (inventoryOpen && $("#party-inventory")) $("#party-inventory").open = true;
  const canvas = $("canvas[data-scene]");
  if (canvas) {
    const viewport = canvas.closest(".town-scroll");
    const emblem = state.guildProfile.emblem;
    if (previous && previous.layout === layout && previous.emblem === emblem) {
      viewport.replaceWith(previous.viewport);
    } else {
      previous?.stop();
      townScene = {layout,emblem,viewport,stop:GuildScenery.mount(canvas,
        {people:walkers,chatterRate:sceneChatterRate,camera:townCamera,expanded:true,zoom:townZoom,zoomChanged:updateTownZoom,selectPerson:selectTownPerson,turn:delta=>changeTownView(true,delta),url:assetUrl,time:worldSeconds,raidScene:townRaidScene,built,landmark:state.town.landmark,emblem,selectPlot,activePlot,ranges:plot=>plot.sites?.filter(site=>state.town.defenses[site]).map(site=>({center:g.defenseCenter(site,state.town.plots),range:g.defenseStats(state,site).range})) || [],territories:()=>showTerritories ? territoryOverlayData() : null,forts:fortMapData(),fortOverlay:()=>fortOverlayData(),openHall:()=>navigate("hall")})};
    }
    townScene.scroll = scroll;
    if (townScene.viewport.clientWidth) {
      if (scroll) townScene.viewport.scrollTo(...scroll);
      else {
        townScene.viewport.scrollTo(
          (townScene.viewport.scrollWidth - townScene.viewport.clientWidth) / 2,
          (townScene.viewport.scrollHeight - townScene.viewport.clientHeight) / 2
        );
      }
    }
    if (page==="hall" && selected().phase==="explore") {
      stopDungeon = GuildScenery.mount($('canvas[data-scene="dungeon"]'),
        {people:expeditionPeople(selected().trip),chatterRate:sceneChatterRate,trip:selected().trip,url:assetUrl,fraction:stepFraction});
    }
  }
  const drawerKey = page === "shops" ? page + "/" + (activeShop || "") : page;
  $("#management").scrollTop = restoringView?.drawerScroll ?? (previousDrawer === drawerKey ? drawerScroll : 0);
  previousDrawer = drawerKey;
  if (restoringView) {
    window.scrollTo(0, restoringView.windowScroll);
    restoringView = null;
  }
  refreshTutorial();
}
const stepSpeed = (team = selected()) => team.trip?.speed === 2 ? 2 : 1;
const clocks = new Map();
function stepFraction(team = selected()) {
  const clock = clocks.get(team);
  if (!clock) return 0;
  if (!clock.timer) return clock.fraction;
  if (!clock.delay) return 1;
  return Math.min(1, clock.fraction + (1 - clock.fraction) * (performance.now() - clock.started) / clock.delay);
}
function clockStage(t) {
  if (t.rescue) return t.node + "/rescue/" + t.rescue.elapsed;
  return t.node + "/" + (t.fight?.turn ?? "walk");
}
function scheduleStep() {
  const emergency = urgent();
  for (const team of teams()) {
    const t = team.trip, old = clocks.get(team);
    if (team.phase !== "explore") {
      clearTimeout(old?.timer); clocks.delete(team); continue;
    }
    const stage = clockStage(t);
    const waitingForRescue = t.rescue?.dispatched === false && t.rescue.elapsed > g.rescueGrace;
    const running = !waitingForRescue && !state.clock.paused && !document.hidden && !emergency && !t.paused && !t.pending;
    const speed = stepSpeed(team);
    if (old && old.trip === t && old.stage === stage && old.speed === speed && Boolean(old.timer) === running) continue;
    const previous = old?.trip === t && old.stage === stage ? stepFraction(team) : old ? 0 : t.progress || 0;
    const fraction = previous < .01 ? 0 : previous;
    clearTimeout(old?.timer);
    const duration = t.fight && t.paced ? 1000 : 2000;
    const delay = duration / speed * (1 - fraction);
    const clock = { trip:t, stage, speed, fraction, timer:null, delay, started:performance.now() };
    clocks.set(team, clock);
    if (running) clock.timer = setTimeout(() => advanceExpedition(team), clock.delay);
  }
}
let interruptedModal = "", emergencyOrigin, interruptedCreator;
function surfaceEmergency() {
  const team = urgent();
  if (!team) {
    if (modal === "urgent") {
      if (interruptedModal) {
        modal = interruptedModal;
        interruptedModal = "";
        if (modal === "create" && interruptedCreator) {
          $("#dialog-body").replaceChildren(...interruptedCreator);
          interruptedCreator = null;
          updatePreview();
        } else drawModal();
      } else {
        closeModal();
        if (emergencyOrigin) restoreView(emergencyOrigin);
        emergencyOrigin = null;
      }
    }
    return;
  }
  if (modal !== "urgent") {
    interruptedModal = modal;
    if (modal === "create" && $("#dialog-body").childNodes)
      interruptedCreator = Array.from($("#dialog-body").childNodes);
    // A pending emergency on load opens directly on the party that sent it.
    if (!modal && previousDrawer) emergencyOrigin = currentView();
    if (modal === "profile") profileDraft = readProfile($("#profile-editor"));
  }
  if (!interruptedModal) {
    state.selectedParty = g.partyNumber(state, team);
    page = "hall";
  }
  showModal("urgent");
}
function advanceExpedition(team) {
  delete team.trip.progress;
  const featCount = state.guildProgress.feats.length;
  const knownPlaces = Object.keys(state.discoveries).length;
  g.step(state, team);
  const discovered = Object.keys(state.discoveries).length !== knownPlaces;
  const watchingTrip = page === "hall" && team === selected();
  const previousWarning = saveWarning;
  surfaceEmergency();
  if (["character","gambits","retirement"].includes(modal) && !g.person(state,characterId)) closeModal();
  save();
  if (team.phase === "report" || team.trip.unit.some(u=>u.id===characterId)) refreshCharacter();
  if (team.phase === "report" || team.trip.rescue || team.trip.pending || (discovered && !watchingTrip) || state.guildProgress.feats.length !== featCount || saveWarning !== previousWarning) {
    render();
    if (urgent()) focusEmergency();
    else if ((team.phase === "report" || discovered) && (modal === "prepare" || modal === "plot")) drawModal();
  } else if (watchingTrip) {
    const inventory = $("#party-inventory");
    if (inventory) {
      const open = inventory.open;
      inventory.outerHTML = partyInventory();
      $("#party-inventory").open = open;
    }
    $("#scene-location").textContent = sceneLocation(team.trip);
    $("#trip-progress").innerHTML = tripProgress(team.trip);
    $("#combat-readout").innerHTML = combatReadout(team.trip);
    $("#trip-log").innerHTML = logs([...team.trip.log].reverse());
    $(".party-members").innerHTML = team.trip.unit.map(u => partyRow(u.id, u)).join("");
  }
  if (modal === "prepare") {
    document.querySelectorAll?.("[data-member-status]").forEach(el => {
      el.innerHTML = assignmentHint(who(el.dataset.memberStatus));
    });
  }
  refreshNotice();
  scheduleStep();
}
function focusEmergency() {
  $("#dialog-body [data-action='reply']")?.focus();
}
const choiceText = { grove:"採集路へ進む", pass:"岩場の近道へ", return:"今すぐ帰還する", delegate:"リーダーに任せる", carry:"担いで続行", med:"回復薬を1本使う" };
function mapView(t) {
  if (t.dungeon && t.dungeon !== "moss") {
    const rooms = g.tripRooms(t), here = rooms[t.node];
    return `<p>第${here.sheet}階 ・ ${here.name}</p><p class="fine">進める場所　${here.next.map(id => rooms[id].name).join(" ／ ")}</p>`;
  }
  const groveGathered = t.route === "grove" && t.cargo.ore > 0;
  const places = [
    ["gate", "入口", "spring", 8, 53, t.steps > 0],
    ["meadow", "野原", "gather", 26, 53, t.cargo.herb > 0],
    ["fork", "分岐", "path", 44, 53, Boolean(t.route)],
    ["grove", "採集路", "gather", 65, 24, groveGathered],
    ["pass", "近道", "rock", 60, 76, t.wins >= 1],
    ["vein", "鉱脈", "chest", 77, 76, t.wins >= 2],
    ["home", "帰還", "stairs", 92, 53, groveGathered || t.wins >= 2]
  ];
  const chips = places.map(([id, name, kind, x, y, done]) => {
    const current = id === t.node;
    return `<span style="left:${x}%;top:${y}%" class="map-node ${current ? "here" : ""}" ${current ? 'aria-current="location"' : ""}>
      ${asset(`chip_dun_${kind}_${done ? "done" : "normal"}`, "", done ? "探索済み" : "")}<small>${name}</small></span>`;
  }).join("");
  return `<div class="map-view" role="group" aria-label="固定1階の分岐図。現在地：${g.tripRooms(t)[t.node].name}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="8,53 26,53 44,53 65,24 92,53"/><polyline points="44,53 60,76 77,76 92,53"/></svg>${chips}</div>`;
}
function logs(entries) {
  return `<ol class="logs">${entries.map(e=>`<li><small>${e.step}歩</small><span>${esc(e.message)}</span></li>`).join("")}</ol>`;
}
function combatNotes() {
  return `<details class="rules"><summary>自動戦闘の計算と療養</summary><div class="enemy-info">${asset("boar")}<p><b>苔イノシシ</b><br>HP13 ／ 攻31 ／ 防4 ／ 速10</p></div><p>速の高い順に行動。苔イノシシは残HPが最も低い仲間を狙います。同値は編成順です。ダメージ＝max(1, ⌊攻×武器倍率−相手の防×0.5⌋)。10ラウンドで未決着なら帰還します。</p><p>技や手当てはMPを2消費。HPが0になるたび死亡回数が増え、${g.deathThreshold(state)}回目で永久消失します。重度の捻挫は2週間、骨折は4週間で復帰します。錬金術師の店があると骨折は3週間に短縮されます。宿屋と食べ物屋は週ごとの回復を助けます。</p></details>`;
}
function tripProgress(t) {
  return `${mapView(t)}<div class="location">${tag(t.steps+" 歩","mint")}<b>${g.tripRooms(t)[t.node].name}</b></div>
    <div class="ledger"><div>受注依頼<b>${g.quests[t.quest].name}</b></div><div>荷物<b>薬草 ${t.cargo.herb} ・ 鉱石 ${t.cargo.ore} ・ 薬 ${t.meds}</b></div></div>`;
}
function combatReadout(t) {
  const f = t.fight, events = t.effects || [];
  if (!f && !events.length) return "";
  const enemies = f?.enemies.map(e => g.foes[e.kind].name+" HP "+e.hp+"/"+g.foes[e.kind].hp+(e.casting ? " ・ 詠唱中" : "")).join(" ／ ");
  return `<div class="battle-readout"><b>${f ? "戦闘中" : "戦闘終了"}${enemies ? "　"+enemies : ""}</b>
    ${events.map(e => `<span>${esc(e.message)}</span>`).join("")}</div>`;
}
function rescueStatus(t) {
  return t.rescue.dispatched === false ? "救助隊の派遣待ち" : "救助隊が捜索中";
}
function rescueNotice(team) {
  const t = team.trip, search = t?.rescue;
  if (team.phase !== "explore" || !search || !t.unit.some(u=>u.state === "captured")) return "";
  const left = Math.max(0,g.rescueGrace-search.elapsed);
  const travel = Math.max(1,(state.town.landmark === "castle" ? 1 : 3)-(search.travel || 0));
  return `<section class="raid-bulletin"><b>${teamBadge(team)} ・ ${rescueStatus(t)}</b><p>${t.unit.filter(u=>u.state === "captured").map(u=>esc(who(u.id).name)).join("・")}が捕縛されています。救出の猶予は残り${left}手、到着まで${travel}手です。期限を過ぎると負傷や精神崩壊、妊娠、死亡の恐れがあります。</p>
    ${search.dispatched ? "" : action("dispatch-rescue","救助隊を派遣","primary",`data-party="${g.partyNumber(state,team)}"`)}</section>`;
}
function sceneLocation(t) {
  const status = t.rescue ? rescueStatus(t) : t.pending ? "返信待ち" : t.paused || state.clock.paused ? "一時停止" : `${t.steps} 歩`;
  return `${g.tripRooms(t)[t.node].name} ・ ${status}`;
}
function explore() {
  const t = selected().trip, c = t.pending;
  const comm = c ? action("nav",teamName(selected())+(c.type === "crisis" ? "から緊急通信" : "の伝書を読む"),"btn",'data-id="mail"') : "";
  return sceneHead("compass",demo ? "探索の見守り窓 ・ デモ" : "探索の見守り窓",teamBadge(selected())+" ・ "+(t.dungeonSpec?.name || g.getDungeon(state, t.dungeon || "moss")?.name || t.dungeon),cap("第 "+g.tripRooms(t)[t.node].sheet+" 階"))+
    `<figure class="scene-frame">${panorama("dungeon","苔むす洞窟の小道を、遠征メンバーが隊列を組んで進む。")}
    <figcaption class="scene-caption"><h2>${icon(c?"mail":"flag",19)}<span id="scene-location">${sceneLocation(t)}</span></h2>
    <div class="actions">${action("pause",t.paused?"隊を再開":"隊を一時停止","btn",c?"disabled":"")}${action("speed","速度 ×"+stepSpeed(),"btn",c?"disabled":"")}</div></figcaption><div id="combat-readout" role="status">${combatReadout(t)}</div></figure>
    <div class="dashboard"><div class="left-col">${comm}<section class="panel padded">${title("map","探索地図")}
    <div id="trip-progress">${tripProgress(t)}</div>
    <div class="actions">${action("return","帰還する","btn",c || t.rescue ? "disabled" : "")}</div>${combatNotes()}</section></div>
    <div class="right-col">${partyPanel()}<section class="panel padded">${title("book","探索日誌")}<div id="trip-log">${logs([...t.log].reverse())}</div></section></div></div>`;
}
function ledger(r) {
  const rows=[["reward","依頼報酬",1]];
  if (r.actual.tribute !== undefined) rows.push(["tribute",`ギルドへ上納（${r.actual.tributeRate}%）`,-1],["partyReward","上納後の隊の取り分",1]);
  rows.push(["share","仲間への分配",-1],["food","食料",-1],["medicine","使用した薬",-1],["wages","所属冒険者の給与",-1]);
  if (r.actual.equipmentCost) rows.push(["equipmentCost","隊の装備購入",-1]);
  if (r.actual.walletSurplus !== undefined) rows.push(["walletSurplus","余剰金をギルド金庫へ",1]);
  rows.push(["net","ギルド・隊の合計収支",1]);
  return `<table class="accounts"><thead><tr><th>帳簿</th><th>見積</th><th>実額</th></tr></thead><tbody>${rows.map(([k,name,sign])=>`<tr><th>${name}</th><td>${r.quote[k] === undefined ? "—" : signed(sign*r.quote[k])}</td><td>${signed(sign*r.actual[k])} G</td></tr>`).join("")}</tbody></table>`;
}
function report(r, live) {
  const q=g.quests[r.quest], reasons=[`勝利${r.wins}戦・依頼${r.success?"達成":"未達"}`,"直近の達成率と消失による減点",`重傷の新規発生 ${r.severe}人`,`達成分配 ${r.success?"+2":"0"}・負傷 ${r.wounded}人`];
  return `<div class="report-wrap"><div class="section-title"><h2>${icon("flag",23)}第${r.week}週　${teamName(teams()[r.partyNumber - 1])}の帰還報告</h2>${tag(r.success?"依頼達成":"依頼未達",r.success?"mint":"rose")}</div>
    <div class="split"><section class="panel padded"><h3>${q.name}</h3><p>${esc(r.reason)}。${g.items[q.item].name}${r.delivered}個を納品。</p>${ledger(r)}
    <p class="fine">精算時のギルド金庫 ${r.returnedGold} G${r.returnedWallet === undefined ? "" : ` ／ 隊の残高 ${r.returnedWallet} G（今回の補給費負担 ${r.actual.partyCosts} G）`} ／ 帰還後の売却 ＋${r.sold} G</p>
    ${r.log.filter(e => e.outfit).map(e => `<p><b>装備の支度</b>　${esc(e.message)}</p>`).join("")}
    ${r.log.filter(e => e.relic).map(e => `<p><b>一点物の発見</b>　${esc(e.message)}</p>`).join("")}
    ${r.log.filter(e => e.discovery).map(e => `<p><b>新天地の発見報告</b>　${esc(e.message)}</p>`).join("")}
    <div class="ledger"><div>${r.actual.equipmentCost === undefined ? "今回の余剰" : "ギルド倉庫へ移した素材"}<b>薬草 ×${r.surplus.herb} ・ 鉱石 ×${r.surplus.ore}</b></div><div>研究に卸した鉱石<b>${r.donated}個</b></div></div></section>
    <section class="panel padded">${title("chart","ギルドの指標")}<div class="report-metrics">${labels.map((name,i)=>`<div><b>${name}</b><span>${r.before[i]} → ${r.after[i]}</span>${tag(signed(r.after[i]-r.before[i]),r.after[i]<r.before[i]?"rose":"mint")}<small>${reasons[i]}</small></div>`).join("")}</div></section></div>
    <div class="split"><section class="panel padded">${title("team","仲間の様子",cap("基礎 EXP ＋"+r.xp))}${r.unit.map(u=>`<div class="return-row">${portrait(who(u.id))}<b>${esc(who(u.id).name)}</b><span>${names[u.state]}${u.state==="lost" ? "" : " ・ EXP ＋"+(u.xp ?? r.xp)} ・ ${u.state==="lost"?"永久消失":u.endOfLife?"帰還後に天寿を全う":u.recoveryWeek?"第"+u.recoveryWeek+"週以降に復帰":u.injury?esc(u.injury.kind)+"・第"+u.injury.readyWeek+"週復帰":u.state==="severe"?"翌週は療養":"翌週出撃可"}${u.moraleChange == null ? "" : " ・ 士気 "+signed(u.moraleChange)}</span></div>`).join("")}
    <details class="rules"><summary>判断と結果の記録</summary>${logs(r.log)}</details></section>${live?stockPanel():""}</div>
    ${live && waitingLetters().length ? `<div class="close-day">${waitUntilNextWeek()}</div>` : live?`<div class="close-day"><p>${g.anyAway(state)?"遠征中の隊がすべて帰還すると、週を締められます。":state.unlocked?"翌週へ向けて、仲間を休ませましょう。":"トトがマルタに帰還を知らせました。来週、新しい注文が届きます。"}</p>${action("next",icon("sun",17)+" 週を締めて翌週へ","primary",g.anyAway(state)?'disabled title="全隊の帰還を待ってください"':"")}</div>`:""}</div>`;
}
let characterReturn;
function modalHead(sym,name) {
  const control = characterReturn && modal !== "character" ? action("dialog-back",icon("arrow",16)+" 戻る","btn back-btn",'aria-label="人物手帳に戻る"') : action("close",icon("close",19),"icon-btn",'aria-label="閉じる"');
  return `<div class="modal-head"><h2 id="dialog-title">${icon(sym,24)}${name}</h2>${control}</div>`;
}
let profileSlot, profileDraft, emblemUpload;
const policySuggestions = ["安全第一", "深く潜る", "稼ぎ重視"];
const emblemPalette = [
  ["深緑","#456449"], ["青磁","#72a693"], ["藍","#345778"], ["空色","#83bddd"],
  ["藤","#8973aa"], ["葡萄","#703756"], ["茜","#b14d49"], ["琥珀","#ca8842"],
  ["金","#f4dfa4"], ["象牙","#fff6df"], ["銀","#b8c3c8"], ["墨","#343b32"]
];
function emblemColorField(name, label, color) {
  return `<div class="emblem-color"><label>${label}<input type="color" name="${name}" value="${color}"></label>
    <div class="emblem-palette" role="group" aria-label="${label}の候補">${emblemPalette.map(([tone,hex]) =>
      action("emblem-color", "", "emblem-swatch", `data-field="${name}" data-id="${hex}" style="--swatch:${hex}" title="${tone}" aria-label="${label}を${tone}にする"`)
    ).join("")}</div></div>`;
}
function emblemPreview(emblem) {
  return emblem.mode === "upload" && !emblem.image ? "" : drawEmblem(emblem);
}
function profileForm() {
  const guild = profileSlot === 0, p = profileDraft, emblem = p.emblem;
  const choices = (items, current) => Object.entries(items).map(([key, label]) =>
    `<option value="${key}" ${key === current ? "selected" : ""}>${label}</option>`).join("");
  return modalHead("edit", guild ? "ギルド設定" : `第${profileSlot}隊の設定`) +
    `<form id="profile-editor">
      <label>${guild ? "ギルド名" : "パーティー名"}<input name="name" required value="${esc(p.name)}"></label>
      ${guild ? `<label>目的<input name="purpose" value="${esc(p.purpose)}" placeholder="辺境の平和を守る"></label>
        <label>ギルド方針<input name="policy" value="${esc(p.policy)}"></label>
        <div class="policy-suggestions" role="group" aria-label="方針の候補">${policySuggestions.map(label =>
          action("suggest-policy", label, "btn", `data-id="${label}"`)).join("")}</div>
        <label>所属隊の依頼報酬の上納率（%）<input name="tributeRate" type="number" min="0" max="${Guild.maxTributeRate}" step="1" required value="${p.tributeRate ?? state.tributeRate}"></label>
        <fieldset><legend>階級と昇級試験</legend>
          <label>階級名（低い順に1行1段）<textarea name="rankNames" required rows="5">${esc((p.rankNames || state.ranks.names).join("\n"))}</textarea></label>
          <small>段を減らしても取得済みの段位は記録されます。設定にない段位を要する依頼は休止します。</small>
          <label>試験の重点<select name="examFocus">${choices(g.examFocuses,p.examFocus || state.ranks.focus)}</select></label>
          <label>合格ライン<select name="examStrictness">${choices(g.examLines,p.examStrictness || state.ranks.strictness)}</select></label>
          <small>厳格な試験ほど、合格時にギルドの名声が上がります。</small>
        </fieldset>
        <label>能力の振り直し<select name="allowStatReset">${choices({yes:"許可（"+g.resetCost+" G）",no:"禁止"},(p.allowStatReset ?? state.allowStatReset) ? "yes" : "no")}</select></label>` : ""}
      <fieldset class="emblem-editor"><legend>エンブレム</legend>
        <div class="emblem-fields"><div id="emblem-preview">${emblemPreview(emblem)}</div>
        <div class="emblem-controls">
          <label class="emblem-wide">作成方法<select name="mode" id="emblem-mode">${choices({compose:"組み合わせ",upload:"画像アップロード"}, emblem.mode || "compose")}</select></label>
          <label>土台の形<select name="shape">${choices(g.emblemShapes, emblem.shape)}</select></label>
          <label>装飾<select name="frame">${choices(g.emblemFrames, emblem.frame || "line")}</select></label>
          <div id="emblem-symbol" class="emblem-wide" ${emblem.mode === "upload" ? "hidden" : ""}>
            <label>紋様<select name="symbol">${choices(g.emblemSymbols, emblem.symbol)}</select></label></div>
          <div id="emblem-upload" class="emblem-wide" ${emblem.mode === "upload" ? "" : "hidden"}>
            <label>エンブレム画像<input type="file" id="emblem-file" accept="image/png,image/jpeg,image/webp" aria-describedby="emblem-hint emblem-status"></label>
            <small id="emblem-hint">PNG・JPEG・WebP。中央を正方形に切り抜いて保存します。</small>
            <small id="emblem-status" role="status">${emblemUpload ? "画像を読み込み中…" : ""}</small></div>
          ${emblemColorField("ground", "地色", emblem.ground)}
          ${emblemColorField("ink", "紋様・装飾色", emblem.ink)}
        </div></div></fieldset>
      <div class="actions"><button type="submit" id="profile-save" class="primary" ${emblem.mode === "upload" && (emblemUpload || !emblem.image) ? "disabled" : ""}>設定を保存</button>${action("close", "キャンセル")}</div>
    </form>`;
}
function readProfile(form) {
  const { name, purpose, policy, shape, symbol, ground, ink, frame, mode, tributeRate, allowStatReset, rankNames, examFocus, examStrictness } = Object.fromEntries(new FormData(form));
  return { name, purpose, policy, tributeRate:tributeRate === undefined ? undefined : Number(tributeRate), rankNames:rankNames?.trim().split(/\r?\n/), examFocus, examStrictness, allowStatReset: allowStatReset !== "no",
    emblem: { shape, symbol, ground, ink, frame, mode, image:profileDraft.emblem.image } };
}
function updateEmblem(form) {
  const emblem = readProfile(form).emblem, upload = emblem.mode === "upload";
  $("#emblem-upload").hidden = !upload;
  $("#emblem-symbol").hidden = upload;
  $("#profile-save").disabled = upload && (Boolean(emblemUpload) || !emblem.image);
  $("#emblem-preview").innerHTML = emblemPreview(emblem);
}
async function readEmblem(input) {
  const file = input.files[0];
  if (!file) return;
  const ticket = emblemUpload = {};
  const current = () => emblemUpload === ticket && (modal === "profile" || interruptedModal === "profile");
  $("#emblem-status").textContent = "画像を読み込み中…";
  updateEmblem(input.form);
  let message = "";
  try {
    const canvas = await squareImage(file, 128);
    let image = canvas.toDataURL("image/webp", .8);
    if (!g.validEmblemImage(image)) {
      const small = document.createElement("canvas");
      small.width = small.height = 64;
      small.getContext("2d").drawImage(canvas, 0, 0, 64, 64);
      image = small.toDataURL("image/png");
    }
    if (!g.validEmblemImage(image)) throw Error("画像を保存サイズに変換できませんでした。");
    if (current()) profileDraft.emblem.image = image;
  } catch (error) {
    message = error.message;
  } finally {
    if (current()) {
      emblemUpload = null;
      input.value = "";
      if (modal === "profile") {
        $("#emblem-status").textContent = message;
        updateEmblem($("#profile-editor"));
      }
    }
  }
}
let selectedPlot, commercialCatalog = false;
function activePlot() {
  if (modal === "plot") return selectedPlot;
  const button = document.activeElement;
  if (button?.dataset.action === "plot" && button.matches(":focus-visible"))
    return button.dataset.id === "hill" ? GuildVoxelMaps.hillPlot : g.allPlots.find(plot => plot.id === button.dataset.id);
}
function selectPlot(id) {
  commercialCatalog = false;
  selectedPlot = id === "hill" ? GuildVoxelMaps.hillPlot : g.allPlots.find(plot => plot.id === id);
  if (selectedPlot && (!selectedPlot.road || townCamera)) {
    if (state.town.workshops[id] && g.plotCapacity(selectedPlot,state.town.plots) === 1) return openShop(id);
    $(`[data-action="plot"][data-id="${id}"]`).ariaExpanded = "true";
    showModal("plot");
  }
}
function productionText(shop) {
  const type = g.shopTypes[shop.type];
  return `${materialName(type)}を加工（${type.recipes[0].name}など・店 Lv.${shop.level}）`;
}
function buildingEffect(kind, plot, shop, site) {
  const effects = g.facilityEffects(kind,plot,shop);
  if (effects.defense && site) effects.defense *= state.town.defenses[site]?.level || 1;
  const lines = Object.entries(effects).map(([key,n]) => g.facilityEffectText[key](n));
  if (shop) lines.push(productionText(shop));
  return lines.join(" ／ ");
}
function facilityList() {
  const town = state.town;
  const stopped = town.repairs.hall || town.smithReadyWeek > state.week;
  const rows = [`<li><b>ギルド併設の鍛冶屋${stopped ? "（休業中）" : ""}</b><br>${productionText(town.workshops.hall)}</li>`];
  for (const [site,kind] of Object.entries(town.plots)) {
    const plot = g.plotForSite(site);
    const shop = town.workshops[site];
    const name = kind === "tavern" ? "酒場（食べ物屋）" : shop ? g.shopTypes[shop.type].name : g.buildingCatalog[kind].name;
    const status = town.repairs[site] ? " ・ 損傷のため効果休止中" : "";
    rows.push(`<li><b>${shopSite(site)}の${name}${status}</b><br>${buildingEffect(kind,plot,shop,site)}</li>`);
  }
  const landmark = g.landmarks[town.landmark];
  if (landmark) rows.push(`<li><b>見晴らしの丘の${landmark.name}</b><br>${landmark.effect}</li>`);
  return `<details class="rules"><summary>施設一覧と効果（${rows.length}件）</summary><ul>${rows.join("")}</ul></details>`;
}
function hillPanel() {
  const kind = state.town.landmark, current = g.landmarks[kind], price = g.landmarkPrice(state);
  const choices = Object.entries(g.landmarks).filter(([id])=>id !== kind).map(([id,b]) =>
    action("build-landmark",`<i class="landmark-stamp" aria-hidden="true" style="background-image:url('${assetUrl("turn_"+id)}')"></i><strong>${b.name}</strong><small>${b.effect}</small>`,
      "catalog-item landmark-choice",`data-id="${id}" ${state.raids.active || g.guildGold(state)<price ? "disabled" : ""}`)).join("");
  let service = "";
  if (kind === "cathedral") {
    const patients = state.roster.filter(p=>Object.keys(p.debuffs).length);
    service = "<h4>大聖堂の診療</h4>"+(patients.map(p=>action("character",esc(p.name)+"の治療手帳","btn",`data-id="${p.id}"`)).join(" ") || "<p>治療が必要な冒険者はいません。</p>");
  }
  if (kind === "memorial") {
    const retired = state.alumni.filter(p=>p.retiredWeek || p.departure.kind === "retired");
    service = "<h4>引退者の芳名録</h4>"+(retired.map(p=>`<details><summary>第${p.retiredWeek || p.departure.week}週　${esc(g.formalName(p))}</summary><ol class="logs">${p.career.map(e=>`<li><small>第${e.week}週</small><span>${esc(e.message)}</span></li>`).join("")}</ol></details>`).join("") || "<p>顕彰する引退者はまだいません。</p>");
  }
  return modalHead("map","見晴らしの丘")+
    (current ? `<h3>${current.name}</h3><p>${current.effect}</p>${service}` : "<p>町を見渡す丘に、ギルドの特殊建造物を1棟建てられます。</p>")+
    `<div class="catalog-heading"><h3>${current ? "建て替え" : "建築"} ・ ${price} G</h3><span>ギルド金庫　${money(g.guildGold(state))}</span></div>
     <p class="fine">${current ? "候補を選ぶと今の建造物を取り替えます。" : "候補を選ぶと建築費を支払います。"}</p><div class="hill-catalog">${choices}</div>`;
}
function plotPanel(plot) {
  if (plot.id === "hill") return hillPanel();
  const occupied = plot.sites.filter(site => state.town.plots[site]);
  const capacity = g.plotCapacity(plot,state.town.plots);
  const heading = modalHead("map",plot.name+(plot.defenseOnly ? " ・ 防衛専用地" : "")) +
    `<div class="plot-meta">${tag("容量 "+occupied.length+"/"+capacity,"mint")}<span>${plot.road ? g.roadNames[plot.road]+"沿い ・ " : ""}${plot.size} × ${plot.size} タイル ・ 空き ${capacity-occupied.length}軒</span></div>` +
    occupied.map((site,i) => {
      const shop = state.town.workshops[site];
      const name = (capacity > 1 ? (i+1)+"軒目 ・ " : "")+buildingName(site);
      const effect = state.town.repairs[site] ? repairStatus(site) : `<p>${buildingEffect(state.town.plots[site],plot,shop,site)}</p>`;
      return `<h3 class="plot-name">${name}</h3>${effect}` + (state.town.defenses[site] ? defensePanel(site,state.town.plots[site]) : "") + (shop ? action("open-shop","店を開く","btn",`data-id="${site}"`) : "");
    }).join("");
  if (occupied.length === capacity) return heading;
  const groups = new Map();
  const catalog = commercialCatalog ? g.commercialBuildings : g.buildings;
  for (const [id,building] of Object.entries(catalog)) {
    if (plot.defenseOnly && !building.defense) continue;
    if (!groups.has(building.group)) groups.set(building.group,[]);
    const price = g.townPrice(plot,building);
    let choice = action(occupied.length ? "build-addition" : "build",
      `<strong>${id==="shop" ? "選んだ専門商店を建築" : id==="tavern" ? "酒場（食べ物屋）" : building.name}</strong><span>${price} G</span><small>${buildingEffect(id,plot)}</small>`,
      "catalog-item", `data-id="${id}" ${g.guildGold(state) < price || building.defense && state.raids.active ? "disabled" : ""}`);
    if (id === "shop") {
      const specialties = Object.fromEntries(Object.entries(g.shopTypes).filter(([,t])=>t.building==="shop"));
      choice = `<div class="shop-build"><label>商店の専門<select id="build-specialty">${options(specialties)}</select></label>${choice}</div>`;
    }
    groups.get(building.group).push(choice);
  }
  return heading + `<div class="catalog-heading"><h3>${occupied.length ? "2軒目の建築カタログ" : "建築カタログ"}</h3><span>所持金　${money(g.guildGold(state))}</span></div>
    <p class="fine">施設を選ぶと、表示額を支払ってこの区画に建築します。</p>` +
    (plot.defenseOnly ? "" : `<div class="shop-tabs">${[["basic","生産・生活・防衛"],["commercial","商業施設"]].map(([id,label]) =>
      action("plot-catalog",label,"btn",`data-id="${id}" aria-pressed="${commercialCatalog === (id === "commercial")}"`)).join("")}</div>`) +
    (commercialCatalog ? "" : '<section class="defense-panel"><label>防衛施設の射程を確認 <select id="preview-kind">'+Object.keys(g.defenseTypes).map(id=>'<option value="'+id+'">'+g.buildingCatalog[id].name+'</option>').join("")+'</select></label><div id="defense-preview">'+defensePreview(plot.sites[occupied.length],"watch")+'</div></section>')+
    Array.from(groups, ([group,items])=>`<section class="catalog-group"><h4>${group}</h4><div>${items.join("")}</div></section>`).join("");
}
function showModal(type) {
  if (modal === "character" && ["gambits","appearance","retirement"].includes(type)) {
    characterReturn = {action:type, scroll:$("#dialog").scrollTop};
  }
  modal=type; $("#dialog").setAttribute("aria-labelledby","dialog-title");
  $("#event-notice").hidden = true;
  if ($("#char-event-notice")) $("#char-event-notice").hidden = true;
  if (type==="prepare") {
    const team = selected().pendingFormation || selected(), party = [...team.party];
    draft = {party,dungeon:team.dungeon,leader:party.includes(team.leader) ? team.leader : party[0],policy:team.policy,meds:team.meds};
  }
  if(type==="create"){ customImage="";imageBusy=false;imageTicket++; }
  drawModal();
  if (!$("#dialog").open) $("#dialog").showModal();
  $("#dialog").scrollTop = 0;
  if (type === "character" && characterReturn) {
    $("#dialog").scrollTop = characterReturn.scroll;
    $(`#dialog [data-action="${characterReturn.action}"]`)?.focus({preventScroll:true});
    characterReturn = null;
  } else if (characterReturn && type !== "urgent") {
    $('#dialog [data-action="dialog-back"]')?.focus({preventScroll:true});
  }
}
function drawModal() {
  const body=$("#dialog-body");
  if (modal === "urgent") {
    const team = urgent(), t = team.trip, c = t.pending, leader = who(t.leader);
    const buttons = g.choices(state,team).map(id => action("reply",choiceText[id],id === "return" ? "primary" : "btn",
      `data-id="${id}" data-party="${g.partyNumber(state,team)}"`)).join("");
    body.innerHTML = `<h2 id="dialog-title">${teamBadge(team)}から緊急通信</h2>
      <div class="speech">${portrait(leader)}<div><b>${esc(c.senderName ?? leader.name)}</b><p>${esc(c.line)}</p></div></div>
      <p>${g.tripRooms(t)[t.node].name}で${esc(who(c.target).name)}が戦闘不能。${lifeStatus(who(c.target))}。${who(c.target).injury ? "骨折の治療には町での療養が必要です。" : `回復薬でHP${Math.min(g.outfittedStat(state,who(c.target),"hp"),g.supplyPower("medicine",t.packed?.medicine[0]?.quality || 1))}に復帰します。担いで再戦すると重傷になります。`}</p>
      ${t.effects?.length ? `<p>${esc(t.effects.at(-1).message)}</p>` : ""}
      <p>${deadlineText(c)}</p>
      <div class="cargo">薬 ${t.meds} 本 ・ ${g.items[g.quests[t.quest].item].name} ${t.cargo[g.quests[t.quest].item]} / ${g.quests[t.quest].count} 個</div>
      <div class="actions">${buttons}${state.raids.active ? action("raid-recall","防衛のため緊急帰還","btn",`data-id="${g.partyNumber(state,team)}"`) : ""}${worldPauseButton()}${waitUntilNextWeek()}</div>`;
  }
  if(modal==="plot") body.innerHTML=plotPanel(selectedPlot);
  if(modal==="territory") body.innerHTML=territoryModal();
  if(modal==="scout-patrol") body.innerHTML=scoutPatrolModal();
  if(modal==="prepare") body.innerHTML=prepForm();
  if (["quest-rules","guild-quest-rules"].includes(modal)) body.innerHTML=questRulesForm(modal === "guild-quest-rules");
  if(modal==="create") {
    body.innerHTML=createForm();
    updatePreview();
  }
  if(modal==="appearance") {
    body.innerHTML=appearanceForm(who("custom"));
    updateEditPreview();
  }
  if(modal==="guest") body.innerHTML=guestDetail();
  if(modal==="char-event") body.innerHTML=charEventModal();
  if (modal === "notice-record") {
    const p = who(recordNotice.personId) || state.registry.find(p => p.id === recordNotice.personId);
    body.innerHTML = modalHead("book",esc(p.name)+"の記録") + `<p>第${recordNotice.week}週　${esc(recordNotice.message)}</p>
      <p>${esc(p.departure?.message || "この来訪は終了しました。")}</p><h3>活動の履歴</h3>
      ${p.career.slice().reverse().map(e => `<p>第${e.week}週　${esc(e.message)}</p>`).join("")}`;
  }
  if(modal==="character") body.innerHTML=characterDetail();
  if(modal==="resident-family") body.innerHTML=modalHead("book",esc(who(characterId).name)+"の交友")+relationshipPanel(who(characterId));
  if(modal==="retirement") body.innerHTML=modalHead("book",esc(who(characterId).name)+"の引退")+
    `${ageDetails(who(characterId))}<p>引退すると遠征と育成を終え、町の住人になります。歩みは帰還記録に残ります。引退後の再入団はできません。</p><div class="actions">${action("retire","引退して町に残る","primary")}</div>`;
  if(modal==="gambits") body.innerHTML=gambitEditor();
  if(modal==="profile") body.innerHTML=profileForm();
  if(modal==="help") body.innerHTML=helpPage();
  if(modal==="work") body.innerHTML=modalHead("sun","今週は休養する")+`<p>遠征を休み、町の手伝いをして翌週を迎えます。基本給を精算した手伝い収入は30Gです。${g.weeklyAllowances(state) ? `契約手当${g.weeklyAllowances(state)}Gを引いた収支は${signed(30-g.weeklyAllowances(state))}Gです。` : ""}受注前なので信用は変わりません。</p><div class="actions">${action("do-work","町を手伝い、週を締める","primary")}${action("close","戻る","btn")}</div>`;
  refreshTutorial();
}
function dungeonScouting(dungeon,policy) {
  const info = g.dungeonInfo(state, dungeon) || g.dungeons.moss;
  const sites = new Map();
  for (const [id,room] of Object.entries(info.rooms)) {
    if (room.event !== "fight") continue;
    for (const kind of new Set(g.encounterKinds(dungeon,id,policy,state))) {
      if (!sites.has(kind)) sites.set(kind,[]);
      sites.get(kind).push(dungeon === "moss" ? room.name : room.depth+"階");
    }
  }
  const rows = Array.from(sites,([kind,rooms]) => {
    const foe = g.foes[kind];
    return `<li><strong>${foe.boss ? "主 ・ " : ""}${foe.name}</strong>（${rooms.join("・")}）<br>${foe.note}${foe.captor ? " 全滅時は捕縛。" : ""}</li>`;
  });
  const growthLabel = info.stage > 0 ? ` ・ ${g.dungeonGrowthStages[info.stage].name}` : "";
  return `<details class="rules"><summary>出現情報 ・ ${esc(info.name)}${growthLabel}</summary><ul>${rows.join("")}</ul></details>`;
}
function prepForm() {
  const team = selected(), q = g.quests[team.quest];
  draft.party = draft.party.filter(id => g.person(state,id));
  if (!draft.party.includes(draft.leader)) draft.leader = draft.party[0];
  if (!g.dungeonOpen(state, draft.dungeon)) draft.dungeon = "moss";
  const draftDungeon = g.dungeonInfo(state, draft.dungeon) || g.dungeons.moss;
  const quote = g.estimate(state,{...team,...draft});
  const waiting = g.waitsForReturn(state,team,draft.party);
  const reserved = draft.party.some(id => g.reservedBy(state,id,team));
  const eligible = draft.party.every(id => g.available(state,who(id)) && g.currentHP(state,who(id)) > 0);
  const hunting = state.endgame.hunt?.teams.includes(g.partyNumber(state,team));
  const canDepart = !hunting && team.phase === "prep" && team.leaveWeek !== state.week && !waiting && !reserved && !team.pendingFormation && eligible && !state.town.repairs.hall && g.partyQualifies(state,draft.party,q.rank) && g.partyQualifies(state,draft.party,g.dungeonRank(draft.dungeon,state));
  const destinations = g.allDungeonIds(state).filter(id=>g.dungeonOpen(state,id)).map(id=>{
    const d = g.dungeonInfo(state, id);
    const rank = g.dungeonRank(id, state);
    const tags = [d.emergent ? "新出" : "", d.stage > 0 ? g.dungeonGrowthStages[d.stage].short + "・" + d.floors + "層" : ""].filter(Boolean).join("／");
    return `<option value="${id}" ${id===draft.dungeon?"selected":""} ${g.partyQualifies(state,draft.party,rank)?"":"disabled"}>${esc(d.name)}${tags ? "【" + tags + "】" : ""}（${esc(g.rankLabel(state,rank))}以上）</option>`;
  }).join("");
  return modalHead("pack",teamName(team)+(team.phase === "prep" ? "の出発準備" : "の次回編成"))+`<div class="prep-order">${asset(q.item)}<div><small>受注する依頼 ・ 受注した週限り</small><h3>${q.name}</h3><span>${g.items[q.item].name} ×${q.count} ／ 報酬 ${q.reward}G ／ 危険度 ${q.risk}</span></div></div>
    <div class="form-title"><b>遠征メンバー</b><small>${draft.party.length} / 3 人</small></div>
    ${team.pendingFormation ? `<p>${tag("予約済み","gold")} ${team.pendingFormation.party.map(id=>esc(who(id).name)).join("・")}　${action("cancel-formation","予約を取り消す","text-btn")}</p>` : ""}
    <p aria-live="polite">${reserved ? "他隊で予約済みの冒険者を外すと保存できます。" : waiting ? "帰還後に反映 ・ 関係する隊がすべて戻ると切り替わります。" : "今すぐ反映 ・ 保存すると在町の編成が切り替わります。"}</p>
    <div class="pick-list">${state.roster.map(p=>`<label class="pick ${draft.party.includes(p.id)?"picked":""}"><input type="checkbox" data-pick="${p.id}" ${draft.party.includes(p.id)?"checked":""} ${(g.isGarrisoned(state,p.id) || (g.reservedBy(state,p.id,team) && !draft.party.includes(p.id)))?"disabled":""}>${portrait(p)}<span><b>${esc(p.name)}</b><small>${g.jobName(p.job,p.sex)} ・ ${g.traits[p.trait]} ・ ${esc(g.rankName(state,p))}</small><small data-member-status="${p.id}">${assignmentHint(p)}</small></span></label>`).join("")}</div>
    <label>行き先<select id="dungeon">${destinations}</select></label><small>依頼の必要階級：${esc(g.rankLabel(state,q.rank))}以上。隊員全員が条件を満たすと出発できます。</small>
    ${hunting ? '<p class="warning">合同討伐の参加隊です。通常の遠征に出るにはホールで参加を取り消してください。</p>' : ""}
    ${draftDungeon.stage > 0 ? `<p class="warning">ダンジョン成長：${esc(g.dungeonGrowthStages[draftDungeon.stage].name)}（現在 ${draftDungeon.floors} 層）。${esc(g.dungeonGrowthStages[draftDungeon.stage].note)} 踏破すると成長を鎮静化できます。</p>` : ""}
    ${draftDungeon.material ? `<p class="warning">最深部のボス報酬　${g.rareMaterials[draftDungeon.material]}。罠を感知する仲間を連れていくと安全です。</p>` : ""}
    ${dungeonScouting(draft.dungeon,draft.policy)}
    ${state.town.landmark === "academy" ? `<p><b>学院の古地図</b>　最初の分岐の先は${g.surveyDungeon(state,draft.dungeon).join(" ／ ")}。</p>` : ""}
    <div class="form-pair"><label>リーダー<select id="leader">${draft.party.map(id=>`<option value="${id}" ${draft.leader===id?"selected":""}>${esc(who(id).name)}</option>`).join("")}</select></label><label>探索方針<select id="policy">${Object.entries(g.policies).map(([id,name])=>`<option value="${id}" ${draft.policy===id?"selected":""}>${name}</option>`).join("")}</select></label></div>
    <p class="fine">自動受注はギルドホールの「自動受注の条件」で設定できます。</p>
    <p class="fine">${draft.dungeon !== "moss" ? esc(draftDungeon.pattern)+" ・ 最深部は第"+draftDungeon.floors+"層。" : draft.policy==="safe"?"安全第一は採集路へ。薬草が主な収穫で、鉱石は1個です。":"素材優先では両路が候補。大胆は近道へ進み、他の性格は判断を仰ぎます。"}</p>
    <label class="med-row">${asset("potion")}<span><b>回復薬</b><small>隊 ${selected().bag.supplies.medicine} 本・ギルド ${state.supplies.medicine} 本 ・ 不足分は1本30G</small></span><select id="meds">${[0,1,2,3].map(n=>`<option value="${n}" ${draft.meds===n?"selected":""}>${n} 本</option>`).join("")}</select></label>
    <p class="fine">保存食 ${quote.rations} 食・調合済み回復薬 ${quote.packedMeds} 本を携行。隊の持ち物を優先し、不足分はギルドから補給します。</p>
    <details class="rules"><summary>装備・戦闘の詳細</summary><p>${state.weapon?"木洩れ日の刃："+esc(who(state.wielder)?.name || "未装備")+`（攻撃×${g.bladeMultiplier(state.weaponQuality)}）。工房で付替えできます。`:"武器の基本倍率は1.0。余剰鉱石1個で研究完了、次の準備から80Gで木洩れ日の刃を購入できます。"}</p>${combatNotes()}</details>
    ${draft.policy==="safe"&&q.item==="ore"&&q.count>1?'<p class="warning">安全第一では鉱石は1個までです。この依頼の必要数を集めるには、素材優先で岩場の近道へ。</p>':""}
    <div class="estimate"><div><b>出発前の見積（合計収支）</b><strong>${signed(quote.net)} G</strong></div><p>報酬 ${quote.reward} → 上納 ${quote.tribute}（${quote.tributeRate}%）→ 隊の取り分 ${quote.partyReward} G</p><p>仲間への分配 −${quote.share} ／ 食料 −${quote.food} ／ 薬 −${quote.medicine} ／ 給与 −${quote.wages} G</p><small>達成・全薬使用を想定。全員の週給は最初に出発する隊で精算します。補給費 ${quote.food+quote.medicine} G は隊が負担し、不足分をギルドが支援します。</small></div>
    ${team.phase !== "prep" || waiting ? "" : action("depart",state.town.repairs.hall ? "ギルドホールの修理待ち" : icon("flag",18)+" この編成で出発する","primary wide",canDepart&&!g.claimed(state,selected().quest,selected())&&g.expeditionFunds(state,selected())>=quote.food+quote.medicine?"":"disabled")}
    <div class="prep-footer">${action("keep-party",waiting?"帰還後の編成を予約":"編成を保存",waiting?"primary":"text-btn",draft.party.length && !reserved?"":"disabled")}${action("manage","名簿で雇用・登録","text-btn")}${action("work","遠征を休んで町を手伝う","text-btn",g.weekStarted(state)?"disabled":"")}</div>`;
}
function options(obj,selected) { return Object.entries(obj).map(([k,v])=>`<option value="${k}"${k===selected ? " selected" : ""}>${esc(v.name || v)}</option>`).join(""); }
function initialSkillOptions(job) {
  return g.jobs[job].skills.map(id=>`<option value="${id}">${g.abilities[id].name}（${skillDescription(id)}）</option>`).join("");
}
function creationAgeHint(id) {
  const r = g.species[id];
  return r.description+" 成人"+r.adult+"歳・寿命"+r.lifespan+"歳。"+(r.decline === null ? "加齢による衰えはありません。" : r.decline+"歳から衰えが始まります。");
}
function jobField(p, id) {
  const choices = g.startingJobs.includes(p.job) ? g.startingJobs : [p.job];
  const labels = Object.fromEntries(choices.map(job => [job,g.jobName(job,p.sex)]));
  return `<label>職業<select name="job" id="${id}">${options(labels,p.job)}</select></label>`;
}
function appearanceFields(p) {
  return `<div class="form-pair"><label>性別<select name="sex">${options({female:"女性",male:"男性",unspecified:"未指定"},p.sex)}</select></label>
    <label>髪色<select name="hair">${options(g.hairColors,p.hair)}</select></label></div>`;
}
function appearanceForm(p) {
  return modalHead("team","職業・外見を編集")+`<form id="appearance-editor">${jobField(p,"appearance-job")}${appearanceFields(p)}
    ${hasUploadedPortrait(p) ? `<label><input type="checkbox" name="useJobPortrait" ${p.useJobPortrait ? "checked" : ""}>登録した顔画像の代わりに職業の顔絵を使う</label>` : ""}
    <div id="appearance-preview"></div><button class="primary wide" type="submit">変更を保存</button></form>`;
}
function updateEditPreview() {
  const form = $("#appearance-editor");
  const p = {...who("custom"),...Object.fromEntries(new FormData(form))};
  p.useJobPortrait = !!form.elements?.useJobPortrait?.checked;
  if (g.jobs[p.job].names && form.elements?.job)
    form.elements.job.selectedOptions[0].textContent = g.jobName(p.job,p.sex);
  drawAppearancePreview(p,$("#appearance-preview"));
}
function drawAppearancePreview(p,host,caption = "") {
  const stack = g.characterArt(p).stack;
  host.innerHTML = `<div class="appearance-preview">${portrait(p)}<canvas width="64" height="50" aria-label="町と遠征での姿"></canvas>${caption}</div>`;
  const canvas = host.querySelector("canvas");
  if (canvas) GuildStacks.preview(canvas,stack,assetUrl).catch(() => {
    if (canvas.isConnected) canvas.replaceWith("歩行モデルを読み込めませんでした。");
  });
}
function createForm() {
  return modalHead("team","自作冒険者の登録")+`<form id="creator"><p class="fine">1人を無料で登録できます。年長者は経験と技能を持って入団します。若いほど遠征で得る経験値が多くなります。</p>
    <label>名前<input name="name" maxlength="8" required placeholder="冒険者の名前"></label>${characterNameFields()}<div class="form-pair">${jobField({job:"sword"},"creator-job")}<label>性格<select name="trait">${options(g.traits)}</select></label></div>
    <div class="form-pair"><label>種族<select name="species" id="creator-species">${options(g.species)}</select></label>
    <label>年齢（歳）<input name="age" id="creator-age" type="number" step="1" min="${g.species.human.adult}" max="${g.species.human.lifespan-1}" value="${g.species.human.adult}" required></label></div>
    <small id="creator-aging">${creationAgeHint("human")}</small>
    ${appearanceFields({sex:"female",hair:"gold"})}
    <label>初期スキル<select name="initialSkill" id="initial-skill">${initialSkillOptions(g.startingJobs[0])}</select></label>
    <label>過去・生い立ち（任意）<textarea name="backstory" rows="3" placeholder="ギルドを訪れた理由など"></textarea></label>
    <div class="form-pair"><label>一人称<input name="pronoun" value="私" maxlength="12"></label><label>マスターの呼び方<input name="master" value="マスター" maxlength="16"></label></div>
    <div class="form-pair"><label>話し方<select name="tone">${options({polite:"丁寧",normal:"普通",casual:"くだけた",rough:"乱暴"})}</select></label><label>語尾（任意）<input name="ending" maxlength="12" placeholder="例：ですわ"></label></div>
    <label>顔画像（任意）<input type="file" id="portrait-file" accept="image/png,image/jpeg,image/webp"></label><p class="fine">PNG・JPEG・WebP。名簿と通信に同じ顔が表示されます。</p>
    <div id="creator-appearance"></div><div id="voice-preview"></div><button class="primary wide" type="submit">名簿に登録する</button></form>`;
}
function updatePreview() {
  const form=$("#creator"); if(!form) return;
  const p={...Object.fromEntries(new FormData(form)),id:"custom"}; p.pronoun ||= "私"; p.master ||= "マスター"; p.portrait=customImage;
  const friend = state.roster[0] ? g.familiarName(state.roster[0]) : "仲間";
  const race = p.species || "human", r = g.species[race], age = Number(p.age ?? r.adult);
  const training = g.entryTraining(p.job,race,age,p.initialSkill);
  const summary = Number.isInteger(age) && age >= r.adult && age < r.lifespan ?
    `<p>入団時　Lv.${training.level} ・ 経験値 ${training.xp} ・ ${training.skills.map(id=>g.abilities[id].name).join("、")}</p>` : "";
  const next = nextJobs(p.job).map(id => g.jobName(id,p.sex)+"（Lv."+g.tierLevels[g.jobs[id].tier]+"）");
  $("#voice-preview").innerHTML=summary+`<p>${g.jobName(p.job,p.sex)}の得意分野：${g.jobs[p.job].specialty}</p><p>転職先：${next.join("・")}</p>`;
  drawAppearancePreview(p,$("#creator-appearance"),`<div><b>通信のプレビュー</b><p>「${esc(g.speak(p,"crisis",friend))}」</p></div>`);
}
async function squareImage(file, size) {
  if (!["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error("PNG・JPEG・WebPを選んでください。");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw Error("画像を読み込めませんでした。"); }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    canvas.getContext("2d").drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}
async function readFace(input) {
  const ticket = ++imageTicket; imageBusy=true; customImage="";
  try {
    if (!input.files[0]) return;
    const canvas = await squareImage(input.files[0], 256);
    if (ticket === imageTicket) customImage = canvas.toDataURL("image/png");
  } catch(error){input.value="";toast(error.message || "画像を読み込めませんでした。");}
  finally { if(ticket===imageTicket){imageBusy=false;updatePreview();} }
}
function closeModal() { characterReturn = null; activeCharEventId = null; resolvedCharEvent = null; $("#dialog").close(); modal=""; refreshNotice(); refreshTutorial(); }
let drawerHistory = [];
function currentView() {
  return {page, party:state.selectedParty, shop:page === "shops" ? activeShop : null,
    shopView, recipeId, finishId, drawerScroll:$("#management")?.scrollTop || 0, windowScroll:window.scrollY || 0};
}
function restoreView(view) {
  page = view?.page || "town";
  if (page === "shops") {
    activeShop = view.shop;
    shopView = view.shopView;
    recipeId = view.recipeId;
    finishId = view.finishId;
  }
  if (view && teams()[view.party - 1]) state.selectedParty = view.party;
  restoringView = view;
}
function changePage(id, origin = currentView()) {
  if (id === "town") drawerHistory = [];
  else if (id !== origin.page || (id === "shops" && origin.shop !== activeShop)) {
    // Keep one return point per drawer when switching repeatedly between tabs.
    const matches = (view, pageId, shop) => view.page === pageId && (pageId !== "shops" || view.shop === shop);
    drawerHistory = drawerHistory.filter(view => !matches(view,id,activeShop) && !matches(view,origin.page,origin.shop));
    drawerHistory.push(origin);
  }
  page = id;
}
function closeDrawer() {
  const shop = page === "shops" && activeShop, party = state.selectedParty;
  restoreView(drawerHistory.pop());
  render();
  if (state.selectedParty !== party) save();
  const focus = page === "shops" && !activeShop && shop ? `#management [data-action="open-shop"][data-id="${shop}"]` : `#sidebar [data-id="${page}"]`;
  $(focus)?.focus({preventScroll:true});
}
function navigate(id, {keepShop = false, party, origin = currentView()} = {}) {
  if (id === "forge") return openShop("hall");
  if (id === "shops" && !keepShop) {
    const previous = drawerHistory.at(-1);
    if (page === "shops" && activeShop && previous?.page === "shops" && !previous.shop) return closeDrawer();
    activeShop = null;
  }
  if (modal==="plot" && $("#dialog").open) closeModal();
  const returningToTown = id === "town" && page !== "town";
  changePage(id, origin);
  if (party) state.selectedParty = party;
  render(); window.scrollTo(0,0);
  if (returningToTown) $('#sidebar [data-id="town"]')?.focus({preventScroll:true});
  else if (page!=="town") $("#management .drawer-bar button")?.focus({preventScroll:true});
}
document.addEventListener("click",event=>{
  const button=event.target.closest("[data-action]"); if(!button || button.disabled) return;
  const {action:cmd,id}=button.dataset;
  try {
    switch(cmd) {
      case "tour-go": tourGo(id); return;
      case "tour-pause": handbook.status = "paused"; save(); refreshTutorial(); toast("案内を中断しました。「遊び方」から再開できます。"); return;
      case "tour-restart": case "tour-resume":
        if (cmd === "tour-restart") { handbook.step = 0; handbook.party = state.selectedParty; handbook.missedPrep = false; }
        handbook.status = "active";
        closeModal();
        navigate(["town","roster","roster","hall","hall","mail","hall"][handbook.step],{party:handbook.party});
        save(); showTourTarget(); return;
      case "toggle-goals":
        handbook.goalsOpen = !handbook.goalsOpen;
        save(); render();
        if (modal === "help") drawModal();
        return;
      case "notice-open": acknowledgeNotice(true); return;
      case "notice-dismiss": acknowledgeNotice(false); return;
      case "char-event-open":
        activeCharEventId = id || g.activeCharacterEvent(state)?.id || null;
        resolvedCharEvent = null;
        showModal("char-event");
        return;
      case "unique-visit-talk": {
        const ev = g.startUniqueVisitEvent(state, id);
        activeCharEventId = ev.id;
        resolvedCharEvent = null;
        save();
        showModal("char-event");
        return;
      }
      case "char-event-choose": {
        const choice = button.dataset.choice || "ack";
        resolvedCharEvent = g.resolveCharacterEvent(state, id, choice === "ack" ? null : choice);
        activeCharEventId = null;
        save();
        render();
        drawModal();
        toast(resolvedCharEvent.effectsText?.length ? resolvedCharEvent.effectsText[0] : "出来事を見届けました。");
        return;
      }
      case "char-event-skip": {
        g.skipCharacterEvent(state, id);
        activeCharEventId = null;
        resolvedCharEvent = null;
        if (modal === "char-event") closeModal();
        save();
        render();
        toast("出来事をスキップしました（履歴から読み返せます）。");
        return;
      }
      case "char-event-review": {
        const found = state.characterEvents?.history?.find(h => h.id === id);
        if (!found) return;
        resolvedCharEvent = found;
        activeCharEventId = null;
        showModal("char-event");
        return;
      }
      case "town-mode": changeTownView(id==="stack"); return;
      case "toggle-territories": showTerritories = !showTerritories; render(); return;
      case "territory": selectedTerritoryId = id; showModal("territory"); return;
      case "scout-patrol": showModal("scout-patrol"); return;
      case "dispatch-scout": {
        const res = g.dispatchScout(state, {
          personId: button.dataset.person || null,
          partyNumber: button.dataset.party ? Number(button.dataset.party) : null,
          territoryId: button.dataset.territory || null
        });
        if (modal === "scout-patrol") closeModal();
        else if (modal === "territory") drawModal();
        toast(res.report.title + "：伝書に届きました。");
        break;
      }
      case "issue-subjugation": {
        const sub = g.issueSubjugationQuest(state, id, button.dataset.tier || "standard");
        if (modal === "territory") drawModal();
        toast("「" + sub.title + "」を発令しました。");
        break;
      }
      case "cancel-subjugation": {
        g.cancelSubjugationQuest(state, id);
        if (modal === "territory") drawModal();
        toast("早期討伐依頼を取り下げました。");
        break;
      }
      case "subjugation-party": {
        const sub = g.dispatchSubjugationParty(state, id, Number(button.dataset.party));
        if (modal === "territory") drawModal();
        toast(sub.result.success ? "早期討伐に成功しました！" : "早期討伐隊が撤退しました。");
        break;
      }
      case "intercept-approach": {
        const res = g.interceptApproach(state, id, Number(button.dataset.party));
        if (modal === "territory") drawModal();
        toast(res.summary);
        break;
      }
      case "build-fort": {
        g.buildFort(state, id);
        if (modal === "territory") drawModal();
        toast(g.fortSites[id].name + "を建設しました。");
        break;
      }
      case "upgrade-fort": {
        const f = g.upgradeFort(state, id);
        if (modal === "territory") drawModal();
        toast(g.fortSites[id].name + "をLv." + f.level + "へ増築しました。");
        break;
      }
      case "repair-fort": {
        g.repairFort(state, id);
        if (modal === "territory") drawModal();
        toast(g.fortSites[id].name + "を修理しました。");
        break;
      }
      case "dismantle-fort": {
        const res = g.dismantleFort(state, id);
        if (modal === "territory") drawModal();
        toast("砦を解体し、" + res.refund + "Gを回収しました。");
        break;
      }
      case "assign-fort": {
        const tid = button.dataset.territory, pid = button.dataset.person;
        g.assignToFort(state, tid, pid);
        if (modal === "territory") drawModal();
        toast((who(pid)?.name || "冒険者") + "を" + g.fortSites[tid].name + "へ配置しました。");
        break;
      }
      case "recall-fort": {
        const tid = button.dataset.territory, pid = button.dataset.person;
        g.recallFromFort(state, tid, pid);
        if (modal === "territory" || modal === "character") drawModal();
        toast((who(pid)?.name || "冒険者") + "を街へ呼び戻しました。");
        break;
      }
      case "town-zoom": townScene.stop.setZoom(townZoom + Number(id)*.25); return;
      case "town-turn": changeTownView(true,Number(id)); return;
      case "nav":
        if (id === "roster" && tourHere() && handbook.step === 0) { handbook.step = 1; save(); }
        navigate(id);
        if (button.dataset.section === "guests") {
          const guests = $("#management .guest-board");
          guests.focus({preventScroll:true});
          guests.scrollIntoView({block:"start"});
        }
        return;
      case "close-drawer": closeDrawer(); return;
      case "appearance":
        if (characterId === "custom" && !g.awayMember(state,characterId)) showModal("appearance");
        return;
      case "gambits": characterId = id; showModal("gambits"); return;
      case "rule-add": case "rule-remove": case "rule-up": case "rule-down": case "rule-preset":
        if (modal === "gambits") editRule(cmd,id);
        return;
      case "world-pause":
        tickWorld();
        state.clock.paused = !state.clock.paused;
        scheduleStep();
        if (modal === "gambits" || modal === "urgent") drawModal();
        break;
      case "guest": guestId=id; guestOffer="basic"; showModal("guest"); return;
      case "exam": {
        const result = g.takeExam(state,modal==="guest" ? guestId : characterId);
        if (modal==="guest") drawModal();
        toast(result); break;
      }
      case "scout": {
        const p = g.visitorList(state).find(p=>p.id===guestId);
        if (g.scout(state,guestId,guestOffer)) { closeModal(); toast(p.name+"が仲間になりました。"); }
        else { drawModal(); toast(g.scoutStatus(state,p,guestOffer).refusal); }
        break;
      }
      case "market": g.collectMarket(state); toast("一般冒険者の分け前を金庫と倉庫に移しました。"); break;
      case "character": characterId = id; showModal("character"); return;
      case "resident-family": characterId = id; showModal("resident-family"); return;
      case "give-gift":
        g.giveGift(state,characterId,id); toast(who(id).name+"に贈り物を届けました。");
        if (modal === "resident-family") drawModal();
        break;
      case "marry":
        toast(g.marry(state,characterId,id));
        if (modal === "resident-family") drawModal();
        break;
      case "enlist-child": g.enlistChild(state,id); toast("町で育った子が入団しました。"); break;
      case "retirement": showModal("retirement"); return;
      case "retire": g.retire(state,characterId); closeModal(); changePage("roster"); break;
      case "quest-rules": case "guild-quest-rules": showModal(cmd); return;
      case "reset-quest-rules":
        g.setQuestRules(state,modal === "guild-quest-rules" ? null : selected(),null);
        closeModal(); break;
      case "allow-quest": case "decline-quest":
        g.replyQuestOffer(state,teams()[Number(button.dataset.party)-1],cmd === "allow-quest"); break;
      case "hold": g.holdDeparture(state,teams()[Number(button.dataset.party)-1]); break;
      case "vacation": g.takeLeave(state,selected()); break;
      case "allocate": g.allocate(state,characterId,id); break;
      case "reset-allocation": g.resetAllocation(state,characterId); break;
      case "learn-ability": g.learnAbility(state,characterId,id); break;
      case "promote":
        g.promote(state,characterId,id);
        drawModal();
        toast(g.jobName(who(characterId).job,who(characterId).sex)+"に転職しました。"); break;
      case "open-shop": openShop(id); return;
      case "shop-view":
        shopView = id;
        render();
        $(`[data-action="shop-view"][data-id="${id}"]`).focus({preventScroll:true});
        return;
      case "deliver": g.deliverMaterial(state,activeShop); toast("素材を納品しました。"); break;
      case "learn-skill": g.learnSkill(state,activeShop,id); toast("新しい仕上げを習得しました。"); break;
      case "reset-skills":
        g.resetSkills(state,activeShop);
        recipeId = g.shopTypes[state.town.workshops[activeShop].type].recipes[0].id;
        finishId = "plain";
        toast("料理の専門を選び直せます。"); break;
      case "place-order": case "purchase-order": {
        const order = g.placeOrder(state,activeShop,recipeId,finishId,buyer(),cmd === "purchase-order");
        toast(order.name+"が完成しました。"); break;
      }
      case "party": {
        const number = Number(id);
        if (!teams()[number - 1]) return;
        navigate("hall", {party:number}); save(); return;
      }
      case "unlock-party":
        state.selectedParty = g.unlockParty(state); changePage("hall"); break;
      case "guild-settings": case "party-settings": {
        profileSlot = cmd === "guild-settings" ? 0 : state.selectedParty;
        const profile = profileSlot ? selected().partyProfile : state.guildProfile;
        profileDraft = {...profile, emblem:{...profile.emblem}};
        emblemUpload = null;
        showModal("profile"); return;
      }
      case "emblem-color": {
        const form = $("#profile-editor");
        form.elements[button.dataset.field].value = id;
        updateEmblem(form);
        return;
      }
      case "suggest-policy":
        $("#profile-editor").elements.policy.value = id;
        return;
      case "plot": selectPlot(id); return;
      case "build-landmark": {
        if (modal !== "plot" || selectedPlot?.id !== "hill" || !$("#dialog").open) return;
        g.buildLandmark(state,id);
        closeModal(); save(); render();
        $('.hill-marker').focus({preventScroll:true});
        toast("見晴らしの丘に"+g.landmarks[id].name+"ができました。");
        return;
      }
      case "cure-debuff": case "fit-limb":
        if (modal !== "character") return;
        g.treatDebuff(state,characterId,id,cmd==="fit-limb");
        break;
      case "plot-catalog":
        if (modal !== "plot" || selectedPlot.defenseOnly) return;
        commercialCatalog = id === "commercial";
        drawModal();
        $(`[data-action="plot-catalog"][data-id="${id}"]`).focus();
        return;
      case "build": case "build-addition": {
        if (modal !== "plot" || !$("#dialog").open) return;
        const site = selectedPlot.sites[cmd === "build" ? 0 : 1];
        g.build(state,site,id,id==="shop" ? $("#build-specialty").value : undefined);
        const scroll = $(".town-scroll").scrollLeft;
        closeModal(); save(); render();
        $(".town-scroll").scrollLeft = scroll;
        $(`[data-action="plot"][data-id="${selectedPlot.id}"]`).focus({preventScroll:true});
        toast(selectedPlot.name+"に"+buildingName(site)+"ができました。");
        return;
      }
      case "dialog-back": showModal("character"); return;
      case "close": closeModal(); return;
      case "help": case "work": case "prepare": case "create":
        if (cmd === "create" && who("custom")) return;
        if (cmd === "prepare" && tourHere() && handbook.step === 1) { handbook.step = 2; save(); }
        showModal(cmd); return;
      case "manage": closeModal(); navigate("roster"); return;
      case "quest":
        g.setQuest(state,id,selected());
        if (tourHere() && handbook.step === 3) handbook.step = 4;
        break;
      case "hire": g.hire(state); toast("シオンが名簿に加わりました。編成で起用できます。"); break;
      case "cancel-formation":
        delete selected().pendingFormation;
        showModal("prepare"); break;
      case "keep-party":
        g.saveFormation(state,selected(),draft);
        if (tourHere() && handbook.step === 2) { handbook.step = 3; changePage("hall"); }
        closeModal(); toast(selected().pendingFormation ? "帰還後の編成を予約しました。" : "編成と補給の計画を保存しました。"); break;
      case "depart":
        g.depart(state,selected(),draft,true);
        if (tourHere() && handbook.step >= 1 && handbook.step <= 4) { handbook.step = 5; handbook.tripWeek = selected().trip.week; }
        closeModal(); changePage("hall"); window.scrollTo(0,0); break;
      case "pause":
      case "speed":
        if (selected().phase !== "explore" || selected().trip.pending) return;
        if (cmd === "pause") selected().trip.paused = !selected().trip.paused;
        else selected().trip.speed = stepSpeed() === 1 ? 2 : 1;
        break;
      case "hunt-team": g.selectHuntTeam(state,Number(id)); break;
      case "launch-hunt": {
        const result = g.launchHunt(state);
        toast(result.won ? "合同討伐に成功！ 報酬がギルドに届きました。" : "合同討伐隊が撤退しました。");
        break;
      }
      case "forge-deep": g.forgeDeepGear(state,id,buyer()); toast(g.deepRecipes[id].name+"が仕上がりました。"); break;
      case "raid-recall":
        g.raidRecall(state,teams()[Number(id)-1]); surfaceEmergency(); break;
      case "upgrade-defense": case "equip-defense":
        g.improveDefense(state,id,cmd==="equip-defense" ? button.dataset.option : undefined);
        drawModal(); break;
      case "repair":
        g.startRepair(state,id);
        if (modal==="plot") drawModal();
        toast("修理を発注しました。"); break;
      case "dispatch-rescue": g.dispatchRescue(state,teams()[Number(button.dataset.party)-1]); break;
      case "return": g.returnHome(state,selected()); break;
      case "reply": {
        const team = button.dataset.party ? teams()[Number(button.dataset.party) - 1] : selected();
        g.reply(state,id,team); surfaceEmergency(); break;
      }
      case "sell": g.sell(state,id,page === "shops" ? null : selected()); toast(`${g.items[id].name}1個を売却し、ギルド金庫に${g.salePrice(state,id)} Gが入りました。`); break;
      case "donate": g.donate(state,page === "shops" ? null : selected()); toast("トトの研究が完了！ 次の出発準備で武器を買えます。"); break;
      case "buy": g.buy(state,buyer() || selected(),buyer()); toast("木洩れ日の刃を購入し、装備しました。"); break;
      case "next":
        g.nextWeek(state); lastWorldTick = performance.now();
        if (!modal && page !== "mail") changePage("town");
        surfaceEmergency(); window.scrollTo(0,0); break;
      case "do-work": g.nextWeek(state,true); lastWorldTick = performance.now(); closeModal(); changePage("town");window.scrollTo(0,0);toast("町の手伝いを終え、今週の給与を精算しました。");break;
      default: return;
    }
    save(); render(); refreshCharacter(); scheduleStep();
    if (urgent()) focusEmergency();
    if((cmd==="reply"||cmd==="return")&&selected().phase==="report")window.scrollTo(0,0);
  } catch(error) { toast(error.message); }
});
document.addEventListener("change",event=>{
  const el=event.target;
  if (el.form?.id === "appearance-editor") { updateEditPreview(); return; }
  if (el.form?.id === "creator" && ["sex","hair"].includes(el.name)) { updatePreview(); return; }
  if (el.id === "preview-kind") {
    const site = selectedPlot.sites.find(id=>!state.town.plots[id]);
    $("#defense-preview").innerHTML = defensePreview(site,el.value);
    return;
  }
  if (el.dataset?.guard) {
    try { g.assignGuard(state,el.dataset.guard,el.value); save(); render(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (el.id === "guest-offer") {
    guestOffer=el.value; drawModal(); $("#guest-offer").focus(); return;
  }
  if (el.id === "chatter-rate" && Object.hasOwn(g.chatterRates,el.value)) {
    state.chatterRate = el.value;
    save();
    return;
  }
  if (el.id === "char-event-rate" && Object.hasOwn(g.characterEventRates, el.value)) {
    g.setCharacterEventRate(state, el.value);
    save();
    render();
    return;
  }
  if (el.id === "year-length") {
    g.setYearLength(state,Number(el.value));
    save(); topbar();
    return;
  }
  if (el.id === "week-speed") {
    const speed = Number(el.value);
    if (!g.weekSpeeds.includes(speed)) return;
    tickWorld();
    state.clock.speed = speed;
    save(); topbar();
    return;
  }
  if (el.id === "morning-priority") {
    g.setPriority(selected(),el.value); save(); render(); $("#morning-priority")?.focus(); return;
  }
  if (modal === "gambits" && el.dataset.rule !== undefined) {
    const i = Number(el.dataset.rule), field = el.dataset.field;
    const rules = who(characterId).gambits.map(r => ({...r})), r = rules[i];
    r[field] = field === "value" ? Number(el.value) : el.value;
    if (field === "condition") {
      r.value = r.condition === "count" ? 2 : 50;
      if (r.condition === "status" && r.subject === "foe") r.subject = "self";
    }
    if (field === "action") {
      const targets = g.targets(state,r.action,characterId);
      if (!Object.hasOwn(targets,r.target)) r.target = Object.keys(targets)[0];
    }
    try { storeRules(rules,`[data-rule="${i}"][data-field="${field}"]`); }
    catch(error) { drawModal(); toast(error.message); }
    return;
  }
  if(el.id==="creator-species") {
    const r = g.species[el.value], age = $("#creator-age");
    age.min = r.adult;
    age.max = r.lifespan-1;
    age.value = Math.max(r.adult,Math.min(r.lifespan-1,Number(age.value) || r.adult));
    $("#creator-aging").textContent = creationAgeHint(el.value);
    updatePreview();
    return;
  }
  if(el.id==="creator-job") { $("#initial-skill").innerHTML=initialSkillOptions(el.value); updatePreview(); return; }
  if(el.id==="portrait-file"){readFace(el);return;}
  if (el.id === "emblem-file") return readEmblem(el);
  if (el.id === "emblem-mode") {
    emblemUpload = null;
    $("#emblem-file").value = "";
    $("#emblem-status").textContent = "";
    updateEmblem(el.form);
    return;
  }
  if(el.id==="shop-buyer"){ buyerNumber=Number(el.value); render(); $("#shop-buyer").focus(); return; }
  if(el.id==="shop-recipe" || el.id==="shop-finish"){
    if(el.id==="shop-recipe") recipeId=el.value;
    else finishId=el.value;
    render(); $("#"+el.id).focus(); return;
  }
  if(el.dataset.equipment !== undefined){
    try {g.wearOrder(state,Number(el.dataset.equipment),el.value);save();render();toast("装備を変更しました。");}
    catch(e){render();toast(e.message);}
    return;
  }
  if(el.id==="equip"){try{g.equip(state,el.value,teams()[state.weaponOwner-1] || selected());save();render();toast("装備を付け替えました。");}catch(e){toast(e.message);}return;}
  if(modal!=="prepare" || !$("#dialog").open) return;
  if(el.dataset.pick){
    const id=el.dataset.pick;
    if(el.checked && draft.party.length>=3){el.checked=false;toast("先に1人を控えにしてください。");return;}
    draft.party=el.checked?[...draft.party,id]:draft.party.filter(p=>p!==id);
    if(!draft.party.includes(draft.leader)) draft.leader=draft.party[0];
  } else if(el.id==="leader"||el.id==="policy"||el.id==="dungeon") draft[el.id]=el.value;
  else if(el.id==="meds") draft.meds=Number(el.value);
  else return;
  const focusId=el.id,pick=el.dataset.pick;
  drawModal(); (pick?$(`[data-pick="${pick}"]`):$("#"+focusId))?.focus();
});
document.addEventListener("keydown",event=>{
  if (event.key==="Escape" && !event.repeat && !$("#dialog").open && page!=="town") {
    event.preventDefault();
    closeDrawer();
  }
});
document.addEventListener("input",e=>{
  const note = e.target.dataset?.note;
  if (modal === "character" && (note === "backstory" || note === "memo")) {
    who(characterId)[note] = e.target.value;
    save();
    if (saveWarning) toast(saveWarning);
    return;
  }
  if (e.target.closest(".emblem-controls")) {
    updateEmblem(e.target.form);
  }
  if(e.target.closest("#creator") && e.target.tagName !== "SELECT")updatePreview();
  if(e.target.form?.id === "creator" && ["trait","tone","initialSkill"].includes(e.target.name)) updatePreview();
});
document.addEventListener("submit",event=>{
  if (event.target.id === "quest-rules-form") {
    event.preventDefault();
    const data = new FormData(event.target);
    const rules = {kinds:{},fullHP:data.has("fullHP"),fullMP:data.has("fullMP")};
    for (const k of ["maxGap","minReward","maxDepth","maxDistance"]) {
      if (data.get(k)) rules[k] = Number(data.get(k));
    }
    for (const k of Object.keys(g.questKinds)) rules.kinds[k] = data.get(k);
    try {
      g.setQuestRules(state,modal === "guild-quest-rules" ? null : selected(),rules);
      closeModal(); save(); render(); toast("自動受注の条件を保存しました。");
    } catch (error) { toast(error.message); }
    return;
  }
  if (event.target.id === "appearance-editor") {
    event.preventDefault();
    if (modal !== "appearance" || characterId !== "custom") return;
    try {
      g.editCustomAppearance(state,Object.fromEntries(new FormData(event.target)));
      save(); render(); showModal("character"); toast(saveWarning || "職業と外見を保存しました。");
    } catch (error) { toast(error.message); }
    return;
  }
  if (event.target.id === "character-names") {
    event.preventDefault();
    const p = g.person(state,characterId);
    if (modal !== "character" || !p) return;
    g.setCharacterNames(p, Object.fromEntries(new FormData(event.target)));
    save(); render(); drawModal();
    $("#character-names button").focus();
    toast(saveWarning || "愛称・二つ名を保存しました。");
    return;
  }
  if (event.target.id === "profile-editor") {
    event.preventDefault();
    try {
      const profile = readProfile(event.target);
      if (profile.emblem.mode === "upload" && (emblemUpload || !profile.emblem.image)) {
        toast(emblemUpload ? "画像を読み込み中です。" : "エンブレム画像を選んでください。");
        return;
      }
      g.setProfile(state, profileSlot, profile);
      if (!profileSlot) state.allowStatReset = profile.allowStatReset;
      closeModal(); save(); render();
      $(profileSlot ? '[data-action="party-settings"]' : '[data-action="guild-settings"]').focus();
      toast(saveWarning || "設定を保存しました。");
    } catch (error) { toast(error.message); }
    return;
  }
  if(event.target.id!=="creator")return; event.preventDefault();
  if(imageBusy){toast("顔画像を読み込んでいます。");return;}
  try {g.register(state,{...Object.fromEntries(new FormData(event.target)),portrait:customImage}); closeModal();save();render();toast("新しい仲間を名簿に登録しました。");}
  catch(error){toast(error.message);}
});
$("#dialog").addEventListener("cancel",event=>{
  if (modal === "urgent") event.preventDefault();
  else if (characterReturn) {
    event.preventDefault();
    showModal("character");
  }
});
$("#dialog").addEventListener("close",()=>{
  if ($("#dialog").open) return;
  modal="";
  characterReturn = null;
  refreshNotice();
  refreshTutorial();
  if (characterId) {
    if (page === "roster") {
      render();
      $(`[data-action="character"][data-id="${characterId}"]`)?.focus({preventScroll:true});
    }
    characterId = null;
  }
  imageTicket++;
  const marker = $('[data-action="plot"][aria-expanded="true"]');
  if (marker) marker.ariaExpanded = "false";
});
// Accumulate only the time the game is open and visible. Use one village clock
// even when every expedition is waiting for a letter or the town is empty.
let lastWorldTick = performance.now(), lastClockSave = lastWorldTick;
function worldSeconds() {
  const sinceTick = state.clock.paused || document.hidden ? 0 : performance.now()-lastWorldTick;
  return (state.clock.elapsed + sinceTick * state.clock.speed)/1000;
}
function rememberProgress() {
  for (const team of teams()) {
    const clock = clocks.get(team), t = team.trip;
    if (team.phase !== "explore" || clock?.trip !== t || clock.stage !== clockStage(t)) continue;
    // Save to animation-frame precision so a freshly scheduled beat stays at zero.
    const fraction = stepFraction(team);
    t.progress = fraction < .01 ? 0 : fraction;
  }
}
function tickWorld() {
  const now = performance.now(), elapsed = now-lastWorldTick;
  lastWorldTick = now;
  if (state.clock.paused || document.hidden) return;
  const changed = g.advanceTime(state,elapsed);
  if (changed) {
    if (modal === "work" && g.weekStarted(state)) closeModal();
    surfaceEmergency(); render(); scheduleStep();
    if (modal === "guest" && !g.visitorList(state).some(p=>p.id===guestId)) closeModal();
    if (["guest","prepare","plot","resident-family","territory","scout-patrol"].includes(modal)) drawModal();
    if (["character","gambits","retirement"].includes(modal) && !g.person(state,characterId)) closeModal();
    if (modal === "character") refreshCharacter();
  } else {
    const time = $("#world-time");
    const clock = clockText();
    if (time && time.textContent !== clock) time.textContent = clock;
    if (state.raids.warning) document.querySelectorAll?.(".raid-days").forEach(el => { el.textContent = raidDays(); });
  }
  if (changed || now-lastClockSave >= 5000) {
    save(); lastClockSave = now;
  }
}
function visibilityChanged() {
  lastWorldTick = performance.now();
  scheduleStep(); save();
}
if (demo) {
  g.setQuest(state, "ore");
  g.configure(state, selected().party, "gald", "gather", 1);
  g.depart(state,state,state,true);
}
if (stackDemo) {
  document.body.classList.add("stack-demo");
  GuildStacks.gallery($("#screen"), assetUrl);
} else {
  surfaceEmergency();
  render();
  if (urgent()) focusEmergency();
  scheduleStep();
  window.setInterval?.(tickWorld,250);
  document.addEventListener("visibilitychange",visibilityChanged);
  window.addEventListener?.("pagehide",save);
}
