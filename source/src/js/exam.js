/* ---------- 考试模式（v1.1.0） ---------- */

const EXAM_LETTERS = ["A","B","C","D"];

let examTimerId = null;

function normExam(raw){
  const cfg = { count:20, minutes:15, pass:60, mode:"mixed", types:["dictation","writeZh","spell"], schedule:true };
  if(raw && raw.cfg && typeof raw.cfg === "object"){
    if(raw.cfg.count === 0) cfg.count = 0;
    else if(raw.cfg.count != null) cfg.count = Math.max(1, Math.min(500, Math.round(+raw.cfg.count || 20)));
    if(raw.cfg.minutes === 0) cfg.minutes = 0;
    else if(raw.cfg.minutes != null) cfg.minutes = Math.max(1, Math.min(600, Math.round(+raw.cfg.minutes || 15)));
    if(raw.cfg.pass != null) cfg.pass = Math.max(0, Math.min(100, Math.round(+raw.cfg.pass || 60)));
    if(Array.isArray(raw.cfg.types)){
      const ts = raw.cfg.types.filter(t => EXAM_TYPES.includes(t));
      const hasNew = ts.some(t => t === "dictation" || t === "writeZh") || (ts.length === 1 && ts[0] === "spell");
      if(ts.length && hasNew) cfg.types = ts;
    }
    if(typeof examModeTypes === "function" && EXAM_PAPER_MODES.includes(raw.cfg.mode)){
      cfg.mode = raw.cfg.mode; cfg.types = examModeTypes(raw.cfg.mode);
    } else {
      if(Array.isArray(cfg.types) && cfg.types.length === 1){
        cfg.mode = cfg.types[0] === "spell" ? "zh2enWrite" : (cfg.types[0] === "writeZh" ? "writeZh" : "dictation");
      } else { cfg.mode = "mixed"; }
    }
    if(raw.cfg.schedule === false) cfg.schedule = false;
  }
  return {
    cfg,
    current: (raw && raw.current && Array.isArray(raw.current.questions) && raw.current.questions.length && Array.isArray(raw.current.answers)) ? raw.current : null,
    history: (raw && Array.isArray(raw.history)) ? raw.history.slice(0,100) : [],
    last: (raw && raw.last && Array.isArray(raw.last.questions)) ? raw.last : null,
    round: (raw && raw.round && Array.isArray(raw.round.uids)) ? raw.round : null
  };
}

function examEligible(d){ return !!(d && d.k && d.m && d.t !== "s"); }

function blankExample(ex, k){
  ex = String(ex || ""); k = String(k || "").trim();
  if(!ex || !k) return "";
  const escK = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(^|[^A-Za-z])(" + escK + ")(?![A-Za-z])", "i");
  const m = ex.match(re);
  if(!m) return "";
  const start = m.index + m[1].length;
  return ex.slice(0, start) + "____" + ex.slice(start + m[2].length);
}

function makeExamOptions(correct, values){
  const out = [], seen = new Set([String(correct)]);
  for(const v of values){
    if(out.length >= 3) break;
    const s = String(v);
    if(!s || seen.has(s)) continue;
    seen.add(s); out.push(v);
  }
  return shuffle([correct, ...out]);
}

function examModeTypes(mode){
  if(mode === "dictation") return ["dictation"];
  if(mode === "writeZh") return ["writeZh"];
  if(mode === "zh2enWrite") return ["spell"];
  return ["dictation","writeZh","spell"];
}

function buildExamQuestion(d, type, pools){
  const q = { uid:uid(d), type, k:d.k, m:d.m, p:d.p||"", prompt:"", options:[], answer:"", answerIndex:-1, hint:"", ex:d.ex||"" };
  if(type === "en2zh"){
    q.prompt = String(d.k) + (DB.cfg.showIPA && d.p ? "  " + d.p : "");
    q.answer = d.m;
    q.options = makeExamOptions(d.m, pools.m);
  } else if(type === "zh2en"){
    q.prompt = String(d.m) + (d.m2 ? "；" + d.m2 : "");
    q.answer = d.k;
    q.options = makeExamOptions(d.k, pools.k);
  } else if(type === "cloze"){
    const s = blankExample(d.ex, d.k);
    if(!s) return null;
    q.prompt = s; q.hint = "词义提示：" + d.m; q.answer = d.k;
    q.options = makeExamOptions(d.k, pools.k);
  } else if(type === "listen2zh"){
    q.prompt = "请听读音，选择正确的中文释义";
    q.answer = d.m;
    q.options = makeExamOptions(d.m, pools.m);
    q.hint = "可点击「播放读音」重听";
  } else if(type === "dictation"){
    q.prompt = "🔊 听读音，写出英文单词和中文翻译";
    q.answer = d.k; q.answerZh = d.m;
    q.hint = "可点击「播放读音」重听；英文与中文都写对才算答对";
    q.options = [];
  } else if(type === "writeZh"){
    q.prompt = String(d.k) + (DB.cfg.showIPA && d.p ? "  " + d.p : "");
    q.answer = d.m; q.answerZh = d.m;
    q.hint = "写出中文释义（核心义/常见义写一个即可）";
    q.options = [];
  } else {
    q.prompt = String(d.m) + (d.m2 ? "；" + d.m2 : "");
    q.answer = d.k;
    const k = String(d.k).trim();
    const letters = k.replace(/[^A-Za-z]/g, "").length;
    q.hint = "首字母 " + k.charAt(0).toLowerCase() + " · 共 " + letters + " 个字母" + (/\s/.test(k) ? " · 含空格" : "");
    q.options = [];
  }
  if(q.options.length) q.answerIndex = q.options.findIndex(x => String(x) === String(q.answer));
  return q;
}

