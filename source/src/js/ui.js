/* ---------- UI / 学习界面（ui.js：今日计划、单词卡、拼写默写、快速自测、列表、设置、学习报告/主题） ---------- */

/* ---------- 今日计划 ---------- */

function renderToday(){

  const day = ensureToday(), goal = Math.max(1,+DB.cfg.daily||30);

  const done = todayNewDone(), due = dueItems().length;

  const learned = DATA.filter(d=>isLearned(uid(d))).length, master = DATA.filter(d=>isMastered(uid(d))).length;

  document.getElementById("stNew").textContent = done;

  document.getElementById("stGoal").textContent = goal;

  document.getElementById("stDue").textContent = due;

  document.getElementById("stStreak").textContent = streak();

  document.getElementById("stLearned").textContent = learned;

  document.getElementById("stMaster").textContent = master;

  document.getElementById("barNew").style.width = Math.min(100, done/goal*100)+"%";

  document.getElementById("barDue").style.width = Math.min(100, (day.reviewDone||0)/Math.max(1,(day.reviewDone||0)+due)*100)+"%";

  document.getElementById("barMaster").style.width = (master/DATA.length*100)+"%";

  const iv = intervals();

  document.getElementById("todayLadder").innerHTML = '<span class="sub">当前复习阶梯：</span>' + iv.map((m,i)=>'<span class="chip" style="cursor:default">'+(i+1)+'. '+fmtGap(m)+'</span>').join("");

  const days = [];

  for(let i=6;i>=0;i--){ const dt=new Date(); dt.setDate(dt.getDate()-i); const k=dayKey(dt), r=DB.DAY[k]||{newList:[],reviewDone:0};

    days.push({ label:(dt.getMonth()+1)+"/"+dt.getDate(), nw:(r.newList||[]).filter(u=>isLearned(u)).length, rv:r.reviewDone||0 }); }

  const mx = Math.max(1, ...days.map(d=>Math.max(d.nw,d.rv)));

  document.getElementById("weekChart").innerHTML = days.map(d =>

    '<div class="day"><div style="display:flex;align-items:flex-end;gap:3px;height:64px;width:100%;justify-content:center">'+

      '<div class="col" style="height:'+Math.max(3,d.nw/mx*56)+'px;background:var(--accent-soft)"><span>'+(d.nw||"")+'</span></div>'+

      '<div class="col" style="height:'+Math.max(3,d.rv/mx*56)+'px;background:var(--mid-soft)"><span>'+(d.rv||"")+'</span></div>'+

    '</div><div class="dt">'+d.label+'</div></div>').join("");

  const retest = excludedDueCount();

  document.getElementById("storageNote").textContent = "纯本地保存，无云服务；换设备请用右上角「导出记录 / 导入记录」迁移进度。连续打卡 " + streak() + " 天 · 已自测剔除 " + Object.keys(DB.X).length + " 词"

    + (retest ? " · 有 " + retest + " 词到期复测，可到「快速自测」重新确认" : "") + "。";
  renderStudyBookSel();

  renderExamOverview();

  renderTodayProgress();
}

function renderTodayProgress(){
  const day = ensureToday(), plan = (day.newList || []).map(u => byId.get(u)).filter(Boolean);
  const done = todayNewDone(), learnedToday = todayLearnedItems(), extra = Math.max(0, learnedToday.length - done);
  const reviewed = todayReviewedUids(), due = dueItems().length;
  const exams = (DB.EXAM.history || []).filter(h => h.date === todayKey());
  const dailyHist = exams.filter(h => h.mode === "daily"), reviewHist = exams.filter(h => h.mode === "review");
  const best = dailyHist.length ? Math.max.apply(null, dailyHist.map(h => +h.score || 0)) : null;
  const round = DB.EXAM.round && DB.EXAM.round.date === todayKey() ? DB.EXAM.round : null;
  const roundWrongN = round && round.mode === "review" ? (round.wrongUids || []).length : 0;
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
  set("todayProgressInfo", "今日新学 " + learnedToday.length + " 词（计划内 " + done + "/" + plan.length + (extra ? "，额外 " + extra : "") + "）· 已复习 " + reviewed.length + " 词 · 待复习 " + due + " 词 · 今日测试 " + exams.length + " 次");
  const body = document.getElementById("todayProgressBody"); if(!body) return;
  const row = (name, width, val, color) => '<div class="rep-row"><span class="name">' + esc(name) + '</span><div class="rep-track"><i style="width:' + Math.max(0, Math.min(100, width)) + '%' + (color ? ';background:' + color : '') + '"></i></div><span class="val" style="width:auto">' + esc(val) + '</span></div>';
  body.innerHTML =
    row("今日新学", plan.length ? done / plan.length * 100 : 0, "计划已学 " + done + "/" + plan.length + (extra ? " · 额外新学 " + extra + " 词" : "") + " · 合计今日新学 " + learnedToday.length + " 词") +
    row("今日复习", (reviewed.length + due) ? reviewed.length / (reviewed.length + due) * 100 : 0, "已复习 " + reviewed.length + " 词 · 待复习/待测试 " + due + " 词", "var(--mid)") +
    row("今日学习考试", best == null ? 0 : Math.max(0, Math.min(100, best)), "可考 " + dailyExamPool().length + " 词 · 已考 " + dailyHist.length + " 次" + (best == null ? "" : " · 最高 " + best + " 分"), "var(--good)") +
    row("复习词汇测试", reviewHist.length ? 100 : 0, "到期 " + reviewExamPool().length + " 词 · 已测 " + reviewHist.length + " 次" + (round && round.mode === "review" ? " · 本场错 " + roundWrongN + " 词" : "") + (roundWrongN ? "（可到学习台账复习本场错词）" : ""), "var(--accent-2)");
}



/* ---------- 单词卡 ---------- */

function memOf(d){
  const ov = (DB.MEM || {})[uid(d)];
  const root = (ov && typeof ov.root === "string") ? ov.root : (d.root || "");
  const mn = (ov && typeof ov.mn === "string") ? ov.mn : (d.mn || "");
  return { root, mn };
}

function memHTML(d){
  const m = memOf(d);
  let h = "";
  if ((DB.cfg.showRoot !== false) && m.root) h += "<div class='mem-block' data-mem='root'><b>词根记忆：</b>" + esc(m.root) + "</div>";
  if ((DB.cfg.showMn !== false) && m.mn) h += "<div class='mem-block' data-mem='mn'><b>联想记忆：</b>" + esc(m.mn) + "</div>";
  return h;
}

function setCardMemory(d, root, mn){
  root = String(root || "").trim(); mn = String(mn || "").trim();
  DB.MEM = DB.MEM || {};
  if (d.t === "c"){
    for (const dk of (DB.DECKS || [])){
      for (const it of (dk.items || [])){
        if ("c-" + dk.id + "-" + it.id === uid(d)){ it.root = root; it.mn = mn; }
      }
    }
    delete DB.MEM[uid(d)];
    save(); syncCustom(); renderDecks();
  } else {
    const bRoot = d.root || "", bMn = d.mn || "";
    if (root === bRoot && mn === bMn) delete DB.MEM[uid(d)];
    else DB.MEM[uid(d)] = { root, mn };
    save();
  }
  showFlash(); showList();
  return true;
}

function resetCardMemory(d){
  DB.MEM = DB.MEM || {};
  if (d.t === "c"){
    for (const dk of (DB.DECKS || [])){
      for (const it of (dk.items || [])){
        if ("c-" + dk.id + "-" + it.id === uid(d)){ it.root = ""; it.mn = ""; }
      }
    }
    delete DB.MEM[uid(d)];
    save(); syncCustom(); renderDecks();
  } else {
    delete DB.MEM[uid(d)];
    save();
  }
  showFlash(); showList();
}

function renderMemPanel(){
  const panel = document.getElementById("memPanel"); if (!panel) return;
  const items = scopeItems("flash"); const d = items.length ? items[S.flashPos] : null;
  if (!d){ panel.style.display = "none"; return; }
  const m = memOf(d);
  const r = document.getElementById("memRoot"), n = document.getElementById("memMn");
  if (r) r.value = m.root;
  if (n) n.value = m.mn;
  const hint = document.getElementById("memHint");
  if (hint){
    const hasBuiltin = !!(d.root || d.mn);
    const customTxt = d.t === "c" ? "自建卡组词条：保存会直接写入该卡组的记忆字段（导出随卡组带走）" : (hasBuiltin ? "内置卡：保存会写入你的个人覆盖，导出记录时一起备份" : "该卡暂无内置记忆：可手动填写或用 AI 生成");
    hint.textContent = "当前卡：" + d.k + "（" + customTxt + "）。词根记忆、联想记忆可分别填写/留空，显示开关在卡片上方与设置页。";
  }
  const cfg = DB.cfg || {};
  const sr = document.getElementById("showRoot"), sm = document.getElementById("showMn");
  const tr = document.getElementById("setRoot"), tm = document.getElementById("setMn");
  if (sr) sr.checked = cfg.showRoot !== false;
  if (sm) sm.checked = cfg.showMn !== false;
  if (tr) tr.checked = cfg.showRoot !== false;
  if (tm) tm.checked = cfg.showMn !== false;
}

