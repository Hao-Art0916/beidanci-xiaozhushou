/* ---------- 核心状态 / 存储 / 记忆算法（core.js） ---------- */

const DEFAULT_CFG = { daily:30, preset:"standard", custom:"5m,30m,12h,1d,2d,4d,7d,15d,30d", cardMode:"translate", showIPA:true, showEx:true, showRoot:true, showMn:true, autoSpeak:false, quizOrder:"seq", quizDir:"en", retestDays:7, theme:"light", reviewSort:"due", studyScope:"plan" };


const SUBMIT_URL = "https://github.com/Hao-Art0916/beidanci-xiaozhushou/issues/new?template=deck-submission.md&title=%E6%8F%90%E4%BA%A4%E8%AF%8D%E5%8D%A1%E5%8C%85";

const EXAM_TYPES = ["en2zh","zh2en","spell","cloze","listen2zh","dictation","writeZh"];

const EXAM_TYPE_LABEL = { en2zh:"英译中选择", zh2en:"中译英选择", spell:"拼写", cloze:"例句填空", listen2zh:"听音辨义", dictation:"听写（读音写英文和翻译）", writeZh:"给英文写中文（输入）" };

const EXAM_PAPER_MODES = ["dictation","writeZh","zh2enWrite","mixed"];

const EXAM_PAPER_MODE_LABEL = { dictation:"听写", writeZh:"给英文写中文", zh2enWrite:"给中文写英文", mixed:"混合（前三种随机）" };

const EXAM_MODE_LABEL = { daily:"今日学习考试", review:"复习词汇测试", wrong:"错词重试" };

const DEFAULT_EXAM = { cfg:{ count:20, minutes:15, pass:60, mode:"mixed", types:["dictation","writeZh","spell"], schedule:true }, current:null, history:[], last:null, round:null };

let DB = { cfg:{...DEFAULT_CFG}, S:{}, DAY:{}, X:{}, MEM:{}, TEST:{history:[]}, AI:{...DEFAULT_AI}, DECKS:[], EXAM: normExam(null), WRONG:{}, LOG:[], name:"我的词库" };

try {

  const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");

  if (raw && typeof raw === "object") DB = Object.assign(DB, raw, {

    cfg: Object.assign({...DEFAULT_CFG}, raw.cfg || {}),

    X: raw.X || {}, MEM: raw.MEM || {}, TEST: raw.TEST || {history:[]}, AI: Object.assign({...DEFAULT_AI}, raw.AI || {}),

    DECKS: Array.isArray(raw.DECKS) ? raw.DECKS : [],

    EXAM: normExam(raw.EXAM), WRONG: (raw.WRONG && typeof raw.WRONG === "object") ? raw.WRONG : {}

  });

} catch(e) {}

try {

  if (!localStorage.getItem(STORE_KEY)){

    for (const oldKey of ["kaoyan_vocab_app_v4","kaoyan_vocab_app_v3","kaoyan_vocab_app_v2"]){

      const old = JSON.parse(localStorage.getItem(oldKey) || "null");

      if (old && typeof old === "object"){

        DB = Object.assign(DB, old, { cfg:Object.assign({...DEFAULT_CFG}, old.cfg||{}), AI:Object.assign({...DEFAULT_AI}, old.AI||{}), DECKS:[], EXAM:normExam(null), WRONG:{} });

        break;

      }

    }

  }

} catch(e) {}

const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch(e) { toast("保存失败：浏览器存储空间不足"); } };

const uid = d => d.t==="c" ? d.uid : d.t + "-" + d.i;

const byId = new Map();

function syncCustom(){

  for(let i=DATA.length-1;i>=0;i--) if(DATA[i].t==="c") DATA.splice(i,1);

  let n = 0;

  for(const dk of (DB.DECKS || [])){

    for(const it of (dk.items || [])){

      n++;

      DATA.push({ t:"c", uid:"c-"+dk.id+"-"+it.id, i:100000+n, k:it.k, m:it.m, m2:it.m2||"", p:it.p||"", ex:it.ex||"", exm:it.exm||"", n:it.n||"", root:it.root||"", mn:it.mn||"", c:dk.name, deck:dk.id });

    }

  }

  byId.clear();

  for(const d of DATA) byId.set(uid(d), d);

}