function buildExamQuestions(items){
  const pool = DATA.filter(examEligible);
  const pools = { m: shuffle(pool.map(d => d.m)), k: shuffle(pool.map(d => d.k)) };
  const cfg = DB.EXAM.cfg;
  const out = [];
  for(const d of items){
    const feasible = (cfg.types || []).filter(t => t === "en2zh" || t === "zh2en" || t === "writeZh" || (t === "dictation" && ttsAvailable()) || (t === "listen2zh" && ttsAvailable()) || (t === "spell" && String(d.k).length <= 40) || (t === "cloze" && !!blankExample(d.ex, d.k)));
    const list = feasible.length ? feasible : ["writeZh","spell"];
    let q = null;
    for(const t of shuffle(list)){ q = buildExamQuestion(d, t, pools); if(q) break; }
    if(q) out.push(q);
  }
  return out;
}

function dailyExamPool(){
  // 今日学习考试：只考今天真正学过的词（今日计划中已学 + 今天首次学习的新词）；不混入到期复习词
  return todayLearnedItems().filter(d => examEligible(d));
}

function reviewExamPool(){
  return dueItems().filter(d => examEligible(d) && !isExcluded(uid(d)));
}

function wrongExamPool(){
  return Object.keys(DB.WRONG || {}).map(u => byId.get(u)).filter(d => d && examEligible(d));
}

function wrongBookCount(){ return Object.keys(DB.WRONG || {}).length; }

function examClosest(el, attr){
  while(el && el.nodeType === 1){
    if(el.hasAttribute && el.hasAttribute(attr)) return el;
    el = el.parentElement || el.parentNode;
  }
  return null;
}

function startExam(mode){
  if(!["daily","review","wrong"].includes(mode)) return false;
  const ex = DB.EXAM;
  if(ex.current){ renderExam(); return false; }
  let pool = mode === "daily" ? dailyExamPool() : mode === "review" ? reviewExamPool() : wrongExamPool();
  if(!pool.length){
    toast(mode === "daily" ? "今日还没有已学新词：先完成今日新词学习，再来做今日学习考试" : mode === "review" ? "当前没有到期复习词，先去学习新词吧" : "错题本是空的，暂无错词可重试");
    return false;
  }
  pool = shuffle(pool);
  if(ex.cfg.count > 0) pool = pool.slice(0, ex.cfg.count);
  const questions = buildExamQuestions(pool);
  if(!questions.length){ toast("当前没有可生成的题目，请检查题型设置"); return false; }
  const now = Date.now();
  let endsAt = 0;
  if(mode === "daily"){
    const endOfDay = new Date(); endOfDay.setHours(24,0,0,0);
    endsAt = ex.cfg.minutes > 0 ? Math.min(now + ex.cfg.minutes * 60000, +endOfDay) : +endOfDay;
  } else if(ex.cfg.minutes > 0){
    endsAt = now + ex.cfg.minutes * 60000;
  }
  ex.current = { id:"ex-" + now, mode, paperMode:(ex.cfg.mode || "mixed"), date:todayKey(), startedAt:now, endsAt, questions, answers:new Array(questions.length).fill(null), pos:0 };
  S.examHome = false;
  save(); ensureExamTimer(); renderExam(); renderToday(); renderSettings();
  toast("考试已开始：" + EXAM_MODE_LABEL[mode] + " · 共 " + questions.length + " 题");
  return true;
}

function goExam(mode){
  if(DB.EXAM.current){ switchView("exam"); toast("继续上次未完成的考试"); return; }
  if(mode === "exam"){ switchView("exam"); return; }
  if(startExam(mode)) switchView("exam");
}

function startRoundReview(scope){
  const round = DB.EXAM && DB.EXAM.round;
  if(!round || !Array.isArray(round.uids) || !round.uids.length){ toast("还没有可复习的本场词汇"); return false; }
  const ids = scope === "roundWrong" ? (round.wrongUids || []) : round.uids;
  if(!ids.length){ toast(scope === "roundWrong" ? "本场没有错词" : "本场没有可复习词汇"); return false; }
  S.scope = scope; S.flashPos = 0; S.flipped = false; S.revealed = false; S.blankNote = false;
  switchView("flash");
  toast(scope === "roundWrong" ? "开始复习本场错词（" + ids.length + " 词）" : "开始复习本场全部词汇（" + ids.length + " 词）");
  return true;
}

function fmtExamRemain(ms){
  if(ms <= 0) return "00:00";
  const sec = Math.ceil(ms / 1000);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? h + ":" + String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") : String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0");
}

function fmtExamDuration(sec){
  sec = Math.max(0, Math.round(+sec || 0));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? m + " 分 " + s + " 秒" : s + " 秒";
}

function ensureExamTimer(){
  if(examTimerId || typeof setInterval !== "function") return;
  examTimerId = setInterval(examTick, 500);
}

function stopExamTimer(){
  if(examTimerId && typeof clearInterval === "function"){ try{ clearInterval(examTimerId); }catch(e){} }
  examTimerId = null;
}