function toggleMemPanel(){
  const panel = document.getElementById("memPanel"); if (!panel) return;
  panel.style.display = panel.style.display === "none" ? "" : "none";
  if (panel.style.display !== "none"){ renderMemPanel(); const st = document.getElementById("memStatus"); if (st) st.textContent = "可手动修改，或点「AI 生成」用已配置的接口生成（需先在 AI 助手填好接口与 Key）"; }
}

function saveMemPanel(){
  const items = scopeItems("flash"); if (!items.length) return;
  const d = items[S.flashPos];
  const root = (document.getElementById("memRoot") || {}).value || "";
  const mn = (document.getElementById("memMn") || {}).value || "";
  setCardMemory(d, root, mn);
  const st = document.getElementById("memStatus"); if (st) st.textContent = "已保存当前卡的词根记忆 / 联想记忆";
  toast("记忆法已保存");
}

function clearMemPanel(){
  const items = scopeItems("flash"); if (!items.length) return;
  const d = items[S.flashPos];
  if (!confirm("恢复默认 / 清空当前卡的词根记忆与联想记忆？")) return;
  resetCardMemory(d);
  const st = document.getElementById("memStatus"); if (st) st.textContent = "已恢复默认 / 清空";
  toast(d.t === "c" ? "已清空该词条的记忆字段" : "已恢复内置记忆");
}

function parseAIMem(txt){
  const t = String(txt || "");
  const r = /词根(?:记忆)?\s*[:：]\s*([^\n]+)/.exec(t);
  const m = /联想(?:记忆)?\s*[:：]\s*([^\n]+)/.exec(t);
  return { root: r ? r[1].trim() : "", mn: m ? m[1].trim() : "" };
}

