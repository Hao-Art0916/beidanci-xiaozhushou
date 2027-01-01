/* ---------- 学习台账 / 先考后复习（v1.4.0） ---------- */

function ldFmt(ts){ if(!ts) return "—"; try{ return new Date(ts).toLocaleString("zh-CN", {month:"numeric", day:"numeric", hour:"2-digit", minute:"2-digit"}); }catch(e){ return "—"; } }

function ldRow(d, tag, meta){
  return '<div class="ledger-row"><span class="lk">' + esc(d.k) + '</span><span class="lm" title="' + esc(d.m) + '">' + esc(d.m) + '</span><span class="lmeta"><span class="tag' + (tag === "难词" || tag === "本场错词" ? " leech" : "") + '">' + esc(tag) + '</span><br>' + esc(meta) + '</span></div>';
}

function exportRecordsCSV(){
  const rateLabel = { again:"忘记", hard:"模糊", good:"记住", easy:"简单" };
  const srcLabel = { flash:"单词卡", quiz:"拼写默写", study:"复习", exam:"考试" };
  const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const head = ["日期时间","单词","释义","动作","评级","下次复习","来源"];
  const rows = (DB.LOG || []).slice().reverse().map(x => {
    const dt = x.t ? new Date(x.t).toLocaleString("zh-CN") : "";
    return [dt, x.k || "", x.m || "", x.action === "learn" ? "新学" : "复习", rateLabel[x.rating] || x.rating || "", x.r ? ldFmt(x.r) : "", srcLabel[x.src] || x.src || ""].map(q).join(",");
  });
  const blob = new Blob(["\ufeff" + head.map(q).join(",") + "\n" + rows.join("\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "背单词小助手_背诵记录_" + todayKey() + ".csv"; a.click(); URL.revokeObjectURL(a.href);
  toast("背诵记录 CSV 已开始下载（" + (DB.LOG || []).length + " 条）");
}

function exportLedgerCSV(){
  const day = ensureToday(), planSet = new Set(day.newList || []), reviewedSet = new Set(todayReviewedUids());
  const round = DB.EXAM && DB.EXAM.round;
  const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const head = ["单词","释义","分类","状态","首次学习","上次复习","下次复习","阶段","易度","失败次数","复习次数","今日计划","今日已学","今日已复习","下次是否到期","难词","错题次数","最近错题时间"];
  const now = Date.now();
  const rows = DATA.map(d => {
    const u = uid(d), st = stateOf(u), wr = (DB.WRONG && DB.WRONG[u]) || null;
    const status = !st ? "未学" : (isMastered(u) ? "已掌握" : (isLeech(u) ? "难词" : "复习中"));
    return [d.k, d.m, d.c || "", status, st ? ldFmt(st.first || st.l) : "", st ? ldFmt(st.l) : "", st ? ldFmt(st.r) : "", st ? (st.s + 1) + " 阶" : "", st ? easeOf(st) : "", st ? (+st.f || 0) : "", st ? (+st.n || 0) : "", planSet.has(u) ? "是" : "", (st && st.first && dayKey(new Date(st.first)) === todayKey()) ? "是" : "", reviewedSet.has(u) ? "是" : "", (st && st.r <= now) ? "是" : "", isLeech(u) ? "是" : "", wr ? (+wr.n || 1) : 0, wr ? ldFmt(wr.t) : ""].map(q).join(",");
  });
  const blob = new Blob(["\ufeff" + head.map(q).join(",") + "\n" + rows.join("\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "背单词小助手_学习台账_" + todayKey() + ".csv"; a.click(); URL.revokeObjectURL(a.href);
  toast("学习台账 CSV 已开始下载（" + DATA.length + " 条）");
}

function renderLedger(){
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
  const day = ensureToday(), plan = (day.newList || []).map(u => byId.get(u)).filter(Boolean);
  const done = todayNewDone(), learnedToday = todayLearnedItems(), pool = dailyExamPool(), due = dueItems(), wrongN = wrongBookCount();
  const reviewed = todayReviewedUids();
  const round = DB.EXAM && DB.EXAM.round;
  const todayRound = (round && round.date === todayKey()) ? round : null;
  const learnedAll = DATA.filter(d => isLearned(uid(d))), masterAll = DATA.filter(d => isMastered(uid(d)));
  set("ldNewDone", done); set("ldNewGoal", plan.length);
  const bar = document.getElementById("ldNewBar"); if(bar && bar.style) bar.style.width = (plan.length ? done / plan.length * 100 : 0) + "%";
  set("ldExamPool", pool.length);
  const extraNew = Math.max(0, learnedToday.length - done);
  set("ldExamInfo", "今日可考 " + pool.length + " 词" + (extraNew ? " · 额外新学 " + extraNew + " 词" : "") + (done < plan.length ? " · 还有 " + (plan.length - done) + " 个新词未学" : ""));
  set("ldDue", due.length);
  set("ldReviewInfo", "今日已复习 " + reviewed.length + " 词" + (todayRound && todayRound.mode === "review" ? " · 上次测试错 " + (todayRound.wrongUids || []).length + " 词" : "") + " · 先考后复习");
  set("ldLearned", learnedAll.length); set("ldMaster", masterAll.length);
  set("ldInfo", "今日新学 " + done + "/" + plan.length + (extraNew ? "（+额外 " + extraNew + "）" : "") + " · 已复习 " + reviewed.length + " · 今日学习考试可考 " + pool.length + " · 待复习 " + due.length + " · 错题本 " + wrongN + " · 已学 " + learnedAll.length + " · 数据来自本机记录");
  let tab = S.ledgerTab || "todayNew";
  const tabs = ["todayNew","todayExam","todayReview","records","learned","wrong","leech"];
  if(!tabs.includes(tab)) tab = "todayNew";
  const tabEls = document.querySelectorAll ? document.querySelectorAll("#ldTabs [data-ltab]") : [];
  for(const b of tabEls){ if(b.classList) b.classList.toggle("active", b.dataset && b.dataset.ltab === tab); }
  let info = "", actions = "", rows = [];
  if(tab === "todayNew"){
    const planSet = new Set(plan.map(uid));
    const extraItems = learnedToday.filter(d => !planSet.has(uid(d)));
    info = "今日计划新词 " + plan.length + " 词：计划内已学 " + done + "，未学 " + (plan.length - done) + "；另有今日额外新学 " + extraItems.length + " 词（从其他范围学习的词也计入今日背诵）。今日学习考试只考今日已学新词。";
    actions = '<button class="btn sm primary" data-laction="learnNew">开始今日新词</button>' + (pool.length ? '<button class="btn sm purple" data-laction="examDaily">今日学习考试（' + pool.length + '）</button>' : '');
    for(const d of plan){ const u = uid(d), st = stateOf(u); const tag = !st ? "未学" : (isMastered(u) ? "已掌握" : "已学"); rows.push(ldRow(d, tag, st ? "上次 " + ldFmt(st.l) + " · 下次 " + ldFmt(st.r) : "今日计划，待学习")); }
    for(const d of extraItems){ const u = uid(d), st = stateOf(u); rows.push(ldRow(d, "额外新学", "首次 " + ldFmt(st && (st.first || st.l)) + " · 下次 " + ldFmt(st && st.r))); }
    if(!plan.length && !extraItems.length) rows.push('<div class="sub" style="padding:14px">今日暂无计划新词；可在「复习设置」或今日计划里调整每日新词量。</div>');
  } else if(tab === "todayExam"){
    const hist = (DB.EXAM.history || []).filter(h => h.mode === "daily" && h.date === todayKey());
    const best = hist.length ? Math.max.apply(null, hist.map(h => +h.score || 0)) : null;
    info = "今日学习考试只考今天真正学过的词：当前可考 " + pool.length + " 词；已考 " + hist.length + " 次" + (best == null ? "" : "，最高 " + best + " 分") + "。未学新词不进入本场；学习新词后自动出现在这里。";
    actions = (pool.length ? '<button class="btn sm primary" data-laction="examDaily">开始今日学习考试（' + pool.length + '）</button>' : '<button class="btn sm" data-laction="learnNew">先学今日新词</button>') + (todayRound && todayRound.mode === "daily" && (todayRound.wrongUids || []).length ? '<button class="btn sm good" data-laction="roundWrong">复习本场错词（' + todayRound.wrongUids.length + '）</button>' : '');
    for(const d of pool){ const u = uid(d), st = stateOf(u); const wrong = todayRound && todayRound.mode === "daily" && todayRound.wrongUids && todayRound.wrongUids.includes(u); rows.push(ldRow(d, wrong ? "本场错词" : "待考", (wrong ? "本场答错，已重置并进错题本 · " : "今日已学，待学习考试 · ") + "首次 " + ldFmt(st && (st.first || st.l)) + " · 下次 " + ldFmt(st && st.r))); }
    if(!pool.length) rows.push('<div class="sub" style="padding:14px">今日还没有已学新词。先完成今日新词学习；未学新词不会进入「今日学习考试」。</div>');
  } else if(tab === "todayReview"){
    const ids = [], seen = new Set();
    const addId = u => { if(!u || seen.has(u) || !byId.get(u) || isExcluded(u)) return; seen.add(u); ids.push(u); };
    if(todayRound && todayRound.mode === "review") (todayRound.uids || []).forEach(addId);
    due.forEach(d => addId(uid(d)));
    reviewed.forEach(addId);
    const reviewedSet = new Set(reviewed);
    info = "当前到期 " + due.length + " 词；今日已复习 " + reviewed.length + " 词" + (todayRound && todayRound.mode === "review" ? "；本场复习词汇测试 " + (todayRound.uids || []).length + " 题，错 " + (todayRound.wrongUids || []).length + " 词" : "") + "。复习建议：先做「复习词汇测试」，再点「复习本场错词」；已复习的词也会保留在这里作为今日记录。";
    actions = '<button class="btn sm purple" data-laction="examReview">' + (due.length ? "复习词汇测试（" + due.length + "）" : "复习词汇测试") + '</button>' + (todayRound && todayRound.mode === "review" && (todayRound.wrongUids || []).length ? '<button class="btn sm good" data-laction="roundWrong">复习本场错词（' + todayRound.wrongUids.length + '）</button>' : '') + (todayRound && todayRound.mode === "review" ? '<button class="btn sm" data-laction="roundAll">复习本场全部（' + (todayRound.uids || []).length + '）</button>' : '') + (due.length ? '<button class="btn sm" data-laction="dueReview">直接复习到期词</button>' : '');
    for(const u of ids){ const d = byId.get(u), st = stateOf(u); if(!d || !st) continue; const wrong = todayRound && todayRound.mode === "review" && todayRound.wrongUids && todayRound.wrongUids.includes(u); const tested = todayRound && todayRound.mode === "review" && todayRound.uids && todayRound.uids.includes(u); const tag = wrong ? "本场错词" : (tested ? "本场答对" : (reviewedSet.has(u) ? "已复习" : "待测试")); rows.push(ldRow(d, tag, "下次 " + ldFmt(st.r) + " · 第 " + (st.s + 1) + " 阶" + (isLeech(u) ? " · 难词" : "") + (reviewedSet.has(u) ? " · 今日已复习" : ""))); }
    if(!ids.length) rows.push('<div class="sub" style="padding:14px">当前没有到期复习词，也没有本场复习词汇测试记录。到期词会在这里出现；建议先考后复习。</div>');
  } else if(tab === "records"){
    const rateLabel = { again:"忘记", hard:"模糊", good:"记住", easy:"简单" };
    const srcLabel = { flash:"单词卡", quiz:"拼写默写", study:"复习", exam:"考试" };
    const logs = (DB.LOG || []).filter(x => x.t && dayKey(new Date(x.t)) === todayKey()).slice().reverse();
    const exams = (DB.EXAM.history || []).filter(h => h.date === todayKey());
    const tests = (DB.TEST.history || []).filter(h => h.date === todayKey());
    const newCnt = logs.filter(x => x.action === "learn").length, revCnt = logs.filter(x => x.action === "review").length;
    info = "今日背诵记录：学习/复习 " + logs.length + " 条（新学 " + newCnt + " · 复习 " + revCnt + "） · 考试 " + exams.length + " 次 · 快速自测 " + tests.length + " 次。记录从 v1.5.0 起逐条保存；更早日期仅有累计次数。";
    actions = '<button class="btn sm" data-laction="exportRecords">导出背诵记录 CSV</button>';
    for(const x of logs){
      const action = x.action === "learn" ? "新学" : "复习";
      rows.push(ldRow({ k:x.k || "", m:x.m || "" }, action, "时间 " + ldFmt(x.t) + " · 评级 " + (rateLabel[x.rating] || x.rating || "—") + " · 下次 " + ldFmt(x.r) + " · 来源 " + (srcLabel[x.src] || x.src || "")));
    }
    for(const h of exams){
      const label = EXAM_MODE_LABEL[h.mode] || h.mode;
      rows.push(ldRow({ k:label, m:"答对 " + h.correct + "/" + h.total + " · 得分 " + h.score + " · " + (h.pass ? "通过" : "未通过") }, "考试", "时间 " + ldFmt(h.finishedAt) + " · 用时 " + fmtExamDuration(h.durationSec) + (h.timedOut ? " · 超时" : "")));
    }
    for(const h of tests){
      rows.push(ldRow({ k:"快速自测", m:"认识 " + (+h.know || 0) + "/" + (+h.total || 0) + " · 不认识 " + (+h.unknown || 0) }, "自测", "日期 " + (h.date || "")));
    }
    if(!rows.length) rows.push('<div class="sub" style="padding:14px">今日还没有背诵记录。去单词卡/拼写默写评级一次，或完成一场考试后，这里会逐条显示单词、动作、评级与时间。</div>');
  } else if(tab === "learned"){
    const sorted = learnedAll.slice().sort((a, b) => ((stateOf(uid(b)) && stateOf(uid(b)).l) || 0) - ((stateOf(uid(a)) && stateOf(uid(a)).l) || 0));
    const show = sorted.slice(0, 500);
    info = "已学 " + learnedAll.length + " 词" + (sorted.length > 500 ? "（显示最近 500 词，可导出台账 CSV 查看全部 " + sorted.length + " 词）" : "") + "；记录首次学习、上次复习、下次复习、阶段、易度、失败/复习次数。";
    actions = '<button class="btn sm" data-laction="exportLedger">导出台账 CSV</button>';
    for(const d of show){ const u = uid(d), st = stateOf(u); const tag = isMastered(u) ? "已掌握" : (isLeech(u) ? "难词" : (st.r <= Date.now() ? "待复习" : "复习中")); rows.push(ldRow(d, tag, "首次 " + ldFmt(st.first || st.l) + " · 上次 " + ldFmt(st.l) + " · 下次 " + ldFmt(st.r) + " · 第 " + (st.s + 1) + " 阶 · 易度 " + easeOf(st) + " · 失败 " + (+st.f || 0))); }
    if(!show.length) rows.push('<div class="sub" style="padding:14px">还没有已学单词。完成今日新词学习后，这里会记录每个已学词的状态与时间。</div>');
  } else if(tab === "wrong"){
    const ids = Object.keys(DB.WRONG || {});
    info = "错题本 " + ids.length + " 词（来自今日学习考试/复习词汇测试/错词重试的错题；答对自动移出）";
    actions = '<button class="btn sm bad" data-laction="examWrong">错词重试</button>' + (ids.length ? '<button class="btn sm" data-laction="exportLedger">导出台账 CSV</button>' : '');
    for(const u of ids){ const r = DB.WRONG[u] || {}, d = byId.get(u) || { k:r.k || u, m:r.m || "" }; rows.push(ldRow(d, "错 " + (+r.n || 1) + " 次", "最近 " + ldFmt(r.t || 0) + (d.c ? " · " + d.c : ""))); }
    if(!ids.length) rows.push('<div class="sub" style="padding:14px">错题本为空。考试或复习词汇测试答错的词会自动进入这里。</div>');
  } else {
    const leech = DATA.filter(d => isLearned(uid(d)) && isLeech(uid(d)));
    info = "难词 " + leech.length + " 词（失败 ≥4 次，或易度 ≤1.6 且复习 ≥3 次）";
    actions = '<button class="btn sm bad" data-laction="leechFlash">难词强化</button>';
    for(const d of leech){ const u = uid(d), st = stateOf(u); rows.push(ldRow(d, "难词", "失败 " + (+st.f || 0) + " · 易度 " + easeOf(st) + " · 第 " + (st.s + 1) + " 阶 · 上次 " + ldFmt(st.l))); }
    if(!leech.length) rows.push('<div class="sub" style="padding:14px">暂无难词。答错（忘记）累计失败次数，达到阈值后会自动出现在这里。</div>');
  }
  const infoEl = document.getElementById("ldTabInfo"); if(infoEl) infoEl.textContent = info;
  const actEl = document.getElementById("ldActions"); if(actEl) actEl.innerHTML = actions;
  const listEl = document.getElementById("ldList"); if(listEl) listEl.innerHTML = rows.join("");
}

function exportExamCSV(){
  const head = ["考试时间","模式","总题数","答对","得分","是否通过","用时(秒)","超时交卷","错题"];
  const rows = (DB.EXAM.history || []).map(h => [new Date(h.finishedAt).toLocaleString("zh-CN"), EXAM_MODE_LABEL[h.mode] || h.mode, h.total, h.correct, h.score, h.pass ? "通过" : "未通过", h.durationSec, h.timedOut ? "是" : "否", (h.wrong || []).map(w => w.k).join("；")].map(v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(","));
  const blob = new Blob(["\ufeff" + head.join(",") + "\n" + rows.join("\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "背单词小助手_考试成绩_" + todayKey() + ".csv"; a.click(); URL.revokeObjectURL(a.href);
  toast("考试成绩 CSV 已开始下载");
}