function examTick(){
  const ex = DB.EXAM.current;
  if(!ex){ stopExamTimer(); return; }
  if(ex.endsAt && Date.now() >= ex.endsAt){ finishExam(true); return; }
  const t = document.getElementById("examTimer");
  if(t && ex.endsAt){
    const ms = ex.endsAt - Date.now();
    t.textContent = fmtExamRemain(ms);
    if(t.classList) t.classList.toggle("warn", ms <= 60000);
  }
}

function validateExamCurrent(){
  const ex = DB.EXAM.current; if(!ex) return;
  if(!Array.isArray(ex.questions) || !ex.questions.length){ DB.EXAM.current = null; save(); stopExamTimer(); return; }
  if(ex.mode === "daily" && ex.date !== todayKey()){
    DB.EXAM.current = null; save(); stopExamTimer();
    toast("上次「今日学习考试」已跨天失效（须当日完成），本次未计成绩");
    return;
  }
  if(ex.endsAt && Date.now() >= ex.endsAt){ finishExam(true); return; }
  ensureExamTimer();
}

function examNorm(s){ return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }

function examSpellOk(text, q){
  const v = examNorm(text); if(!v) return false;
  const answers = [q.answer];
  const d = byId.get(q.uid);
  if(d && d.alt) String(d.alt).split(/[\/,，;；|]+/).forEach(x => { const t = examNorm(x); if(t) answers.push(t); });
  return answers.some(x => examNorm(x) === v);
}