async function aiGenMemory(){
  const items = scopeItems("flash"); if (!items.length) return;
  const d = items[S.flashPos];
  const st = document.getElementById("memStatus");
  if (st) st.textContent = "AI 生成中…";
  const btn = document.getElementById("memAIBtn"); if (btn) btn.disabled = true;
  try {
    const prompt = "请为这个英语词条写「词根记忆」和「联想记忆」。\n词条：" + d.k + "\n释义：" + d.m + (d.m2 ? "；" + d.m2 : "") + "\n要求：词根记忆用中文拆解词根/词缀并标注含义（若确实不可拆分，写“基础词，不可拆分”）；联想记忆用中文谐音、画面或拆词联想，40 字内，不要改变词义。\n只输出两行：\n词根：...\n联想：...";
    const out = await callAI(prompt, "你是英语词汇老师，只输出两行指定格式，不要解释。");
    const p = parseAIMem(out);
    if (p.root || p.mn){
      if (document.getElementById("memRoot")) document.getElementById("memRoot").value = p.root || "";
      if (document.getElementById("memMn")) document.getElementById("memMn").value = p.mn || "";
      if (st) st.textContent = "AI 已生成，确认后点「保存记忆」";
    } else if (st) st.textContent = "未解析到词根/联想内容，请重试或手动填写";
  } catch(e) {
    if (st) st.textContent = "生成失败：" + (e && e.message ? e.message : e);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function flashDetailHTML(d){
  let h = "";
  if (d.t==="s") h = "<b>结构拆解：</b>"+esc(d.n)+"<br><b>重点词/短语：</b>"+esc(d.x);
  else if (d.t==="w"){
    if (DB.cfg.showIPA && d.p) h += "<b>音标：</b>"+esc(d.p)+"<br>";
    if (d.alt) h += "<b>其他拼写：</b>"+esc(d.alt)+"<br>";
    if (DB.cfg.showEx && d.ex) h += "<b>真题/语料例句：</b><div class='ex-en'>"+esc(d.ex)+"</div>"+(d.exm?"<div class='ex-cn'>"+esc(d.exm)+"</div>":"")+(d.exs?"<div class='ex-src'>来源："+esc(d.exs)+"</div>":"");
  } else {
    if (d.n) h = "<b>用法说明：</b>"+esc(d.n);
    if (DB.cfg.showEx && d.ex) h += (h?"<br>":"")+"<b>真题/语料例句：</b><div class='ex-en'>"+esc(d.ex)+"</div>"+(d.exm?"<div class='ex-cn'>"+esc(d.exm)+"</div>":"");
  }
  h += memHTML(d);
  return h;
}

function updateBlankNote(){

  const blank = DB.cfg.cardMode === "blank";

  const items = scopeItems("flash");

  const d = items.length ? items[S.flashPos] : null;

  const be = document.getElementById("blankNote"), sub = document.getElementById("flashSub");

  document.getElementById("noteToggleBtn").style.display = blank && d ? "" : "none";

  document.getElementById("noteToggleBtn").textContent = S.blankNote ? "隐藏注释" : "显示注释";

  document.getElementById("noteToggleBtn").classList.toggle("active", S.blankNote);

  if (blank && d){

    be.innerHTML = (DB.cfg.showIPA && d.p ? '<span class="ipa">'+esc(d.p)+'</span>' : '') + esc(d.m) + (d.m2 ? '<div class="meaning-extra">补充释义：'+esc(d.m2)+'</div>' : '');

    be.style.display = S.blankNote ? "" : "none";

    sub.style.display = (S.revealed && sub.innerHTML) ? "" : "none";

  } else {

    be.style.display = "none";

  }

  document.getElementById("revealBtn").style.display = (blank && d && !S.revealed) ? "" : "none";

}

function showFlash(){

  const items = scopeItems("flash");

  document.getElementById("flashScopeInfo").textContent = "当前范围 " + items.length + " 条";

  if (!items.length){

    S.flashUid = null;

    renderFlashLearned();

    document.getElementById("flashFront").style.display="none";

    document.getElementById("flashBack").style.display="none";

    document.getElementById("flashMeta").textContent = "";

    document.getElementById("flashHint").textContent = "当前范围暂无条目，可切换上方范围或完成今日新词后再来复习";

    document.getElementById("ratePreview").textContent = "";

    document.getElementById("revealBtn").style.display="none";

    document.getElementById("noteToggleBtn").style.display="none";

    document.getElementById("blankNote").style.display="none";

    return;

  }

  S.flashPos = ((S.flashPos % items.length)+items.length)%items.length;

  const d = items[S.flashPos], u = uid(d), st = stateOf(u);

  S.flashUid = u;

  S.flipped = false; S.revealed = false; S.blankNote = false;

  const blank = DB.cfg.cardMode === "blank";

  document.getElementById("flashCard").classList.toggle("blank", blank);

  document.getElementById("flashFront").style.display="";

  document.getElementById("flashBack").style.display="none";

  let meta = '<span class="badge">'+(d.t==="w"?"大纲词":d.t==="p"?"短语":"长难句")+'</span>';

  if(d.t==="w") meta += '词序 #'+esc(d.i)+' · '+esc(d.q)+ (d.core?'<span class="tag core">真题核心</span>':'') + (d.ac?'<span class="tag ac">学术</span>':'');

  else meta += esc(d.c) + ' · 第 '+esc(d.i)+' 条';

  if(st) meta += '<span class="tag '+(isMastered(u)?"":"due")+'">'+(isMastered(u)?"已掌握":"复习中")+' · 下次 '+new Date(st.r).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+'</span>' + (isLeech(u) ? '<span class="tag leech">难词</span>' : '');

  else meta += '<span class="tag">未学</span>';

  document.getElementById("flashMeta").innerHTML = meta;

  const hw = document.getElementById("flashWord");

  hw.textContent = d.k; hw.className = "headword"+(d.t==="s"?" sentence":"");

  document.getElementById("flashPos").textContent = blank ? "" : ((DB.cfg.showIPA && d.p ? d.p+"  " : "") + (d.t==="w" ? d.c : ""));

  const bm = document.getElementById("flashMeaning");

  bm.textContent = d.m; bm.className = "back-meaning"+(d.t==="s"?" sentence":"");

  bm.style.display = blank ? "none" : "";

  const bme = document.getElementById("flashMeaningExtra");

  bme.textContent = d.m2 ? "补充释义："+d.m2 : "";

  bme.style.display = (blank || !d.m2) ? "none" : "";

  document.getElementById("blankPrompt").style.display = "none";

  const sub = document.getElementById("flashSub");

  sub.innerHTML = flashDetailHTML(d);

  sub.style.display = blank ? "none" : (sub.innerHTML ? "" : "none");

  document.getElementById("flashHint").textContent = blank ? "" : "点击卡片或空格翻面看释义 · 按 1/2/3/4 评级";

  updateBlankNote();

  renderMemPanel();

  previewRates(u);

  if (DB.cfg.autoSpeak && d.t!=="s") speak(d.k);

  renderFlashLearned();

}

function renderFlashLearned(){

  const list = document.getElementById("flashLearnedList"); if(!list) return;

  const items = todayLearnedItems().slice().sort((a,b) => {

    const sa = stateOf(uid(a)) || {}, sb = stateOf(uid(b)) || {};

    return (sb.l || sb.first || 0) - (sa.l || sa.first || 0);

  });

  const day = ensureToday(), planDone = todayNewDone(), planAll = (day.newList || []).length;

  const extra = Math.max(0, items.length - planDone);

  const info = document.getElementById("flashLearnedInfo");

  const btn = document.getElementById("flashLearnedExamBtn");

  if(info) info.textContent = items.length ? ("已学 " + items.length + " 词（计划内 " + planDone + "/" + planAll + (extra ? " · 额外 " + extra : "") + "）；今日学习考试从此清单打乱抽题") : "还没有已学新词；开始背诵并评级后，这里会列出已学词";

  if(btn){ btn.textContent = items.length ? ("今日学习考试（" + items.length + "）") : "今日学习考试"; }

  if(!items.length){ list.innerHTML = '<div class="sub">还没有已学新词。开始背诵并在单词卡评级后，这里会实时列出已学词；今日学习考试只从这份「已学习」清单打乱抽题。</div>'; return; }

  list.innerHTML = items.map(d => {

    const st = stateOf(uid(d)) || {};

    const tag = isMastered(uid(d)) ? "已掌握" : (isLeech(uid(d)) ? "难词" : "已学");

    return '<button type="button" class="learned-chip" data-uid="' + esc(uid(d)) + '" title="' + esc((d.m || "").replace(/"/g, "'")) + '"><span>' + esc(d.k) + '</span><small>' + esc((d.m || "").slice(0, 16)) + ' · ' + tag + '</small></button>';

  }).join("");

}

function previewRates(u){

  const st = stateOf(u);

  const step = st ? st.s : -1;

  const gap = r => fmtGap(calcNext(step, r, easeOf(st), st ? st.gap : 0).gap);

  document.getElementById("ratePreview").textContent = "下次复习：忘记 "+gap("again")+" · 模糊 "+gap("hard")+" · 记住 "+gap("good")+" · 简单 "+gap("easy");

}

function flip(){

  if(!scopeItems("flash").length) return;

  if (DB.cfg.cardMode === "blank"){

    S.blankNote = !S.blankNote;

    updateBlankNote();

    return;

  }

  S.flipped = !S.flipped; S.revealed = false;

  document.getElementById("flashFront").style.display = S.flipped ? "none" : "";

  document.getElementById("flashBack").style.display = S.flipped ? "" : "none";

  const sub = document.getElementById("flashSub");

  sub.style.display = sub.innerHTML ? "" : "none";

  if (S.flipped) document.getElementById("flashHint").textContent = "按 1/2/3/4 安排下次复习";

}

function revealAnswer(){

  if (DB.cfg.cardMode !== "blank") return;

  S.revealed = true; S.blankNote = true;

  updateBlankNote();

}

function rateFlash(r){

  const items = scopeItems("flash"); if(!items.length) return;

  const d = items[S.flashPos];

  if (DB.cfg.cardMode==="blank" && !S.blankNote && !S.revealed && r!=="again") { toast("先点卡片显示注释或点「显示答案」核对"); return; }

  const gap = reviewOnce(d, r, "flash");

  toast("已安排 " + fmtGap(gap) + " 后复习");

  S.flashPos++; showFlash();

}



/* ---------- 拼写默写 ---------- */

function getQuizItems(){

  const key = S.qscope + "|" + DB.cfg.quizOrder;

  if (S.quizList && S.quizKey === key) return S.quizList;

  S.quizKey = key;

  let arr = scopeItems("quiz");

  if (DB.cfg.quizOrder === "random") arr = shuffle(arr);

  S.quizList = arr;

  return arr;

}

function showQuiz(reset){

  const items = getQuizItems();

  if (reset) S.quizPos = 0;

  document.getElementById("quizScopeInfo").textContent = "当前范围 " + items.length + " 条";

  document.getElementById("quizReshuffle").style.display = DB.cfg.quizOrder === "random" ? "" : "none";

  document.querySelectorAll("#quizOrder button").forEach(b=>b.classList.toggle("active",b.dataset.order===DB.cfg.quizOrder));

  document.querySelectorAll("#quizDir button").forEach(b=>b.classList.toggle("active",b.dataset.dir===DB.cfg.quizDir));

  const cn = DB.cfg.quizDir === "cn";

  if(!items.length){

    document.getElementById("quizMeta").textContent="";

    document.getElementById("quizPrompt").textContent="当前范围暂无条目";

    document.getElementById("quizInput").disabled=true;

    document.getElementById("cnJudge").style.display="none";

    return;

  }

  S.quizPos = ((S.quizPos%items.length)+items.length)%items.length;

  const d = items[S.quizPos]; S.quizChecked=false;

  const orderTag = DB.cfg.quizOrder==="random" ? "打乱顺序" : "背诵顺序";

  document.getElementById("quizMeta").textContent = (d.t==="w"?"词序 #"+d.i+" · ":"")+d.c+" · "+(cn?"看英文写注释":"看中文写英文")+" · "+orderTag+" · 第 "+(S.quizPos+1)+" / "+items.length+" 条";

  document.getElementById("quizPrompt").textContent = cn ? (d.k + (DB.cfg.showIPA && d.p ? "  "+d.p : "")) : (d.m + (d.m2 ? "；" + d.m2 : ""));

  if (cn && DB.cfg.autoSpeak && d.t!=="s") speak(d.k);

  const inp = document.getElementById("quizInput");

  inp.value=""; inp.disabled=false;

  inp.placeholder = cn ? "写出中文释义，提交后对照参考答案自评" : "输入对应的英文单词或短语";

  document.getElementById("quizFeedback").textContent="";

  document.getElementById("quizFeedback").className="quiz-feedback";

  document.getElementById("quizAnswer").textContent="";

  document.getElementById("cnJudge").style.display="none";

  inp.focus();

}

function checkQuiz(reveal){

  const items = getQuizItems(); if(!items.length || S.quizChecked) return;

  const d = items[S.quizPos];

  const fb = document.getElementById("quizFeedback");

  S.quizChecked = true;

  if (DB.cfg.quizDir === "cn"){

    document.getElementById("quizAnswer").textContent = "参考答案：" + d.m + (d.m2 ? "；" + d.m2 : "") + (d.t==="s" ? ("　结构：" + d.n) : "");

    fb.className = "quiz-feedback";

    fb.textContent = reveal ? "参考答案已显示，请对照自评" : "请对照上方参考答案，点击「写对了」或「不一致」";

    document.getElementById("cnJudge").style.display = "";

    return;

  }

  const v = document.getElementById("quizInput").value.trim().toLowerCase().replace(/\s+/g," ");

  const ok = !reveal && v === d.k.toLowerCase().replace(/\s+/g," ");

  fb.className = "quiz-feedback " + (ok?"ok":"no");

  fb.textContent = ok ? "正确！" : (reveal ? "参考答案：" : "拼写有误，正确答案：");

  document.getElementById("quizAnswer").textContent = d.k + (d.t==="w" && DB.cfg.showIPA && d.p ? "  "+d.p : "");

  const gap = reviewOnce(d, ok ? "good" : "again", "quiz");

  toast(ok ? "已安排 "+fmtGap(gap)+" 后复习" : "已加入遗忘曲线首步，稍后重练");

  if(ok && DB.cfg.autoSpeak) speak(d.k);

}

function judgeCn(ok){

  const items = getQuizItems(); if(!items.length) return;

  const d = items[S.quizPos];

  const gap = reviewOnce(d, ok ? "good" : "again", "quiz");

  toast(ok ? "已安排 "+fmtGap(gap)+" 后复习" : "已加入遗忘曲线首步，稍后重练");

  S.quizPos++; showQuiz(false);

}



/* ---------- 快速自测筛词 ---------- */

/* 断点续测 + 批量剔除/恢复（v1.0.4） */
function finishTest(){
  S.testFinished = true;
  if(!DB.TEST || !Array.isArray(DB.TEST.history)) DB.TEST = {history:[]};
  DB.TEST.history.push({ date:todayKey(), scope:S.tscope, total:S.testStats.done, know:S.testStats.know, unknown:S.testStats.unknown });
  DB.TEST.history = DB.TEST.history.slice(-30);
  DB.TEST.session = null;
  save();
}
function saveTestSession(){
  if(!DB.TEST || typeof DB.TEST !== "object") DB.TEST = {history:[]};
  if(S.testQueue.length && !S.testFinished && S.testPos < S.testQueue.length){
    DB.TEST.session = { scope:S.tscope, queue:S.testQueue.slice(), pos:S.testPos, stats:Object.assign({}, S.testStats), shuffled:!!S.testShuffled, updated:Date.now() };
  } else {
    DB.TEST.session = null;
  }
  save();
}
function loadTestSession(){
  const s = DB.TEST && DB.TEST.session;
  if(!s || !Array.isArray(s.queue) || !(s.pos >= 0) || s.pos >= s.queue.length) return false;
  const q = s.queue.filter(u => byId.has(u));
  if(!q.length) return false;
  S.tscope = s.scope || "active";
  S.testQueue = q;
  S.testPos = Math.min(s.pos, q.length-1);
  S.testStats = Object.assign({done:0,know:0,unknown:0}, s.stats || {});
  S.testShuffled = !!s.shuffled;
  S.testFinished = false;
  return true;
}
function hasSavedSession(){
  const s = DB.TEST && DB.TEST.session;
  return !!(s && Array.isArray(s.queue) && s.pos >= 0 && s.pos < s.queue.length && s.queue.some(u => byId.has(u)));
}
function pauseTest(){
  if(S.testQueue.length && !S.testFinished){
    saveTestSession();
    const left = S.testQueue.length - S.testPos;
    switchView("today");
    toast("已保存自测进度：还剩 " + left + " 条，下次进入「快速自测」可继续");
  } else { switchView("today"); }
}
function bulkBaseWords(levels){
  const set = new Set(levels);
  return DATA.filter(d => d.t === "w" && set.has(String(d.ce || "").trim()));
}
function renderBulkInfo(){
  const a1 = bulkBaseWords(["A1"]).length, a2 = bulkBaseWords(["A2"]).length;
  const b1 = document.getElementById("bulkA1Btn"), b2 = document.getElementById("bulkA2Btn"), both = document.getElementById("bulkA1A2Btn");
  if(b1) b1.textContent = "A1（" + a1 + "）";
  if(b2) b2.textContent = "A2（" + a2 + "）";
  if(both) both.textContent = "A1+A2 基础词（" + (a1 + a2) + "）";
  const info = document.getElementById("bulkInfo");
  if(info) info.textContent = "当前已剔除 " + Object.keys(DB.X).length + " 词 · 仅影响未剔除的词";
}
function parseBulkWords(text){
  const rawParts = String(text || "").split(/[\n\r,，;；、]+/).map(s => s.trim()).filter(Boolean);
  const map = new Map();
  for(const d of DATA){ if(d.t === "c") continue; const k = String(d.k || "").trim().toLowerCase(); if(k && !map.has(k)) map.set(k, d); }
  const tokens = [];
  for(const p of rawParts){
    const pl = p.toLowerCase();
    if(map.has(pl)) tokens.push(pl); else tokens.push(...pl.split(/\s+/).filter(Boolean));
  }
  const matched = [], miss = [];
  for(const t of tokens){ if(map.has(t)) matched.push(map.get(t)); else if(!miss.includes(t)) miss.push(t); }
  return { matched, miss };
}
function afterBulkChange(){
  if(S.testQueue.length && !S.testFinished && S.tscope !== "excludedAll" && S.tscope !== "excludedDue"){
    const head = S.testQueue.slice(0, S.testPos);
    const tail = S.testQueue.slice(S.testPos).filter(u => !DB.X[u]);
    S.testQueue = head.concat(tail);
    if(S.testPos >= S.testQueue.length) finishTest();
    else saveTestSession();
  }
  save();
  renderToday(); renderSettings(); showFlash(); showQuiz(false); showList(); renderTest();
}
function bulkApply(mode, list, label){
  const moved = [];
  for(const d of list){
    const u = uid(d), prev = DB.X[u] || null;
    if(mode === "exclude"){
      if(prev) continue;
      DB.X[u] = { t:Date.now(), round:1 };
      moved.push({ u, before:null });
    } else {
      if(!prev) continue;
      delete DB.X[u];
      moved.push({ u, before:prev });
    }
  }
  const st = document.getElementById("bulkStatus");
  if(!moved.length){
    if(st) st.textContent = mode === "exclude" ? "这些词都已在剔除清单里，没有新增" : "这些词都不在剔除清单里";
    toast(mode === "exclude" ? "没有新增可剔除的词" : "没有可恢复的词");
    return;
  }
  S.bulkUndo = { mode, moved, label:label || "" };
  const undoBtn = document.getElementById("bulkUndoBtn"); if(undoBtn) undoBtn.style.display = "";
  if(st) st.textContent = (mode === "exclude" ? "已剔除 " : "已恢复 ") + moved.length + " 词" + (label ? "（" + label + "）" : "") + (mode === "exclude" ? "，可在上方撤销" : "");
  afterBulkChange();
  toast((mode === "exclude" ? "已剔除 " : "已恢复 ") + moved.length + " 词");
}
function bulkLevels(levels){
  const list = bulkBaseWords(levels).filter(d => !DB.X[uid(d)]);
  if(!list.length){ toast("该等级的词已全部在剔除清单中"); return; }
  if(!confirm("将 " + levels.join("+") + " 共 " + list.length + " 个未剔除的词标为「已会」并移出背诵，确定？（可随时点「撤销上次批量操作」恢复）")) return;
  bulkApply("exclude", list, levels.join("+"));
}
function bulkFromText(mode){
  const ta = document.getElementById("bulkWords");
  const { matched, miss } = parseBulkWords(ta ? ta.value : "");
  const st = document.getElementById("bulkStatus");
  if(!matched.length){
    if(st) st.textContent = "没有匹配到词条" + (miss.length ? "（未匹配：" + miss.slice(0,6).join("、") + (miss.length>6?" 等":"") + "）" : "");
    toast("没有匹配到词条");
    return;
  }
  const note = "匹配 " + matched.length + " 条" + (miss.length ? "，未匹配 " + miss.length + " 条（" + miss.slice(0,6).join("、") + (miss.length>6?" 等":"") + "）" : "");
  if(mode === "exclude"){
    if(!confirm("将 " + matched.length + " 条标为「已会」并移出背诵？" + note)) return;
  } else {
    if(!confirm("从剔除清单中恢复 " + matched.length + " 条？" + note)) return;
  }
  bulkApply(mode, matched, mode === "exclude" ? "粘贴批量" : "粘贴恢复");
  if(st && miss.length) st.textContent += "｜未匹配：" + miss.slice(0,6).join("、") + (miss.length>6?" 等":"");
}
function undoBulk(){
  if(!S.bulkUndo){ toast("没有可撤销的批量操作"); return; }
  const { moved } = S.bulkUndo;
  for(const m of moved){ if(m.before) DB.X[m.u] = m.before; else delete DB.X[m.u]; }
  S.bulkUndo = null;
  const undoBtn = document.getElementById("bulkUndoBtn"); if(undoBtn) undoBtn.style.display = "none";
  const st = document.getElementById("bulkStatus"); if(st) st.textContent = "已撤销上一次批量操作";
  afterBulkChange();
  toast("已撤销");
}

function testPool(){

  const t = S.tscope;

  if (t === "deck") return DATA.filter(d => d.t==="c" && d.deck === ensureActiveDeck());

  if (t === "high") return DATA.filter(d => d.t==="w" && d.i<=2444);

  if (t === "active") return DATA.filter(d => d.t==="w" && !isExcluded(uid(d)));

  if (t === "excludedDue") return Object.keys(DB.X).filter(excludedDue).map(u=>byId.get(u)).filter(Boolean);

  if (t === "excludedAll") return Object.keys(DB.X).map(u=>byId.get(u)).filter(Boolean);

  return DATA.filter(d => d.t==="w");

}

function testStatsText(){

  const st = S.testStats, rate = st.done ? Math.round(st.know/st.done*100) : 0;

  return "本轮已测 " + st.done + " · 认识 " + st.know + " · 不认识 " + st.unknown + " · 认识率 " + rate + "%　|　已剔除 " + Object.keys(DB.X).length + " 词（生效中 " + excludedActiveCount() + "，到期复测 " + excludedDueCount() + "）";

}

function startTest(scope){
  if (scope) S.tscope = scope;
  let q = testPool().map(uid);
  if (S.testShuffled) q = shuffle(q);
  S.testQueue = q; S.testPos = 0;
  S.testStats = {done:0,know:0,unknown:0}; S.testFinished = false;
  const undoBtn = document.getElementById("bulkUndoBtn"); if(undoBtn) undoBtn.style.display = "none";
  saveTestSession();
  renderTest();
}

function renderTest(){
  if(!S.testQueue.length && !S.testFinished && loadTestSession()){ /* 已恢复上次进度 */ }
  document.getElementById("testStats").textContent = testStatsText();
  document.querySelectorAll("[data-tscope]").forEach(b=>b.classList.toggle("active",b.dataset.tscope===S.tscope));
  document.getElementById("testShuffleBtn").classList.toggle("active",S.testShuffled);
  const q = S.testQueue, total = q.length, active = !S.testFinished && total > 0;
  const card = document.getElementById("testCard"), box = document.getElementById("testContent");
  box.className = "";
  const resumeBtn = document.getElementById("testResumeBtn");
  if(resumeBtn) resumeBtn.style.display = (!active && hasSavedSession()) ? "" : "none";
  const pauseBtn = document.getElementById("testPauseBtn");
  const knowBtn = document.getElementById("testKnowBtn"), unknownBtn = document.getElementById("testUnknownBtn"), skipBtn = document.getElementById("testSkipBtn");
  if(knowBtn) knowBtn.style.display = active ? "" : "none";
  if(unknownBtn) unknownBtn.style.display = active ? "" : "none";
  if(skipBtn) skipBtn.style.display = active ? "" : "none";
  if(pauseBtn) pauseBtn.style.display = active ? "" : "none";
  renderBulkInfo();
  if (!active){
    const st = S.testStats, rate = st.done ? Math.round(st.know/st.done*100) : 0;
    if(S.testFinished){
      box.innerHTML = '<div class="sub" style="margin-bottom:10px">本轮自测完成</div><div class="headword">认识率 ' + rate + '%</div>'
        + '<div class="test-summary" style="margin-top:18px;color:var(--muted)">共测 ' + st.done + ' 词 · 认识（已移出背诵）' + st.know + ' 词 · 不认识（保留/回到背诵）' + st.unknown + ' 词'
        + '<br>当前累计剔除 ' + Object.keys(DB.X).length + ' 词，到期复测 ' + excludedDueCount() + ' 词</div>';
      document.getElementById("testMeta").textContent = "";
      document.getElementById("testHint").textContent = "可切换上方范围继续自测，或点「开始自测」重新测一遍";
    } else {
      box.innerHTML = '<div class="sub" style="line-height:1.9">选择上方「自测范围」后点 <b>开始自测</b>。<br>已会的基础词可在下方「批量剔除」一键移出；自测进度会自动保存，随时可「保存并退出」，下次回来继续。</div>';
      document.getElementById("testMeta").textContent = "";
      document.getElementById("testHint").textContent = "";
    }
    return;
  }
  let u = q[S.testPos], d = byId.get(u);
  while(!d && S.testPos < q.length - 1){ S.testPos++; u = q[S.testPos]; d = byId.get(u); }
  if(!d){ S.testPos = q.length; finishTest(); renderTest(); return; }
  const rec = DB.X[u];
  let meta = '<span class="badge">'+(d.t==="w"?"大纲词":d.t==="c"?"自建词卡":"词条")+'</span>'+(d.t==="c"?(esc(d.c)+" · 自建卡组"):('词序 #'+esc(d.i)+' · '+esc(d.q||d.c)))
    + (d.core?'<span class="tag core">真题核心</span>':'')
    + (rec ? '<span class="tag '+(excludedDue(u)?'due':'')+'">'+(excludedDue(u)?'已到期复测':'已剔除 · '+new Date(rec.t).toLocaleDateString("zh-CN")+'复测')+'</span>' : '<span class="tag">背诵中</span>');
  document.getElementById("testMeta").innerHTML = meta;
  box.innerHTML = '<div class="test-word">'+esc(d.k)+'</div>' + (DB.cfg.showIPA && d.p ? '<div class="pos">'+esc(d.p)+'</div>' : '');
  document.getElementById("testHint").textContent = "第 " + (S.testPos+1) + " / " + total + " 条 · 认识即移出背诵，不认识立即回到复习队列 · 进度自动保存";
}

function judgeTest(know, skip){
  if (S.testFinished || !S.testQueue.length) return;
  const u = S.testQueue[S.testPos];
  if (know){
    const prev = DB.X[u];
    DB.X[u] = { t:Date.now(), round:(prev?prev.round:0)+1 };
    S.testStats.know++;
  } else if (!skip){
    if (DB.X[u]) delete DB.X[u];
    const prev = stateOf(u);
    DB.S[u] = { s:-1, r:Date.now(), n:(prev?prev.n:0)+1, l:Date.now(), h:"again" };
    S.testStats.unknown++;
  }
  S.testStats.done++;
  S.testPos++;
  if (S.testPos >= S.testQueue.length){
    finishTest();
    save();
    renderToday(); renderSettings(); showFlash(); showQuiz(false); showList();
  } else {
    saveTestSession();
  }
  renderTest();
}


/* ---------- 列表 ---------- */

function listItems(){

  const q = S.search.trim().toLowerCase();

  return scopeItems("flash").filter(d => !q || d.k.toLowerCase().includes(q) || d.m.includes(q) || (d.m2||"").includes(q) || d.c.includes(q)

    || (d.p||"").toLowerCase().includes(q) || (d.ex||"").toLowerCase().includes(q) || (d.exs||"").includes(q) || (memOf(d).root||"").toLowerCase().includes(q) || (memOf(d).mn||"").toLowerCase().includes(q));

}

function showList(){

  const items = listItems(), ps = S.pageSize, pages = Math.max(1,Math.ceil(items.length/ps));

  S.page = Math.min(S.page, pages-1);

  document.getElementById("listCount").textContent = "共 "+items.length+" 条";

  document.getElementById("view-list").classList.toggle("hide-meaning", S.blur);

  const slice = items.slice(S.page*ps,(S.page+1)*ps);

  document.getElementById("listWrap").innerHTML = '<table><thead><tr><th>#</th><th>英文 / 音标</th><th>中文释义</th><th>复习状态</th><th>下次复习</th></tr></thead><tbody>'+

    slice.map(d=>{

      const u=uid(d), st=stateOf(u), cls=!st?"s-new":isMastered(u)?"s-master":"s-learn";

      const lbl=!st?"未学":isMastered(u)?"已掌握":"第"+st.s+"阶";

      const next=st?new Date(st.r).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}):"—";

      return '<tr><td class="cat">'+esc(d.i)+'</td><td class="en">'+esc(d.k)+(DB.cfg.showIPA&&d.p?'<div class="sub" style="font-weight:400">'+esc(d.p)+'</div>':'')+'</td><td class="mean-cell">'+esc(d.m)+(d.m2?'<div class="meaning-extra">'+esc(d.m2)+'</div>':'')+'</td><td class="cat"><span class="status-tag '+esc(cls)+'">'+esc(lbl)+'</span></td><td class="cat">'+esc(next)+'</td></tr>';

    }).join("")+'</tbody></table>';

  document.getElementById("pager").innerHTML = pages>1

    ? '<button class="chip" id="pPrev">上一页</button><span>第 '+(S.page+1)+' / '+pages+' 页</span><button class="chip" id="pNext">下一页</button>' : "";

  const p=document.getElementById("pPrev"), n=document.getElementById("pNext");

  if(p) p.addEventListener("click",()=>{S.page--;showList();});

  if(n) n.addEventListener("click",()=>{S.page++;showList();});

}



/* ---------- 设置 ---------- */

function renderSettings(){

  const cfg = DB.cfg;

  document.getElementById("goalSel").value = [10,20,30,50,100,200].includes(+cfg.daily) ? String(cfg.daily) : "custom";

  document.getElementById("goalCustom").style.display = document.getElementById("goalSel").value==="custom" ? "" : "none";

  document.getElementById("goalCustom").value = cfg.daily;

  document.getElementById("presetSel").value = cfg.preset;

  document.getElementById("stNew").textContent = todayNewDone();

  document.getElementById("stGoal").textContent = cfg.daily;

  document.getElementById("setDaily").value = cfg.daily;

  document.getElementById("setPreset").value = cfg.preset;

  document.getElementById("customRow").style.display = cfg.preset==="custom" ? "" : "none";

  document.getElementById("setCustom").value = cfg.custom;

  document.getElementById("setIPA").checked = !!cfg.showIPA;

  document.getElementById("setEx").checked = !!cfg.showEx;

  document.getElementById("setRoot").checked = cfg.showRoot !== false;

  document.getElementById("setMn").checked = cfg.showMn !== false;

  document.getElementById("setAutoSpeak").checked = !!cfg.autoSpeak;

  renderSpeechStatus();

  document.getElementById("setTheme").value = cfg.theme === "dark" ? "dark" : "light";

  const rsEl = document.getElementById("setReviewSort"); if(rsEl) rsEl.value = cfg.reviewSort === "leech" ? "leech" : "due";

  document.getElementById("retestSel").value = String(cfg.retestDays ?? 7);

  document.querySelectorAll("#quizOrder button").forEach(b=>b.classList.toggle("active",b.dataset.order===cfg.quizOrder));

  document.querySelectorAll("#quizDir button").forEach(b=>b.classList.toggle("active",b.dataset.dir===cfg.quizDir));

  document.querySelectorAll("#defaultMode button").forEach(b=>b.classList.toggle("active",b.dataset.mode===cfg.cardMode));

  document.querySelectorAll("#cardMode button").forEach(b=>b.classList.toggle("active",b.dataset.mode===cfg.cardMode));

  document.getElementById("showIPA").checked = !!cfg.showIPA;

  document.getElementById("showEx").checked = !!cfg.showEx;

  document.getElementById("showRoot").checked = cfg.showRoot !== false;

  document.getElementById("showMn").checked = cfg.showMn !== false;

  document.getElementById("flashSpeak").textContent = "朗读：" + (cfg.autoSpeak?"开":"关");

  document.getElementById("flashSpeak").classList.toggle("active", !!cfg.autoSpeak);

  document.getElementById("ladderPreview").innerHTML = intervals().map((m,i)=>'<span>'+(i+1)+'. '+fmtGap(m)+'</span>').join("");

  document.getElementById("dailyChips").innerHTML = [10,20,30,50,100,200].map(v=>'<button class="chip '+(+cfg.daily===v?'active':'')+'" data-d="'+v+'">'+v+'</button>').join("");

  document.querySelectorAll("#dailyChips .chip").forEach(b=>b.addEventListener("click",()=>{ setDaily(+b.dataset.d); }));

  const learned = DATA.filter(d=>isLearned(uid(d))).length;

  document.getElementById("archiveInfo").textContent = "档案："+DB.name+" · 已学 "+learned+" 条 · 自测剔除 "+Object.keys(DB.X).length+" 条 · 打卡 "+Object.keys(DB.DAY).length+" 天 · 保存方式：本机浏览器（无云服务）";

  const now = new Date(); now.setHours(0,0,0,0);

  const buckets = Array.from({length:7},()=>0);

  for(const u in DB.S){ if(isExcluded(u)) continue; const r=DB.S[u].r; const diff=Math.floor((r-now.getTime())/86400000); if(diff<7) buckets[Math.max(0,diff)]++; }

  const mx = Math.max(1,...buckets);

  document.getElementById("dueChart").innerHTML = buckets.map((v,i)=>{

    const dt=new Date(now); dt.setDate(dt.getDate()+i);

    return '<div class="day"><div class="col" style="height:'+Math.max(3,v/mx*64)+'px"><span>'+(v||"")+'</span></div><div class="dt">'+(i===0?"今日":(dt.getMonth()+1)+"/"+dt.getDate())+'</div></div>';

  }).join("");

}

function setDaily(n){

  DB.cfg.daily = Math.max(1, Math.min(1000, n||30));

  const day = ensureToday();

  if (day.newList.length < DB.cfg.daily){

    const have = new Set(day.newList);

    const more = DATA.filter(d=>d.t==="w"&&!isLearned(uid(d))&&!have.has(uid(d))).slice(0,DB.cfg.daily-day.newList.length);

    day.newList.push(...more.map(uid));

  } else day.newList = day.newList.slice(0, DB.cfg.daily);

  save(); renderSettings(); renderToday(); showFlash(); showQuiz(false);

  toast("每日新词量已设为 " + DB.cfg.daily + " 词");

}

function exportBackup(){

  const safe = Object.assign({}, DB, {

    AI: Object.assign({}, DB.AI, { apiKey:"", history:[] })


  });

  if("DONATE" in safe) delete safe.DONATE;

  const blob = new Blob([JSON.stringify({v:5, exportedAt:new Date().toISOString(), ...safe}, null, 2)], {type:"application/json;charset=utf-8"});

  const a = document.createElement("a"); a.href=URL.createObjectURL(blob);

  a.download = "背单词小助手_学习记录_"+todayKey()+".json"; a.click(); URL.revokeObjectURL(a.href);

  toast("学习记录文件已开始下载（API 密钥与 AI 对话历史已脱敏）");

}

function exportCSV(){

  const head = ["词序","英文","音标","中文释义","分类","学习状态","复习阶数","复习次数","下次复习","自测剔除","剔除/复测时间"];

  const rows = DATA.map(d=>{

    const u = uid(d), st = stateOf(u), x = DB.X[u];

    return [d.i, d.k, d.p||"", d.m, d.c, x?"已剔除":(!st?"未学":isMastered(u)?"已掌握":"复习中"),

      st?st.s:"", st?st.n:"", st?new Date(st.r).toLocaleString("zh-CN"):"",

      x?"是":"否", x?new Date(x.t).toLocaleString("zh-CN"):""].map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",");

  });

  const blob = new Blob(["\ufeff"+head.join(",")+"\n"+rows.join("\n")], {type:"text/csv;charset=utf-8"});

  const a = document.createElement("a"); a.href=URL.createObjectURL(blob);

  a.download = "背单词小助手_学习明细_"+todayKey()+".csv"; a.click(); URL.revokeObjectURL(a.href);

  toast("学习明细 CSV 已开始下载");

}

function importBackup(file){

  const reader = new FileReader();

  reader.onload = () => {

    try{

      const d = JSON.parse(reader.result);

      if(!d || typeof d!=="object" || !d.S || !d.cfg) throw new Error("invalid");

      if(!confirm("导入将覆盖当前设备的全部学习记录、自测剔除清单与设置，确认继续？")) return;

      DB = { cfg:Object.assign({...DEFAULT_CFG},d.cfg), S:d.S||{}, DAY:d.DAY||{}, X:d.X||{}, MEM:d.MEM||{}, TEST:d.TEST||{history:[]},

        AI:Object.assign({...DEFAULT_AI}, d.AI||{}, {apiKey:""}), DECKS:Array.isArray(d.DECKS)?d.DECKS:[],

        EXAM: normExam(d.EXAM), WRONG: (d.WRONG && typeof d.WRONG === "object") ? d.WRONG : {},
        LOG: Array.isArray(d.LOG) ? d.LOG.slice(-5000) : [],

        name:d.name||"我的词库" };

      S.testQueue=[]; S.testPos=0; S.testFinished=false; S.testStats={done:0,know:0,unknown:0}; S.bulkUndo=null; save(); syncCustom(); S.quizList=null; refreshAll(); toast("学习记录导入成功");

    }catch(e){ toast("导入失败：不是有效的记录文件"); }

  };

  reader.readAsText(file, "utf-8");

}



function refreshAll(){ applyTheme(); syncCustom(); ensureToday(); validateExamCurrent(); renderToday(); renderSettings(); showFlash(); showQuiz(false); showList(); renderTest(); renderAI(); renderDecks(); renderHub(); renderExam(); renderReport(); renderLedger(); }




/* ---------- 学习报告 / 主题 / AI 清理（v1.2.0） ---------- */

function applyTheme(){
  const dark = DB.cfg && DB.cfg.theme === "dark";
  try{
    if(document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    const meta = document.querySelector ? document.querySelector('meta[name="theme-color"]') : null;
    if(meta && meta.setAttribute) meta.setAttribute("content", dark ? "#0d1320" : "#3b5bdb");
  }catch(e){}
  const btn = document.getElementById("themeBtn"); if(btn) btn.textContent = dark ? "浅色模式" : "深色模式";
  const sel = document.getElementById("setTheme"); if(sel) sel.value = dark ? "dark" : "light";
}

function toggleTheme(){
  DB.cfg.theme = (DB.cfg.theme === "dark") ? "light" : "dark";
  save(); applyTheme(); renderSettings(); renderReport();
  toast(DB.cfg.theme === "dark" ? "已切换为深色模式" : "已切换为浅色模式");
}

function reportData(){
  const total = DATA.length;
  const learnedItems = DATA.filter(d => isLearned(uid(d)));
  const masteredItems = DATA.filter(d => isMastered(uid(d)));
  const learned = learnedItems.length, mastered = masteredItems.length;
  const days = Object.keys(DB.DAY || {}).filter(k => {
    const r = DB.DAY[k];
    return r && ((r.newList || []).some(u => isLearned(u)) || (r.reviewDone || 0) > 0);
  });
  const hist = Array.isArray(DB.EXAM && DB.EXAM.history) ? DB.EXAM.history : [];
  const examN = hist.length;
  const examAvg = examN ? Math.round(hist.reduce((s, h) => s + (+h.score || 0), 0) / examN) : null;
  const examBest = examN ? Math.max.apply(null, hist.map(h => +h.score || 0)) : null;
  const passCnt = hist.filter(h => h.pass).length;
  const passRate = examN ? Math.round(passCnt / examN * 100) : null;

  const now0 = new Date(); now0.setHours(0,0,0,0);

  const forecast = Array.from({length:7}, ()=>0);

  for(const u in (DB.S || {})){ if(isExcluded(u)) continue; const r = +(DB.S[u] && DB.S[u].r) || 0; const diff = Math.floor((r - now0.getTime()) / 86400000); if(diff < 7) forecast[Math.max(0, diff)]++; }

  const unlearned = Math.max(0, total - learned);

  const eta = unlearned ? Math.ceil(unlearned / Math.max(1, +DB.cfg.daily || 30)) : 0;

  const leechCount = Object.keys(DB.S || {}).filter(u => isLearned(u) && !isExcluded(u) && isLeech(u)).length;

  return { total, learned, mastered, days, hist, examN, examAvg, examBest, passRate, forecast, eta, unlearned, leechCount };
}

function renderReport(){
  const d = reportData();
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
  set("repTotal", d.total);
  set("repLearned", d.learned);
  set("repMaster", d.mastered);
  const rate = d.learned ? Math.round(d.mastered / d.learned * 100) : 0;
  set("repMasterRate", rate + "%");
  set("repStreak", streak());
  set("repDays", d.days.length);
  const lb = document.getElementById("repLearnedBar"); if(lb) lb.style.width = (d.total ? d.learned / d.total * 100 : 0) + "%";
  const mb = document.getElementById("repMasterBar"); if(mb) mb.style.width = (d.learned ? d.mastered / d.learned * 100 : 0) + "%";
  set("repExamCount", d.examN);
  set("repExamAvg", d.examAvg == null ? "-" : d.examAvg + " 分");
  set("repExamInfo", d.examN ? "共 " + d.examN + " 次 · 平均 " + d.examAvg + " 分 · 最高 " + d.examBest + " 分 · 通过率 " + d.passRate + "%" : "还没有考试记录");

  // 30-day heatmap
  let sumNew = 0, sumRev = 0, activeDays = 0;
  const cells = [];
  for(let i = 29; i >= 0; i--){
    const dt = new Date(); dt.setDate(dt.getDate() - i);
    const k = dayKey(dt), r = (DB.DAY || {})[k] || {};
    const nw = (r.newList || []).filter(u => isLearned(u)).length;
    const rv = +r.reviewDone || 0;
    const tot = nw + rv;
    sumNew += nw; sumRev += rv; if(tot > 0) activeDays++;
    const lvl = tot === 0 ? 0 : (tot <= 3 ? 1 : (tot <= 8 ? 2 : (tot <= 15 ? 3 : 4)));
    const bg = lvl ? "background:rgba(91,123,255," + (0.14 + lvl * 0.13).toFixed(2) + ")" : "";
    const label = (dt.getMonth() + 1) + "/" + dt.getDate();
    cells.push('<div class="heat-cell" ' + (bg ? 'style="' + bg + '"' : '') + ' title="' + esc(k + "：新学 " + nw + " · 复习 " + rv) + '"><b>' + esc(label) + '</b>' + (tot || "·") + '</div>');
  }
  const act = document.getElementById("repActivity"); if(act) act.innerHTML = cells.join("");
  set("repActivityInfo", "近 30 天累计新学 " + sumNew + " 词 · 复习 " + sumRev + " 次 · 活跃 " + activeDays + " 天（只统计本机数据）");

  // 7-day review forecast
  const fcEl = document.getElementById("repForecast");
  if(fcEl){
    const mx = Math.max(1, ...d.forecast);
    const nowF = new Date(); nowF.setHours(0,0,0,0);
    fcEl.innerHTML = d.forecast.map((v,i)=>{
      const dt = new Date(nowF); dt.setDate(dt.getDate() + i);
      return '<div class="day"><div class="col" style="height:' + Math.max(3, v / mx * 64) + 'px"><span>' + (v || "") + '</span></div><div class="dt">' + (i === 0 ? "今日" : (dt.getMonth()+1) + "/" + dt.getDate()) + '</div></div>';
    }).join("");
  }
  set("repForecastInfo", "按每日 " + Math.max(1, +DB.cfg.daily || 30) + " 个新词，学完剩余 " + d.unlearned + " 词约需 " + d.eta + " 天 · 当前难词 " + d.leechCount + " 个");

  // mastery distribution
  const notLearned = Math.max(0, d.total - d.learned);
  const learning = Math.max(0, d.learned - d.mastered);
  const pct = n => d.total ? (n / d.total * 100) : 0;
  const pctText = n => { const p = pct(n); return (p > 0 && p < 1) ? "<1" : String(Math.round(p)); };
  const dist = document.getElementById("repMasterDist");
  if(dist){
    dist.innerHTML = '<div class="rep-dist-bar"><i style="width:' + pct(notLearned) + '%;background:var(--surface-2)" title="未学"></i><i style="width:' + pct(learning) + '%;background:var(--mid)" title="学习中"></i><i style="width:' + pct(d.mastered) + '%;background:var(--good)" title="已掌握"></i></div>'
      + '<div class="rep-legend"><span><i class="rep-dot" style="background:var(--surface-2);border:1px solid var(--line)"></i>未学 ' + notLearned + '（' + pctText(notLearned) + '%）</span><span><i class="rep-dot" style="background:var(--mid)"></i>学习中 ' + learning + '（' + pctText(learning) + '%）</span><span><i class="rep-dot" style="background:var(--good)"></i>已掌握 ' + d.mastered + '（' + pctText(d.mastered) + '%）</span></div>'
      + '<div class="row first" style="margin-top:10px"><span class="sub">已学 ' + d.learned + ' / ' + d.total + ' · 掌握率（按已学）' + rate + '% · 覆盖全库 ' + pctText(d.mastered) + '%</span></div>';
  }

  // category mastery
  const cats = {};
  for(const it of DATA){
    if(!(it.t === "w" || it.t === "c")) continue;
    const c = it.c || "未分类";
    if(!cats[c]) cats[c] = { total:0, learned:0, mastered:0 };
    cats[c].total++;
    if(isLearned(uid(it))) cats[c].learned++;
    if(isMastered(uid(it))) cats[c].mastered++;
  }
  const catList = Object.keys(cats).filter(c => cats[c].learned >= 5).map(c => ({ c, ...cats[c], rate: Math.round(cats[c].mastered / cats[c].learned * 100) })).sort((a, b) => a.rate - b.rate).slice(0, 8);
  const catEl = document.getElementById("repCats");
  if(catEl){
    catEl.innerHTML = catList.length ? catList.map(x => '<div class="rep-row"><span class="name" title="' + esc(x.c) + '">' + esc(x.c) + '</span><div class="rep-track"><i style="width:' + x.rate + '%"></i></div><span class="val">已学 ' + x.learned + '/' + x.total + ' · 掌握 ' + x.mastered + '</span></div>').join("") : '<div class="sub" style="margin-top:8px">暂无足够数据（至少已学 5 个词的分类才会显示）</div>';
  }

  // last 10 exams
  const exEl = document.getElementById("repExamList");
  if(exEl){
    const rows = d.hist.slice(0, 10).map(h => {
      const label = EXAM_MODE_LABEL[h.mode] || h.mode;
      const dt = new Date(h.finishedAt).toLocaleString("zh-CN");
      const width = Math.max(0, Math.min(100, +h.score || 0));
      return '<div class="rep-row"><span class="name">' + esc(label) + '</span><div class="rep-track"><i style="width:' + width + '%;background:' + (h.pass ? 'var(--good)' : 'var(--bad)') + '"></i></div><span class="val" style="width:auto">' + esc(String(h.score)) + ' 分 · ' + (h.pass ? '通过' : '未通过') + ' · ' + esc(dt) + '</span></div>';
    }).join("");
    exEl.innerHTML = rows || '<div class="sub">还没有考试记录。完成「今日学习考试」「复习词汇测试」或「错词重试」后会显示在这里；历史记录只保存在本机。</div>';
  }

  // wrong book top
  const wids = Object.keys(DB.WRONG || {}).map(u => { const r = DB.WRONG[u] || {}, it = byId.get(u); return { u, k:(it && it.k) || r.k || u, m:(it && it.m) || r.m || "", n:+r.n || 1, t:r.t || 0 }; }).sort((a, b) => b.n - a.n).slice(0, 10);
  set("repWrongInfo", wids.length ? "共 " + Object.keys(DB.WRONG || {}).length + " 词 · 按错误次数排序" : "暂无错题");
  const wEl = document.getElementById("repWrongList");
  if(wEl){
    wEl.innerHTML = wids.length ? wids.map(x => '<div class="rep-weak"><span class="k">' + esc(x.k) + '</span><span class="sub">' + esc(x.m) + '</span><span class="spacer"></span><span class="sub">错 ' + x.n + ' 次' + (x.t ? ' · ' + new Date(x.t).toLocaleDateString("zh-CN") : '') + '</span></div>').join("") : '<div class="sub" style="margin-top:6px">错题本为空。考试或复习词汇测试答错的词会自动出现在这里，答对后自动移出。</div>';
  }

  // selftest history
  const tests = (DB.TEST && Array.isArray(DB.TEST.history) ? DB.TEST.history.slice(-10).reverse() : []);
  const tEl = document.getElementById("repTestList");
  if(tEl){
    tEl.innerHTML = tests.length ? tests.map(h => {
      const tot = +h.total || 0, know = +h.know || 0, pr = tot ? Math.round(know / tot * 100) : 0;
      return '<div class="rep-row"><span class="name">' + esc(h.date || "") + '</span><div class="rep-track"><i style="width:' + pr + '%;background:var(--accent-2)"></i></div><span class="val" style="width:auto">认识率 ' + pr + '% · ' + know + '/' + tot + ' 词 · 不认识 ' + (+h.unknown || 0) + '</span></div>';
    }).join("") : '<div class="sub">还没有快速自测记录。到「快速自测」测一轮后会显示在这里。</div>';
  }
}

function reportMarkdown(){
  const d = reportData();
  const rate = d.learned ? Math.round(d.mastered / d.learned * 100) : 0;
  const clean = s => String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
  const lines = [];
  lines.push("# 背单词小助手 · 学习报告");
  lines.push("");
  lines.push("生成时间：" + new Date().toLocaleString("zh-CN"));
  lines.push("");
  lines.push("- 已学 / 总词条：" + d.learned + " / " + d.total);
  lines.push("- 已掌握 / 掌握率（按已学）：" + d.mastered + " / " + rate + "%");
  lines.push("- 连续打卡 / 学习天数：" + streak() + " 天 / " + d.days.length + " 天");
  lines.push("- 考试次数 / 平均分 / 最高分 / 通过率：" + d.examN + " / " + (d.examAvg == null ? "-" : d.examAvg) + " / " + (d.examBest == null ? "-" : d.examBest) + " / " + (d.passRate == null ? "-" : d.passRate + "%"));
  lines.push("- 错题本词数：" + wrongBookCount());
  lines.push("- 快速自测记录数：" + ((DB.TEST && DB.TEST.history) ? DB.TEST.history.length : 0));
  lines.push("- 预计学完剩余新词：" + d.eta + " 天（按每日 " + Math.max(1, +DB.cfg.daily || 30) + " 个新词；剩余未学 " + d.unlearned + " 词）");
  lines.push("- 当前难词数（错 ≥4 次或低易度）：" + d.leechCount);
  lines.push("");
  lines.push("## 未来 7 天复习预测");
  lines.push("");
  const nowF = new Date(); nowF.setHours(0,0,0,0);
  lines.push("| 日期 | 预计到期 |");
  lines.push("|---|---|");
  d.forecast.forEach((v,i)=>{ const dt = new Date(nowF); dt.setDate(dt.getDate() + i); lines.push("| " + (i === 0 ? "今日 " : "") + clean(dayKey(dt)) + " | " + v + " |"); });
  lines.push("");
  lines.push("## 近 10 次考试成绩");
  lines.push("");
  if(d.hist.length){
    lines.push("| 时间 | 模式 | 得分 | 结果 | 错题数 | 用时(秒) | 超时 |");
    lines.push("|---|---|---|---|---|---|---|");
    d.hist.slice(0, 10).forEach(h => lines.push("| " + clean(new Date(h.finishedAt).toLocaleString("zh-CN")) + " | " + clean(EXAM_MODE_LABEL[h.mode] || h.mode) + " | " + (+h.score || 0) + " | " + (h.pass ? "通过" : "未通过") + " | " + ((h.wrong || []).length) + " | " + (+h.durationSec || 0) + " | " + (h.timedOut ? "是" : "否") + " |"));
  } else lines.push("（暂无）");
  lines.push("");
  lines.push("## 错题本高频词 Top 10");
  lines.push("");
  const wids = Object.keys(DB.WRONG || {}).map(u => { const r = DB.WRONG[u] || {}, it = byId.get(u); return { k:(it && it.k) || r.k || u, m:(it && it.m) || r.m || "", n:+r.n || 1 }; }).sort((a, b) => b.n - a.n).slice(0, 10);
  if(wids.length){
    lines.push("| 单词 | 释义 | 错误次数 |");
    lines.push("|---|---|---|");
    wids.forEach(x => lines.push("| " + clean(x.k) + " | " + clean(x.m) + " | " + x.n + " |"));
  } else lines.push("（暂无）");
  lines.push("");
  lines.push("## 最近 10 次快速自测");
  lines.push("");
  const tests = (DB.TEST && Array.isArray(DB.TEST.history) ? DB.TEST.history.slice(-10).reverse() : []);
  if(tests.length){
    lines.push("| 日期 | 总测 | 认识 | 不认识 | 认识率 |");
    lines.push("|---|---|---|---|---|");
    tests.forEach(h => { const tot = +h.total || 0, know = +h.know || 0; lines.push("| " + clean(h.date || "") + " | " + tot + " | " + know + " | " + (+h.unknown || 0) + " | " + (tot ? Math.round(know / tot * 100) : 0) + "% |"); });
  } else lines.push("（暂无）");
  lines.push("");
  lines.push("> 本报告由本机浏览器数据生成，未上传任何服务器；导入他人数据或替换设备后可重新生成。");
  lines.push("");
  return lines.join("\n");
}

function exportReport(){
  const blob = new Blob(["\ufeff" + reportMarkdown()], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "背单词小助手_学习报告_" + todayKey() + ".md"; a.click(); URL.revokeObjectURL(a.href);
  toast("学习报告已开始下载（Markdown）");
}

function clearAIHistory(){
  if(!(DB.AI && Array.isArray(DB.AI.history) && DB.AI.history.length)){ toast("没有可清空的 AI 对话历史"); return; }
  if(typeof confirm === "function" && !confirm("清空本机保存的 AI 对话历史？不会撤销第三方服务商已收到的请求。")) return;
  DB.AI.history = []; save(); renderAI(); renderAIHistory(); toast("AI 对话历史已清空");
}

function clearAIKey(){
  if(!(DB.AI && DB.AI.apiKey)){ toast("本机没有保存的 API Key"); return; }
  if(typeof confirm === "function" && !confirm("清除本机保存的 API Key？之后需要重新填写才能使用 AI 请求。")) return;
  DB.AI.apiKey = ""; save(); renderAI(); toast("已清除本机保存的 API Key");
}