syncCustom();

if("DONATE" in DB){ try{ delete DB.DONATE; save(); }catch(e){} }

const todayKey = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };

const dayKey = dt => dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");

function toast(msg){ const t=document.getElementById("toast"); t.textContent=msg; t.style.display="block"; clearTimeout(toast._h); toast._h=setTimeout(()=>t.style.display="none",2600); }

function intervals(){

  if (DB.cfg.preset === "custom") return parseIntervals(DB.cfg.custom);

  return PRESETS[DB.cfg.preset] || PRESETS.standard;

}

function parseIntervals(s){

  const out = [];

  for (const tok of String(s||"").split(/[,，\s]+/)){

    if(!tok) continue;

    const m = tok.match(/^(\d+(?:\.\d+)?)\s*([mhd]?)$/i);

    if(!m) continue;

    let n = parseFloat(m[1]);

    const u = (m[2]||"m").toLowerCase();

    if(u==="h") n*=60; else if(u==="d") n*=1440;

    if(n>0) out.push(Math.round(n));

  }

  return out.length ? out.slice(0,20) : PRESETS.standard;

}

function fmtGap(mins){

  if (mins < 60) return mins + "分钟后";

  if (mins < 1440) return (Math.round(mins/60*10)/10) + "小时后";

  const d = Math.round(mins/1440*10)/10;

  return d + "天后";

}

function stateOf(u){ return DB.S[u] || null; }

function isMastered(u){ const st=stateOf(u); return !!st && st.s >= intervals().length - 2; }

function isLearned(u){ return !!stateOf(u); }

function isExcluded(u){ return !!DB.X[u]; }

function excludedDue(u){

  const rec = DB.X[u]; if(!rec) return false;

  const days = +DB.cfg.retestDays || 0;

  return days > 0 && Date.now() - (rec.t||0) >= days*86400000;

}

function excludedDueCount(){ return Object.keys(DB.X).filter(excludedDue).length; }

function excludedActiveCount(){ return Object.keys(DB.X).filter(u=>!excludedDue(u)).length; }

function ensureToday(){

  const k = todayKey();

  if (!DB.DAY[k]) DB.DAY[k] = { newList:[], reviewDone:0, learned:[], reviewed:[] };

  if(!Array.isArray(DB.DAY[k].learned)) DB.DAY[k].learned = [];

  if(!Array.isArray(DB.DAY[k].reviewed)) DB.DAY[k].reviewed = [];

  if (!Array.isArray(DB.DAY[k].newList) || DB.DAY[k].newList.length === 0){

    const goal = Math.max(1, +DB.cfg.daily || 30);

    const pool = DATA.filter(d => d.t==="w" && !isLearned(uid(d)) && !isExcluded(uid(d))).sort((a,b)=>a.i-b.i).slice(0,goal);

    DB.DAY[k].newList = pool.map(uid);

    save();

  }

  DB.DAY[k].newList = DB.DAY[k].newList.filter(u => !isExcluded(u));

  return DB.DAY[k];

}

function todayNewItems(){

  const day = ensureToday();

  return day.newList.filter(u => !isLearned(u) && !isExcluded(u)).map(u => byId.get(u)).filter(Boolean);

}

function todayNewDone(){

  const day = ensureToday();

  return day.newList.filter(u => isLearned(u)).length;

}

function todayLearnedItems(){

  const day = ensureToday(), seen = new Set(), out = [];

  const add = d => { if(!d || d.t === "s") return; const u = uid(d); if(seen.has(u) || isExcluded(u)) return; seen.add(u); out.push(d); };

  for(const u of (day.newList || [])) if(isLearned(u)) add(byId.get(u));

  for(const u in (DB.S || {})){ const st = DB.S[u]; if(st && st.first && dayKey(new Date(st.first)) === todayKey()) add(byId.get(u)); }

  return out;

}