function meaningNorm(s){ return String(s || "").toLowerCase().replace(/[\s，,。.;；、:：!！?？"'“”‘’()（）【】\[\]\-—_/\\|]+/g, ""); }

function examMeaningOk(text, q){
  const input = meaningNorm(text); if(!input) return false;
  const d = byId.get(q.uid) || {};
  const targets = new Set();
  const add = s => { const n = meaningNorm(s); if(n) targets.add(n); };
  add(q.answer); add(q.answerZh); add(q.m); add(d.m); add(d.m2);
  [q.answer, q.answerZh, q.m, d.m, d.m2].filter(Boolean).join("；").split(/[、，,；;/|]+/).forEach(add);
  for(const t of targets){
    if(!t) continue;
    if(t === input) return true;
    if(input.length >= 2 && (t.includes(input) || (t.length >= 2 && input.includes(t)))) return true;
  }
  return false;
}

function examInputType(q){ return q && (q.type === "spell" || q.type === "writeZh" || q.type === "dictation"); }

function examAnswerCorrect(q, a){
  a = a || {};
  if(q.type === "spell") return examSpellOk(a.text || "", q);
  if(q.type === "writeZh") return examMeaningOk(a.textZh || "", q);
  if(q.type === "dictation") return examSpellOk(a.text || "", q) && examMeaningOk(a.textZh || "", q);
  return a.choice != null && a.choice === q.answerIndex;
}

function examIsAnswered(ex, i){
  const q = ex.questions[i], a = ex.answers[i];
  if(!q || !a) return false;
  if(q.type === "spell") return !!String(a.text || "").trim();
  if(q.type === "writeZh") return !!String(a.textZh || "").trim();
  if(q.type === "dictation") return !!String(a.text || "").trim() && !!String(a.textZh || "").trim();
  return a.choice != null;
}

function saveCurrentSpell(){
  const ex = DB.EXAM.current; if(!ex) return;
  const q = ex.questions[ex.pos]; if(!q || !examInputType(q)) return;
  let a = ex.answers[ex.pos];
  if(!a) a = ex.answers[ex.pos] = { choice:null, text:"", textZh:"", correct:false };
  if(q.type === "spell" || q.type === "dictation"){
    const inp = document.getElementById("examSpellInput");
    if(inp && typeof inp.value === "string") a.text = inp.value;
  }
  if(q.type === "writeZh" || q.type === "dictation"){
    const inp = document.getElementById("examWriteZhInput");
    if(inp && typeof inp.value === "string") a.textZh = inp.value;
  }
  a.correct = examAnswerCorrect(q, a);
}

function selectExamOption(k){
  const ex = DB.EXAM.current; if(!ex) return;
  const q = ex.questions[ex.pos]; if(!q || examInputType(q)) return;
  if(!(k >= 0 && k < q.options.length)) return;
  ex.answers[ex.pos] = { choice:k, text:"", textZh:"", correct:k === q.answerIndex };
  save(); renderExam();
}

function examPrev(){
  const ex = DB.EXAM.current; if(!ex) return;
  saveCurrentSpell();
  if(ex.pos > 0){ ex.pos--; save(); renderExam(); }
}

function gotoExamQ(i){
  const ex = DB.EXAM.current; if(!ex) return;
  saveCurrentSpell();
  const n = ex.questions.length;
  ex.pos = Math.max(0, Math.min(n - 1, i));
  save(); renderExam();
}

function examNext(){
  const ex = DB.EXAM.current; if(!ex) return;
  saveCurrentSpell();
  const i = ex.pos, q = ex.questions[i];
  let a = ex.answers[i] || { choice:null, text:"", textZh:"", correct:false };
  if(examInputType(q)) a.correct = examAnswerCorrect(q, a);
  ex.answers[i] = a;
  if(i < ex.questions.length - 1){ ex.pos = i + 1; save(); renderExam(); }
  else submitExam();
}

function examPause(){
  const ex = DB.EXAM.current; if(!ex) return;
  saveCurrentSpell(); save();
  switchView("today");
  toast("已保存考试进度，可在「考试」或今日计划继续");
}

function submitExam(){
  const ex = DB.EXAM.current; if(!ex) return;
  saveCurrentSpell();
  let unanswered = 0;
  ex.questions.forEach((q, i) => {
    if(!examIsAnswered(ex, i)) unanswered++;
  });
  if(unanswered && typeof confirm === "function" && !confirm("还有 " + unanswered + " 题未作答，未作答将按答错计分，确定交卷？")) return;
  finishExam(false);
}

function finishExam(timedOut){
  const ex = DB.EXAM.current; if(!ex) return null;
  try { saveCurrentSpell(); } catch(e){}
  const now = Date.now();
  const endedAt = (timedOut && ex.endsAt) ? Math.min(now, ex.endsAt) : now;
  const durationSec = Math.max(0, Math.round((endedAt - ex.startedAt) / 1000));
  const questions = ex.questions || [];
  const answers = questions.map((q, i) => {
    const a = ex.answers[i] || {};
    const correct = examAnswerCorrect(q, a);
    return { choice:(a.choice == null ? null : a.choice), text:String(a.text || ""), textZh:String(a.textZh || ""), correct };
  });
  const total = questions.length;
  const correct = answers.filter(a => a.correct).length;
  const answered = answers.filter((a, i) => {
    const q = questions[i];
    if(q.type === "spell") return !!String(a.text).trim();
    if(q.type === "writeZh") return !!String(a.textZh).trim();
    if(q.type === "dictation") return !!String(a.text).trim() && !!String(a.textZh).trim();
    return a.choice != null;
  }).length;
  const score = total ? Math.round(correct / total * 100) : 0;
  const passLine = +(DB.EXAM.cfg.pass ?? 60);
  const passed = score >= passLine;
  if(!DB.WRONG || typeof DB.WRONG !== "object") DB.WRONG = {};
  const wrongBook = DB.WRONG, wrong = [];
  for(let i = 0; i < total; i++){
    const q = questions[i], a = answers[i], d = byId.get(q.uid);
    if(a.correct){
      delete wrongBook[q.uid];
      if(DB.EXAM.cfg.schedule && d) reviewOnce(d, "good", "exam");
    } else {
      const prev = wrongBook[q.uid];
      wrongBook[q.uid] = { t:now, n:(prev && prev.n ? prev.n : 0) + 1, k:(d ? d.k : q.k), m:(d ? d.m : q.m) };
      wrong.push({ uid:q.uid, k:(d ? d.k : q.k) || q.k, m:(d ? d.m : q.m) || q.m, type:q.type });
      if(DB.EXAM.cfg.schedule && d) reviewOnce(d, "again", "exam");
    }
  }
  const types = Array.from(new Set(questions.map(q => q.type)));
  const summary = { id:ex.id || ("ex-" + ex.startedAt), mode:ex.mode, paperMode:(ex.paperMode || DB.EXAM.cfg.mode || "mixed"), date:ex.date || todayKey(), startedAt:ex.startedAt, finishedAt:now, endedAt, total, correct, answered, score, pass:passed, passLine, timedOut:!!timedOut, durationSec, wrong, types };
  const result = Object.assign({}, summary, { questions, answers });
  DB.EXAM.history = [summary, ...(Array.isArray(DB.EXAM.history) ? DB.EXAM.history : [])].slice(0, 100);
  DB.EXAM.last = result;
  DB.EXAM.round = { mode: ex.mode, date: ex.date || todayKey(), ts: now, examId: summary.id, uids: questions.map(q => q.uid), wrongUids: wrong.map(w => w.uid) };
  DB.EXAM.current = null;
  S.examHome = false;
  stopExamTimer();
  save();
  renderExam(); renderToday(); renderSettings(); renderLedger();
  toast((timedOut ? "考试时间到，已自动交卷：" : "交卷完成：") + score + " 分 · 答对 " + correct + "/" + total + (wrong.length ? "，错题已进入错题本" : ""));
  return result;
}

function renderExamOverview(){
  const hist = DB.EXAM.history || [];
  const daily = hist.filter(h => h.mode === "daily" && h.date === todayKey());
  const passLine = +(DB.EXAM.cfg.pass ?? 60);
  const best = daily.length ? Math.max.apply(null, daily.map(h => +h.score || 0)) : null;
  const bestPass = best != null && best >= passLine;
  const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
  set("examTodayBadge", best == null ? "未完成" : "已完成");
  set("examTodayScore", best == null ? "只考今日已学新词；须在今日完成（23:59 截止）" : ("最高 " + best + " 分" + (bestPass ? " · 已达标" : " · 未达标可重考")));
  const badgeEl = document.getElementById("examTodayBadge");
  if(badgeEl && badgeEl.style) badgeEl.style.color = best == null ? "" : (bestPass ? "var(--good)" : "var(--mid)");
  set("todayExamStatus", "今日学习考试：" + (best == null ? "未完成" : ("已完成" + (bestPass ? "" : "（未达标）") + " · 最高 " + best + " 分")));
  const n = hist.length;
  const avg = n ? Math.round(hist.reduce((s, h) => s + (+h.score || 0), 0) / n) : 0;
  const bestAll = n ? Math.max.apply(null, hist.map(h => +h.score || 0)) : 0;
  const passCnt = hist.filter(h => h.pass).length;
  set("examCount", String(n));
  set("examAvg", n ? avg + " 分" : "-");
  set("examBest", n ? bestAll + " 分" : "-");
  set("examPassRate", n ? Math.round(passCnt / n * 100) + "%" : "-");
  set("examHistInfo", n ? "共 " + n + " 次 · 通过 " + passCnt + " 次 · 仅本机保存" : "还没有考试记录");
  const dp = dailyExamPool().length, rp = reviewExamPool().length, wc = wrongBookCount();
  const day = ensureToday(), newDone = todayNewDone(), newAll = (day.newList || []).length;
  const round = DB.EXAM.round && DB.EXAM.round.date === todayKey() ? DB.EXAM.round : null;
  const roundWrongN = round ? (round.wrongUids || []).length : 0;
  set("todayExamHint", "今日新词：" + newDone + "/" + newAll + " 已学 · 今日学习考试可考 " + dp + " 词（只考今天真正学过的词）· 到期复习 " + rp + " 词 · 错题本 " + wc + " 词。" + (dp ? "" : " 先学今日新词再考试。") + (round && round.mode === "review" && roundWrongN ? " 上次复习词汇测试错 " + roundWrongN + " 词，建议先「复习本场错词」。" : " 复习建议：先做「复习词汇测试」，再复习本场错词。"));
  const dbtn = document.getElementById("todayExamDailyBtn"); if(dbtn) dbtn.textContent = dp ? "今日学习考试（" + dp + "）" : "今日学习考试（先学新词）";
  const rbtn = document.getElementById("todayExamReviewBtn"); if(rbtn) rbtn.textContent = rp ? "复习词汇测试（" + rp + "）" : "复习词汇测试";
  const wbtn = document.getElementById("todayExamWrongBtn"); if(wbtn) wbtn.textContent = wc ? "错词重试（" + wc + "）" : "错词重试";
}

function renderExamSettings(){
  const cfg = DB.EXAM.cfg;
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.value = String(v); };
  set("examCountSel", cfg.count); set("examMinutesSel", cfg.minutes); set("examPassSel", cfg.pass);
  const modeEl = document.getElementById("examModeSel");
  if(modeEl) modeEl.value = EXAM_PAPER_MODES.includes(cfg.mode) ? cfg.mode : "mixed";
  const chk = (id, v) => { const el = document.getElementById(id); if(el) el.checked = !!v; };
  chk("examSchedule", cfg.schedule !== false);
}

function readExamCfgFromUI(){
  const cfg = DB.EXAM.cfg;
  const val = id => { const el = document.getElementById(id); return el ? el.value : ""; };
  cfg.count = Math.max(0, +val("examCountSel") || 0);
  cfg.minutes = Math.max(0, +val("examMinutesSel") || 0);
  cfg.pass = Math.max(0, Math.min(100, +val("examPassSel") || 60));
  const modeEl = document.getElementById("examModeSel");
  const mode = modeEl && EXAM_PAPER_MODES.includes(modeEl.value) ? modeEl.value : (EXAM_PAPER_MODES.includes(cfg.mode) ? cfg.mode : "mixed");
  cfg.mode = mode;
  cfg.types = examModeTypes(mode);
  const sch = document.getElementById("examSchedule");
  cfg.schedule = sch ? !!sch.checked : true;
  save(); renderExam();
  toast("考试设置已更新");
}

function renderExamWrongBook(){
  const wrap = document.getElementById("wrongList"); if(!wrap) return;
  const ids = Object.keys(DB.WRONG || {});
  const info = document.getElementById("wrongInfo");
  if(info) info.textContent = ids.length ? "共 " + ids.length + " 词 · 答对自动移出 · 仅本机保存" : "暂无错题";
  if(!ids.length){ wrap.innerHTML = '<div class="sub">还没有错题。考试/复习词汇测试答错的词会自动收进这里；答对后自动移出。</div>'; return; }
  wrap.innerHTML = ids.map(u => {
    const rec = DB.WRONG[u] || {}, d = byId.get(u);
    const k = (d && d.k) || rec.k || u, m = (d && d.m) || rec.m || "";
    return '<div class="wrong-row"><span class="mode" style="font-weight:700">' + esc(k) + '</span><span class="sub">' + esc(m) + '</span><span class="spacer"></span><span class="sub">错 ' + (+rec.n || 1) + ' 次' + (rec.t ? ' · ' + new Date(rec.t).toLocaleDateString("zh-CN") : '') + '</span><button class="btn sm" data-wrong-remove="' + esc(u) + '">移出</button></div>';
  }).join("");
}

function renderExamHistory(){
  const wrap = document.getElementById("examHistory"); if(!wrap) return;
  const hist = DB.EXAM.history || [];
  if(!hist.length){ wrap.innerHTML = '<div class="sub">还没有考试记录。完成一场「今日学习考试」「复习词汇测试」或「错词重试」后会显示在这里。</div>'; return; }
  wrap.innerHTML = hist.map(h => {
    const wrongN = (h.wrong || []).length;
    return '<div class="exam-history-row"><span class="mode">' + esc(EXAM_MODE_LABEL[h.mode] || h.mode) + '</span><span class="sub">' + esc(new Date(h.finishedAt).toLocaleString("zh-CN")) + '</span><span class="spacer"></span>' + (h.timedOut ? '<span class="tag due">超时交卷</span>' : '') + '<span class="' + (h.pass ? 'ok' : 'no') + '">' + esc(String(h.score)) + ' 分' + (h.pass ? ' · 通过' : ' · 未通过') + '</span><span class="sub">' + esc(String(h.correct)) + '/' + esc(String(h.total)) + ' · 错 ' + wrongN + ' 题</span></div>';
  }).join("");
}

function renderExamHomeHTML(){
  const dailyN = dailyExamPool().length, reviewN = reviewExamPool().length, wrongN = wrongBookCount();
  const ex = DB.EXAM;
  const takeN = n => ex.cfg.count > 0 ? Math.min(n, ex.cfg.count) : n;
  const day = ensureToday();
  const newDone = todayNewDone(), newAll = (day.newList || []).length;
  const round = DB.EXAM.round && DB.EXAM.round.date === todayKey() ? DB.EXAM.round : null;
  const roundWrongN = round ? (round.wrongUids || []).length : 0;
  return '<div class="panel"><div class="row first"><h3 style="margin:0;font-size:16px">三类考试</h3><span class="sub">下方「考试设置」可选题量、时限、及格线与考试模式（听写/给英文写中文/给中文写英文/混合）</span></div>'
    + '<div class="exam-mode-grid">'
    + '<div class="exam-mode-card"><h3>今日学习考试</h3><p>只考今天真正学过的词：今日计划 <b>' + newAll + '</b> 词，已学 <b>' + newDone + '</b> 词；本场可考 <b>' + dailyN + '</b> 词，按设置抽 <b>' + takeN(dailyN) + '</b> 题。未学新词不进入本场。</p><p>与每日新学联动：先学今日新词再做本考试；答对推进复习，答错进错题本并重置；当天完成，跨天失效。</p><button class="btn primary" data-eact="startDaily">开始今日学习考试' + (dailyN ? '' : '（先学今日新词）') + '</button></div>'
    + '<div class="exam-mode-card"><h3>复习词汇测试</h3><p>当前到期 <b>' + reviewN + '</b> 词，本场按设置抽 <b>' + takeN(reviewN) + '</b> 题。只测到期复习词。</p><p><b>先考后复习</b>：先做本测试；交卷后答错/未答词已重置并进错题本，点「复习本场错词」再复习；不占用今日新词进度。</p><button class="btn purple" data-eact="startReview">开始复习词汇测试' + (reviewN ? '' : '（暂无到期词）') + '</button>' + (round && round.mode === "review" && roundWrongN ? '<span class="sub" style="display:block;margin-top:8px">上次测试错 ' + roundWrongN + ' 词</span>' : '') + '</div>'
    + '<div class="exam-mode-card"><h3>错词重试</h3><p>错题本 <b>' + wrongN + '</b> 词。答对自动移出错题本；答错继续保留并累计错误次数。</p><p>收集来源：今日学习考试、复习词汇测试、错词重试中的错题。</p><button class="btn bad" data-eact="startWrong">开始错词重试' + (wrongN ? '（' + wrongN + '）' : '（暂无错词）') + '</button></div>'
    + '</div>'
    + '<div class="row first" style="margin-top:12px"><span class="sub">' + esc(document.getElementById("todayExamStatus") ? document.getElementById("todayExamStatus").textContent : "") + ' · 错题本 ' + wrongN + ' 词 · 累计 ' + (ex.history || []).length + ' 次记录 · 复习建议：先考后复习</span></div></div>';
}

function renderExamQuestionHTML(ex){
  const i = Math.max(0, Math.min(ex.questions.length - 1, ex.pos || 0));
  const q = ex.questions[i], n = ex.questions.length;
  const ans = ex.answers[i] || {};
  const nAns = ex.questions.filter((_, k) => examIsAnswered(ex, k)).length;
  const timer = ex.endsAt ? '<span class="sub">剩余 <b class="exam-timer" id="examTimer">' + esc(fmtExamRemain(ex.endsAt - Date.now())) + '</b></span>' : '<span class="sub">不限时</span>';
  const nav = ex.questions.map((qq, k) => '<button type="button" data-eyq="' + k + '" class="' + (k === i ? 'cur' : (examIsAnswered(ex, k) ? 'done' : '')) + '" title="' + esc(EXAM_TYPE_LABEL[qq.type] || '') + '">' + (k + 1) + '</button>').join("");
  let body;
  if(q.type === "spell"){
    body = '<div class="exam-question"><div class="sub">' + esc(EXAM_TYPE_LABEL[q.type]) + ' · 第 ' + (i + 1) + ' / ' + n + ' 题</div><div class="exam-prompt" id="examPrompt">' + esc(q.prompt) + '</div><div class="exam-hint" id="examHint">' + esc(q.hint || '请输入英文拼写') + '</div><input class="exam-spell" id="examSpellInput" value="' + esc(String(ans.text || "")) + '" placeholder="输入英文单词或短语（回车继续）" autocomplete="off" spellcheck="false"></div>';
  } else if(q.type === "writeZh"){
    body = '<div class="exam-question"><div class="sub">' + esc(EXAM_TYPE_LABEL[q.type]) + ' · 第 ' + (i + 1) + ' / ' + n + ' 题</div><div class="exam-prompt" id="examPrompt">' + esc(q.prompt) + '</div><div class="exam-hint" id="examHint">' + esc(q.hint || '写出中文释义') + '</div><input class="exam-spell" id="examWriteZhInput" value="' + esc(String(ans.textZh || "")) + '" placeholder="输入中文释义（回车继续）" autocomplete="off" spellcheck="false"></div>';
  } else if(q.type === "dictation"){
    body = '<div class="exam-question"><div class="sub">' + esc(EXAM_TYPE_LABEL[q.type]) + ' · 第 ' + (i + 1) + ' / ' + n + ' 题</div><div class="exam-prompt" id="examPrompt">' + esc(q.prompt) + '</div><div class="exam-hint" id="examHint">' + esc(q.hint || '听读音，写出英文和中文翻译') + '</div><div style="text-align:center;margin:10px 0"><button type="button" class="btn" data-eact="play">🔊 播放读音</button></div><input class="exam-spell" id="examSpellInput" value="' + esc(String(ans.text || "")) + '" placeholder="输入英文单词或短语 · 回车继续" autocomplete="off" spellcheck="false"><input class="exam-spell" id="examWriteZhInput" value="' + esc(String(ans.textZh || "")) + '" placeholder="输入中文翻译（核心义/常见义写一个即可）" autocomplete="off" spellcheck="false" style="margin-top:8px"></div>';
  } else {
    const opts = (q.options || []).map((o, k) => '<button type="button" class="exam-option' + (ans.choice === k ? ' sel' : '') + '" data-opt="' + k + '"><span class="key">' + (EXAM_LETTERS[k] || (k + 1)) + '</span><span>' + esc(o) + '</span></button>').join("");
    const listenBtn = q.type === "listen2zh" ? '<div style="text-align:center;margin:10px 0"><button type="button" class="btn" data-eact="play">🔊 播放读音</button></div>' : '';
    body = '<div class="exam-question"><div class="sub">' + esc(EXAM_TYPE_LABEL[q.type]) + ' · 第 ' + (i + 1) + ' / ' + n + ' 题</div><div class="exam-prompt' + (q.type === 'cloze' ? ' sentence' : '') + '" id="examPrompt">' + esc(q.prompt) + '</div>' + listenBtn + '<div class="exam-hint" id="examHint">' + esc(q.hint || '') + '</div><div class="exam-options">' + opts + '</div></div>';
  }
  return '<div class="panel"><div class="row first"><span class="badge">' + esc(EXAM_MODE_LABEL[ex.mode] || ex.mode) + '</span><span class="sub" id="examProgressText">第 ' + (i + 1) + ' / ' + n + ' 题 · 已答 ' + nAns + '</span><span class="spacer"></span>' + timer + '</div>'
    + '<div class="exam-progress"><i style="width:' + ((i + 1) / n * 100) + '%"></i></div>'
    + '<div class="exam-nav" id="examNav">' + nav + '</div>'
    + body
    + '<div class="row first" style="justify-content:center;margin-top:14px"><button type="button" class="btn" data-eact="prev"' + (i === 0 ? ' disabled' : '') + '>上一题</button><button type="button" class="btn primary" data-eact="next">' + (i === n - 1 ? '交卷' : '下一题') + '</button><button type="button" class="btn" data-eact="pause">保存并退出</button><button type="button" class="btn bad" data-eact="submit">提前交卷</button></div>'
    + '<div class="sub" id="examFootHint" style="text-align:center;margin-top:8px">' + (ex.mode === 'daily' ? '今日学习考试须在今日完成；退出后可在考试中心继续。' : '答题进度自动保存，可退出后续考。') + ' · 快捷键：1-4 选择 · Enter 下一题 · ←/→ 切换</div></div>';
}

function renderExamResultHTML(r){
  const qs = Array.isArray(r.questions) ? r.questions : [];
  const ans = Array.isArray(r.answers) ? r.answers : [];
  const passLine = r.passLine != null ? r.passLine : (DB.EXAM.cfg.pass ?? 60);
  const wrongRows = [];
  qs.forEach((q, i) => {
    if(ans[i] && ans[i].correct) return;
    const a = ans[i] || {};
    let user;
    if(q.type === "spell") user = String(a.text || "").trim() || "未作答";
    else if(q.type === "writeZh") user = String(a.textZh || "").trim() || "未作答";
    else if(q.type === "dictation") user = "英文：" + (String(a.text || "").trim() || "未作答") + "；中文：" + (String(a.textZh || "").trim() || "未作答");
    else user = (a.choice != null && q.options && q.options[a.choice] != null) ? q.options[a.choice] : "未作答";
    const right = (q.type === "dictation" ? "英文：" + q.answer + "；中文：" + (q.answerZh || q.m) : q.answer);
    wrongRows.push('<div class="exam-wrong-item"><b>' + esc(q.k) + '</b> <span class="sub">' + esc(q.m) + '</span><br>' + esc(EXAM_TYPE_LABEL[q.type] || q.type) + ' · 你的答案：<span style="color:var(--bad)">' + esc(user) + '</span> · 正确答案：<span style="color:var(--good)">' + esc(right) + '</span></div>');
  });
  const wrongN = wrongRows.length;
  const wrongBookN = wrongBookCount();
  return '<div class="panel"><div class="row first"><span class="badge">' + esc(EXAM_MODE_LABEL[r.mode] || r.mode) + '</span><span class="sub">' + (r.paperMode && EXAM_PAPER_MODE_LABEL[r.paperMode] ? esc(EXAM_PAPER_MODE_LABEL[r.paperMode]) + " · " : "") + esc(r.date || "") + ' · 用时 ' + esc(fmtExamDuration(r.durationSec)) + '</span><span class="spacer"></span>' + (r.timedOut ? '<span class="tag due">超时自动交卷</span>' : '') + '</div>'
    + '<div style="text-align:center;margin-top:8px"><div class="exam-score ' + (r.pass ? 'pass' : 'fail') + '">' + esc(String(r.score)) + '<span style="font-size:18px;font-weight:600"> 分</span></div><div class="sub" style="margin-top:4px">' + (r.pass ? '通过' : '未通过') + ' · 答对 ' + esc(String(r.correct)) + ' / ' + esc(String(r.total)) + ' 题 · 及格线 ' + esc(String(passLine)) + ' 分</div></div>'
    + '<div class="exam-result-grid"><div class="stat"><div class="label">答对</div><div class="val" style="font-size:22px">' + esc(String(r.correct)) + '</div></div><div class="stat"><div class="label">答错/未答</div><div class="val" style="font-size:22px">' + (r.total - r.correct) + '</div></div><div class="stat"><div class="label">用时</div><div class="val" style="font-size:22px">' + esc(fmtExamDuration(r.durationSec)) + '</div></div><div class="stat"><div class="label">错题本</div><div class="val" style="font-size:22px">' + wrongBookN + ' 词</div></div></div>'
    + '<div class="sub" style="text-align:center;margin-top:8px">' + (r.mode === "review" ? '先考后复习：本场答错/未答词已重置并进入错题本；建议先点「复习本场错词」，再对照错题回顾。' : r.mode === "daily" ? '今日学习考试完成：答错的今日新词已进入错题本并重置；可点「复习本场错词」及时巩固。' : '错词重试完成：答对已移出错题本，答错继续保留；可复习本场错词。') + '</div>'
    + '<div class="row first" style="justify-content:center;margin-top:10px">' + ((DB.EXAM.round && DB.EXAM.round.examId === r.id && DB.EXAM.round.wrongUids && DB.EXAM.round.wrongUids.length) ? '<button type="button" class="btn good" data-eact="reviewWrong">复习本场错词（' + DB.EXAM.round.wrongUids.length + '）</button>' : '') + ((DB.EXAM.round && DB.EXAM.round.examId === r.id && DB.EXAM.round.uids && DB.EXAM.round.uids.length) ? '<button type="button" class="btn" data-eact="reviewAll">复习本场全部（' + DB.EXAM.round.uids.length + '）</button>' : '') + '<button type="button" class="btn primary" data-eact="retryLast">再考一次</button>' + (wrongBookN ? '<button type="button" class="btn bad" data-eact="redoWrong">错词重试（' + wrongBookN + '）</button>' : '') + '<button type="button" class="btn" data-eact="home">返回考试首页</button></div>'
    + (wrongN ? '<div style="margin-top:14px"><b>错题回顾（' + wrongN + '）</b>' + wrongRows.join("") + '</div>' : '<div class="sub" style="text-align:center;margin-top:12px">全部答对，太棒了！</div>')
    + '</div>';
}

function renderExam(){
  if(!DB.EXAM || !DB.EXAM.cfg) DB.EXAM = normExam(DB.EXAM);
  renderExamOverview();
  renderExamSettings();
  const stage = document.getElementById("examStage"); if(!stage) return;
  const aux = document.getElementById("examAux");
  const ex = DB.EXAM;
  if(ex.current){
    if(aux) aux.style.display = "none";
    stage.innerHTML = renderExamQuestionHTML(ex.current);
    try { const cq = ex.current.questions[ex.current.pos]; const sk = ex.current.id + ":" + ex.current.pos; if(cq && (cq.type === "listen2zh" || cq.type === "dictation") && !examIsAnswered(ex.current, ex.current.pos) && S.examSpokeKey !== sk){ S.examSpokeKey = sk; speak(cq.k); } } catch(e) {}
    ensureExamTimer(); examTick();
  } else {
    if(aux) aux.style.display = "";
    stage.innerHTML = (ex.last && !S.examHome) ? renderExamResultHTML(ex.last) : renderExamHomeHTML();
    stopExamTimer();
  }
  renderExamWrongBook();
  renderExamHistory();
}

function removeWrongWord(u){
  if(DB.WRONG && DB.WRONG[u]){ delete DB.WRONG[u]; save(); renderExam(); toast("已移出错题本"); }
}

function clearWrongBook(){
  if(!wrongBookCount()){ toast("错题本已经是空的"); return; }
  if(typeof confirm === "function" && !confirm("清空错题本中的全部 " + wrongBookCount() + " 词？学习进度/复习计划不受影响。")) return;
  DB.WRONG = {}; save(); renderExam(); toast("错题本已清空");
}

function clearExamHistory(){
  if(!(DB.EXAM.history || []).length){ toast("还没有考试记录"); return; }
  if(typeof confirm === "function" && !confirm("清空全部考试记录？错题本与复习计划不受影响；上次成绩详情也会清除。")) return;
  DB.EXAM.history = []; DB.EXAM.last = null; save(); renderExam(); toast("考试记录已清空");
}