function dueItems(now){

  const t = now || Date.now();

  const list = DATA.filter(d => { const u=uid(d), st=stateOf(u); return st && !isExcluded(u) && st.r <= t; });

  if(DB.cfg.reviewSort === "leech"){

    return list.sort((a,b)=>{ const sa=stateOf(uid(a)), sb=stateOf(uid(b)); const pa=(+sa.f||0)+(2.5-easeOf(sa))*2, pb=(+sb.f||0)+(2.5-easeOf(sb))*2; return pb-pa || sa.r-sb.r; });

  }

  return list.sort((a,b)=>stateOf(uid(a)).r - stateOf(uid(b)).r);

}

function easeOf(st){ const e = st && typeof st.e === "number" && isFinite(st.e) ? st.e : 2.5; return Math.max(1.3, Math.min(3.0, e)); }

function isLeechState(st){ return !!st && ((+st.f || 0) >= 4 || (easeOf(st) <= 1.6 && (+st.n || 0) >= 3)); }

function isLeech(u){ return isLeechState(stateOf(u)); }

function calcNext(step, rating, ease, prevGap){

  const iv = intervals();

  const ef = easeOf({ e: ease }) / 2.5;

  let ns, mult;

  if (rating === "again") { ns = -1; mult = .4; }

  else if (rating === "hard") { ns = Math.max(0, step); mult = .6 * ef; }

  else if (rating === "good") { ns = Math.min(iv.length-1, step+1); mult = 1 * ef; }

  else { ns = Math.min(iv.length-1, step+2); mult = 1.6 * ef; }

  const maxGap = 365 * 24 * 60;

  let gap;

  if (step >= iv.length - 1 && ns >= iv.length - 1) {

    const base = Math.max(1, +prevGap || 0) || iv[iv.length - 1];

    if (rating === "again") gap = Math.round(iv[0] * .4);

    else if (rating === "hard") gap = Math.round(base * .7);

    else if (rating === "good") gap = Math.round(base * (1.25 * ef));

    else gap = Math.round(base * (1.6 * ef));

  } else {

    const idx = Math.max(0, Math.min(iv.length-1, ns));

    gap = Math.round(iv[idx] * mult);

  }

  return { step:ns, gap:Math.max(1, Math.min(maxGap, gap)) };

}

function schedule(u, rating, now){

  const t = now || Date.now(), prev = stateOf(u);

  const curEase = easeOf(prev);

  const next = calcNext(prev ? prev.s : -1, rating, curEase, prev ? prev.gap : 0);

  let ne = curEase;

  if (rating === "again") ne -= 0.2;

  else if (rating === "hard") ne -= 0.05;

  else if (rating === "easy") ne += 0.1;

  ne = Math.max(1.3, Math.min(3.0, Math.round(ne * 100) / 100));

  const f = (+(prev && prev.f) || 0) + (rating === "again" ? 1 : 0);

  DB.S[u] = { s:next.step, r:t + next.gap*60000, n:(prev?prev.n:0)+1, l:t, h:rating, e:ne, gap:next.gap, f, first:(prev && prev.first) ? prev.first : t };

  save();

  return next.gap;

}

function reviewOnce(d, rating, source){

  source = source || "flash";

  const u = uid(d), day = ensureToday(), prev = stateOf(u);

  const now = Date.now();

  const wasLearned = !!prev, wasDue = !!prev && prev.r <= now;

  const gap = schedule(u, rating, now);

  if (wasDue) day.reviewDone = (day.reviewDone||0) + 1;

  if(!Array.isArray(day.learned)) day.learned = [];

  if(!Array.isArray(day.reviewed)) day.reviewed = [];

  if(!wasLearned){ if(!day.learned.includes(u)) day.learned.push(u); }

  else if(source !== "exam"){ if(!day.reviewed.includes(u)) day.reviewed.push(u); }

  if(source !== "exam"){

    if(!Array.isArray(DB.LOG)) DB.LOG = [];

    const st = stateOf(u) || {};

    DB.LOG.push({ t:now, u, k:d.k, m:d.m, action: wasLearned ? "review" : "learn", rating, gap, r:st.r || 0, src:source });

    if(DB.LOG.length > 5000) DB.LOG = DB.LOG.slice(-5000);

  }

  save();

  return gap;

}

function todayReviewedUids(){

  const day = ensureToday(), set = new Set(Array.isArray(day.reviewed) ? day.reviewed : []);

  for(const x of (DB.LOG || [])){ if(x && x.action === "review" && x.t && dayKey(new Date(x.t)) === todayKey()) set.add(x.u); }

  return Array.from(set);

}

function streak(){

  let n = 0, dt = new Date();

  for(let i=0;i<400;i++){

    const k = dayKey(dt), rec = DB.DAY[k];

    const active = rec && ((rec.newList||[]).some(u=>isLearned(u)) || (rec.reviewDone||0)>0);

    if (active) { n++; dt.setDate(dt.getDate()-1); }

    else if (i===0) { dt.setDate(dt.getDate()-1); }

    else break;

  }

  return n;

}

const S = {

  view:"today", scope:"todayNew", qscope:"todayNew", flashPos:0, flipped:false, revealed:false, blankNote:false, shuffled:false, order:[], flashUid:null, flashOrder:null, flashOrderKey:"",

  quizPos:0, quizChecked:false, quizList:null, quizKey:"", page:0, pageSize:80, blur:false, search:"",

  tscope:"active", testQueue:[], testPos:0, testStats:{done:0,know:0,unknown:0}, testShuffled:false, testFinished:false, bulkUndo:null,

  aiMode:"word", activeDeck:null, examHome:false, ledgerTab:"todayNew"

};



function scopeItems(kind){

  let arr;

  if (kind === "flash"){

    const cat = document.getElementById("flashCat").value;

    if (S.scope === "todayNew") arr = todayNewItems();

    else if (S.scope === "due") arr = dueItems();

    else if (S.scope === "deck") arr = DATA.filter(d => d.t==="c" && d.deck === ensureActiveDeck());

    else if (S.scope === "unlearned") arr = DATA.filter(d => !isLearned(uid(d)));

    else if (S.scope === "learned") arr = DATA.filter(d => isLearned(uid(d)));

    else if (S.scope === "mastered") arr = DATA.filter(d => isMastered(uid(d)));

  else if (S.scope === "leech") arr = DATA.filter(d => isLearned(uid(d)) && isLeech(uid(d)));

  else if (S.scope === "roundWrong" || S.scope === "roundAll"){ const round = DB.EXAM && DB.EXAM.round; const ids = round ? (S.scope === "roundWrong" ? (round.wrongUids || []) : (round.uids || [])) : []; const seen = new Set(); arr = ids.map(u => byId.get(u)).filter(d => { if(!d || seen.has(uid(d))) return false; seen.add(uid(d)); return true; }); }

    else if (S.scope === "high") arr = DATA.filter(d => d.t==="w" && d.i<=2444);

    else if (S.scope === "core") arr = DATA.filter(d => d.t==="w" && d.core);

    else arr = DATA.slice();

    if (cat !== "全部" && S.scope !== "deck") arr = arr.filter(d => d.c === cat);

    arr = arr.filter(d => !isExcluded(uid(d)));

    if (S.shuffled) {

      const ids = arr.map(uid);

      const key = [S.scope, cat, S.scope === "deck" ? (S.activeDeck || "") : ""].join("|");

      const order = Array.isArray(S.flashOrder) ? S.flashOrder : null;

      const idSet = new Set(ids);

      const same = order && order.length === ids.length && order.every(id => idSet.has(id));

      if (S.flashOrderKey !== key || !same) { S.flashOrder = shuffle(ids); S.flashOrderKey = key; }

      arr = S.flashOrder.map(id => byId.get(id)).filter(Boolean);

    } else {

      S.flashOrder = null; S.flashOrderKey = "";

      arr.sort((a,b)=>a.i-b.i);

    }

  } else {

    if (S.qscope === "todayNew") arr = todayNewItems();

    else if (S.qscope === "due") arr = dueItems();

    else if (S.qscope === "deck") arr = DATA.filter(d => d.t==="c" && d.deck === ensureActiveDeck());

    else if (S.qscope === "high") arr = DATA.filter(d => d.t==="w" && d.i<=2444);

    else arr = DATA.slice();

    arr = arr.filter(d => !isExcluded(uid(d)));

    arr.sort((a,b)=>a.i-b.i);

  }

  return arr;

}

function shuffle(arr){

  const a = arr.slice();

  for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }

  return a;

}



