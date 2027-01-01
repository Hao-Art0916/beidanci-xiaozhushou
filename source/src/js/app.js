/* ---------- 事件绑定 ---------- */

document.querySelectorAll("#topNav .nav").forEach(b=>b.addEventListener("click",()=>{

  S.view=b.dataset.view;

  document.querySelectorAll("#topNav .nav").forEach(x=>x.classList.toggle("active",x===b));

  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+S.view));

  if(S.view==="flash") showFlash();

  if(S.view==="quiz") showQuiz(false);

  if(S.view==="selftest") renderTest();

  if(S.view==="ai") renderAI();

  if(S.view==="mydecks") renderDecks();

  if(S.view==="hub"){ renderHub(); refreshCommunityDecks(); }


  if(S.view==="exam"){ validateExamCurrent(); renderExam(); }

  if(S.view==="report") renderReport();

  if(S.view==="ledger") renderLedger();

  if(S.view==="list") showList();

  if(S.view==="settings") renderSettings();

}));

document.getElementById("startNewBtn").addEventListener("click",()=>{ startStudy(); });

(function bindStudySelectors(){
  const sb = document.getElementById("studyBookSel");
  if(sb) sb.addEventListener("change", e => { DB.cfg.studyScope = e.target.value || "plan"; save(); renderStudyBookSel(); });
  const fd = document.getElementById("flashDeckSel");
  if(fd) fd.addEventListener("change", e => { if(!e.target.value) return; S.activeDeck = e.target.value; S.scope = "deck"; S.flashPos = 0; S.flipped = false; S.revealed = false; save(); syncCustom(); document.querySelectorAll("[data-scope]").forEach(x=>x.classList.toggle("active", x.dataset.scope === "deck")); showFlash(); renderFlashDeckSel(); });
})();

document.getElementById("startDueBtn").addEventListener("click",()=>{

  S.scope="due"; S.flashPos=0;

  document.querySelectorAll("[data-scope]").forEach(x=>x.classList.toggle("active",x.dataset.scope==="due"));

  switchView("flash");

});

function switchView(v){ document.querySelector('#topNav .nav[data-view="'+v+'"]').click(); }

document.querySelectorAll("[data-scope]").forEach(b=>b.addEventListener("click",()=>{

  S.scope=b.dataset.scope; S.flashPos=0;

  if(S.scope === "deck") ensureActiveDeck();

  document.querySelectorAll("[data-scope]").forEach(x=>x.classList.toggle("active",x===b));

  showFlash();

}));

document.querySelectorAll("[data-qscope]").forEach(b=>b.addEventListener("click",()=>{

  S.qscope=b.dataset.qscope; S.quizPos=0;

  document.querySelectorAll("[data-qscope]").forEach(x=>x.classList.toggle("active",x===b));

  showQuiz(false);

}));

document.getElementById("flashCat").innerHTML = '<option value="全部">全部语义分类</option>'+CATS.map(c=>'<option value="'+c+'">'+c+'</option>').join("");

document.getElementById("flashCat").addEventListener("change",()=>{ S.flashPos=0; showFlash(); });

document.getElementById("flashShuffle").addEventListener("click",()=>{

  S.shuffled=!S.shuffled; document.getElementById("flashShuffle").classList.toggle("active",S.shuffled);

  S.flashPos=0; showFlash();

});

document.getElementById("flashSpeak").addEventListener("click",()=>{

  DB.cfg.autoSpeak=!DB.cfg.autoSpeak; save(); renderSettings(); showFlash();

});

document.querySelectorAll("#cardMode button").forEach(b=>b.addEventListener("click",()=>{

  DB.cfg.cardMode=b.dataset.mode; save(); renderSettings(); showFlash();

}));

document.querySelectorAll("#defaultMode button").forEach(b=>b.addEventListener("click",()=>{

  DB.cfg.cardMode=b.dataset.mode; save(); renderSettings(); showFlash();

}));

document.getElementById("showIPA").addEventListener("change",e=>{ DB.cfg.showIPA=e.target.checked; save(); renderSettings(); showFlash(); });

document.getElementById("showEx").addEventListener("change",e=>{ DB.cfg.showEx=e.target.checked; save(); showFlash(); });
document.getElementById("showRoot").addEventListener("change",e=>{ DB.cfg.showRoot=e.target.checked; save(); renderSettings(); showFlash(); });
document.getElementById("showMn").addEventListener("change",e=>{ DB.cfg.showMn=e.target.checked; save(); renderSettings(); showFlash(); });
document.getElementById("setRoot").addEventListener("change",e=>{ DB.cfg.showRoot=e.target.checked; save(); renderSettings(); showFlash(); });
document.getElementById("setMn").addEventListener("change",e=>{ DB.cfg.showMn=e.target.checked; save(); renderSettings(); showFlash(); });
document.getElementById("memEditBtn").addEventListener("click",e=>{ e.stopPropagation(); toggleMemPanel(); });
document.getElementById("memCloseBtn").addEventListener("click",e=>{ e.stopPropagation(); const p=document.getElementById("memPanel"); if(p) p.style.display="none"; });
document.getElementById("memSaveBtn").addEventListener("click",e=>{ e.stopPropagation(); saveMemPanel(); });
document.getElementById("memClearBtn").addEventListener("click",e=>{ e.stopPropagation(); clearMemPanel(); });
document.getElementById("memAIBtn").addEventListener("click",e=>{ e.stopPropagation(); aiGenMemory(); });

document.getElementById("flashCard").addEventListener("click",flip);

document.getElementById("noteToggleBtn").addEventListener("click",e=>{ e.stopPropagation(); flip(); });

document.getElementById("revealBtn").addEventListener("click",e=>{ e.stopPropagation(); revealAnswer(); });

document.getElementById("speakOne").addEventListener("click",e=>{ e.stopPropagation(); speakCurrentFlash(); });

document.getElementById("aiWordBtn").addEventListener("click",e=>{ e.stopPropagation(); aiFromCard(); });

(function bindFlashLearned(){
  const btn = document.getElementById("flashLearnedExamBtn");
  if(btn) btn.addEventListener("click",()=>startExam("daily"));
  const list = document.getElementById("flashLearnedList");
  if(list) list.addEventListener("click",e=>{
    const chip = e.target && e.target.closest ? e.target.closest("[data-uid]") : null;
    if(!chip) return;
    const target = chip.dataset.uid, items = scopeItems("flash");
    const idx = items.findIndex(x => uid(x) === target);
    if(idx >= 0){ S.flashPos = idx; showFlash(); }
    else toast("该词不在当前背诵范围；可到学习台账查看");
  });
})();

document.querySelectorAll("[data-rate]").forEach(b=>b.addEventListener("click",()=>rateFlash(b.dataset.rate)));

document.getElementById("prevBtn").addEventListener("click",()=>{ S.flashPos--; showFlash(); });

document.getElementById("nextBtn").addEventListener("click",()=>{ S.flashPos++; showFlash(); });

document.getElementById("checkBtn").addEventListener("click",()=>checkQuiz(false));

document.getElementById("quizRevealBtn").addEventListener("click",()=>checkQuiz(true));

document.getElementById("quizNextBtn").addEventListener("click",()=>{ S.quizPos++; showQuiz(false); });

document.getElementById("quizInput").addEventListener("keydown",e=>{ if(e.key==="Enter") checkQuiz(false); });

document.querySelectorAll("#quizOrder button").forEach(b=>b.addEventListener("click",()=>{

  DB.cfg.quizOrder=b.dataset.order; S.quizList=null; S.quizPos=0; save(); showQuiz(false);

  toast("默写顺序：" + (DB.cfg.quizOrder==="random"?"打乱顺序":"按背诵顺序"));

}));

document.querySelectorAll("#quizDir button").forEach(b=>b.addEventListener("click",()=>{

  DB.cfg.quizDir=b.dataset.dir; S.quizPos=0; save(); showQuiz(false);

}));

document.getElementById("quizReshuffle").addEventListener("click",()=>{ S.quizList=null; S.quizPos=0; showQuiz(false); toast("已重新打乱"); });

document.getElementById("cnOk").addEventListener("click",()=>judgeCn(true));

document.getElementById("cnNo").addEventListener("click",()=>judgeCn(false));

document.querySelectorAll("[data-tscope]").forEach(b=>b.addEventListener("click",()=>{

  S.tscope=b.dataset.tscope; startTest(S.tscope);

}));

document.getElementById("testStartBtn").addEventListener("click",()=>startTest(S.tscope));

document.getElementById("testShuffleBtn").addEventListener("click",()=>{ S.testShuffled=!S.testShuffled; startTest(S.tscope); });

document.getElementById("testKnowBtn").addEventListener("click",()=>judgeTest(true,false));

document.getElementById("testUnknownBtn").addEventListener("click",()=>judgeTest(false,false));

document.getElementById("testSkipBtn").addEventListener("click",()=>judgeTest(false,true));
document.getElementById("testPauseBtn").addEventListener("click",()=>pauseTest());
document.getElementById("testResumeBtn").addEventListener("click",()=>{ if(loadTestSession()){ renderTest(); toast("已恢复上次自测进度"); } });
document.getElementById("bulkA1A2Btn").addEventListener("click",()=>bulkLevels(["A1","A2"]));
document.getElementById("bulkA1Btn").addEventListener("click",()=>bulkLevels(["A1"]));
document.getElementById("bulkA2Btn").addEventListener("click",()=>bulkLevels(["A2"]));
document.getElementById("bulkExcludeBtn").addEventListener("click",()=>bulkFromText("exclude"));
document.getElementById("bulkRestoreBtn").addEventListener("click",()=>bulkFromText("restore"));
document.getElementById("bulkUndoBtn").addEventListener("click",()=>undoBulk());
if(window.addEventListener) window.addEventListener("beforeunload",()=>{ try{ if(S.testQueue.length && !S.testFinished) saveTestSession(); }catch(e){} });

document.getElementById("retestSel").addEventListener("change",e=>{

  DB.cfg.retestDays=+e.target.value; save(); renderTest(); renderToday();

  toast(DB.cfg.retestDays ? "已设 "+DB.cfg.retestDays+" 天后复测" : "已设为不复测（永久剔除）");

});

document.getElementById("aiProvider").addEventListener("change",e=>applyProvider(e.target.value));

document.getElementById("aiEnabled").addEventListener("change",e=>{ DB.AI.enabled = !!e.target.checked; save(); toast(e.target.checked ? "已开启 AI 联网请求" : "已关闭 AI 联网请求"); });

document.getElementById("aiKeyShow").addEventListener("click",()=>{

  const k=document.getElementById("aiKey");

  k.type = k.type==="password" ? "text" : "password";

  document.getElementById("aiKeyShow").textContent = k.type==="password" ? "显示" : "隐藏";

});

document.getElementById("aiSaveBtn").addEventListener("click",()=>{ saveAIFields(); toast("AI 接口配置已保存到本机"); });

document.getElementById("aiTestBtn").addEventListener("click",()=>testAI());

document.getElementById("aiRunBtn").addEventListener("click",()=>runAI());

document.getElementById("aiClearBtn").addEventListener("click",()=>{

  document.getElementById("aiResult").textContent = "结果已清空。";

  document.getElementById("aiStatus").textContent = "";

});

document.getElementById("aiFromCard").addEventListener("click",aiFromCard);

document.querySelectorAll("[data-aimode]").forEach(b=>b.addEventListener("click",()=>{

  S.aiMode=b.dataset.aimode; renderAI();

}));

document.getElementById("aiInput").addEventListener("keydown",e=>{ if((e.ctrlKey||e.metaKey)&&e.key==="Enter") runAI(); });

document.getElementById("searchInput").addEventListener("input",e=>{ S.search=e.target.value; S.page=0; showList(); });

document.getElementById("toggleBlur").addEventListener("click",e=>{ S.blur=!S.blur; e.currentTarget.classList.toggle("active",S.blur); showList(); });

document.getElementById("listWrap").addEventListener("click",e=>{ if(e.target.classList.contains("mean-cell")) e.target.style.filter="none"; });

document.getElementById("downloadBtn").addEventListener("click",()=>{

  const lines = listItems().map(d=>[d.k,d.p||"",d.m,d.c,d.ex||""].map(s=>String(s).replace(/[\t\r\n]+/g," ")).join("\t"));

  const blob=new Blob(["\ufeff"+lines.join("\n")],{type:"text/plain;charset=utf-8"});

  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="背单词小助手_当前范围.tsv"; a.click(); URL.revokeObjectURL(a.href);

});

document.getElementById("goalSel").addEventListener("change",e=>{

  const v=e.target.value;

  document.getElementById("goalCustom").style.display=v==="custom"?"":"none";

  if(v!=="custom") setDaily(+v);

});

document.getElementById("goalCustom").addEventListener("change",e=>setDaily(+e.target.value));

document.getElementById("presetSel").addEventListener("change",e=>{

  DB.cfg.preset=e.target.value; save(); renderSettings(); renderToday(); showFlash(); toast("遗忘曲线方案已更新");

});

document.getElementById("setDaily").addEventListener("change",e=>setDaily(+e.target.value));

document.getElementById("setPreset").addEventListener("change",e=>{

  DB.cfg.preset=e.target.value; save(); renderSettings(); renderToday(); showFlash();

});

document.getElementById("setCustom").addEventListener("change",e=>{

  DB.cfg.custom=e.target.value; DB.cfg.preset="custom"; save(); renderSettings(); renderToday(); showFlash();

  toast("自定义间隔："+intervals().map(m=>fmtGap(m)).join(" → "));

});

document.getElementById("setIPA").addEventListener("change",e=>{ DB.cfg.showIPA=e.target.checked; save(); renderSettings(); showFlash(); });

document.getElementById("setEx").addEventListener("change",e=>{ DB.cfg.showEx=e.target.checked; save(); showFlash(); });

document.getElementById("setAutoSpeak").addEventListener("change",e=>{ DB.cfg.autoSpeak=e.target.checked; save(); renderSettings(); showFlash(); });

var testSpeakBtnEl = document.getElementById("testSpeakBtn");
if(testSpeakBtnEl) testSpeakBtnEl.addEventListener("click",()=>{ const ok = speak("vocabulary"); renderSpeechStatus(); toast(ok ? "已播放朗读测试（vocabulary）" : speechNoVoiceMessage()); });

document.getElementById("exportBtn").addEventListener("click",exportBackup);

document.getElementById("setExport").addEventListener("click",exportBackup);

document.getElementById("setCsv").addEventListener("click",exportCSV);

document.getElementById("importBtn").addEventListener("click",()=>document.getElementById("importFile").click());

document.getElementById("setImport").addEventListener("click",()=>document.getElementById("importFile").click());

document.getElementById("importFile").addEventListener("change",e=>{ if(e.target.files[0]) importBackup(e.target.files[0]); e.target.value=""; });

function resetAllProgress(){
  DB = { cfg:{...DEFAULT_CFG}, S:{}, DAY:{}, X:{}, MEM:{}, TEST:{history:[]}, AI:Object.assign({...DEFAULT_AI},{apiKey:DB.AI.apiKey}),
    DECKS:DB.DECKS||[], EXAM: normExam(null), WRONG:{}, LOG:[], name:"我的词库" };
  ["kaoyan_vocab_app_v4","kaoyan_vocab_app_v3","kaoyan_vocab_app_v2"].forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} });
  S.testQueue=[]; S.testPos=0; S.testFinished=false; S.testStats={done:0,know:0,unknown:0}; S.bulkUndo=null; S.examHome=false;
  stopExamTimer(); save(); syncCustom(); S.quizList=null; refreshAll(); startTest(S.tscope); toast("已重置全部学习进度（自建卡组、AI 配置保留）");
}

document.getElementById("resetBtn").addEventListener("click",()=>{

  if(confirm("确定清空全部学习记录、复习计划、自测剔除清单、考试记录/错题本与设置？此操作不可撤销，建议先导出记录。")){ resetAllProgress(); }

});

document.addEventListener("keydown",e=>{

  if(S.view==="exam" && e.target && (e.target.id==="examSpellInput" || e.target.id==="examWriteZhInput")){
    // Enter on input types is handled by the #examStage keydown listener (avoid double advance).
    return;
  }

  if(e.target.tagName==="INPUT" || e.target.tagName==="SELECT" || e.target.tagName==="TEXTAREA") return;

  if(S.view==="exam"){
    if(e.target && (e.target.tagName==="BUTTON" || e.target.tagName==="A")) return;
    const ex = DB.EXAM.current; if(!ex) return;
    const q = ex.questions[ex.pos];
    if(q && !["spell","writeZh","dictation"].includes(q.type) && ["1","2","3","4"].includes(e.key)){ e.preventDefault(); selectExamOption(+e.key - 1); return; }
    if(e.key==="Enter" || e.key==="ArrowRight"){ e.preventDefault(); examNext(); return; }
    if(e.key==="ArrowLeft"){ e.preventDefault(); examPrev(); return; }
    return;
  }

  if(S.view==="selftest"){

    if(e.key==="ArrowLeft"){ e.preventDefault(); judgeTest(false,false); }

    else if(e.key==="ArrowRight"){ e.preventDefault(); judgeTest(true,false); }

    else if(e.code==="Space"){ e.preventDefault(); judgeTest(false,true); }

    return;

  }

  if(S.view!=="flash") return;

  if(e.code==="Space"){ e.preventDefault(); flip(); }

  else if(e.key==="1") rateFlash("again");

  else if(e.key==="2") rateFlash("hard");

  else if(e.key==="3") rateFlash("good");

  else if(e.key==="4") rateFlash("easy");

  else if(e.key==="ArrowRight"){ S.flashPos++; showFlash(); }

  else if(e.key==="ArrowLeft"){ S.flashPos--; showFlash(); }

});

/* ---------- 新页面事件 ---------- */

document.getElementById("createDeckBtn").addEventListener("click",createDeck);

document.getElementById("newDeckName").addEventListener("keydown",e=>{ if(e.key==="Enter") createDeck(); });

document.getElementById("addCardBtn").addEventListener("click",addSingleCard);

document.getElementById("bulkAddBtn").addEventListener("click",bulkAddCards);

document.getElementById("exportDeckBtn").addEventListener("click",exportDeck);

document.getElementById("importDeckBtn").addEventListener("click",()=>document.getElementById("deckFile").click());

document.getElementById("hubImportBtn").addEventListener("click",()=>document.getElementById("deckFile").click());

document.getElementById("deckFile").addEventListener("change",e=>{ if(e.target.files[0]) importDeckFile(e.target.files[0]); e.target.value=""; });

document.getElementById("deleteDeckBtn").addEventListener("click",()=>{

  const dk = activeDeckObj(); if(!dk) return;

  if(!confirm("删除卡组「"+dk.name+"」及其全部 "+dk.items.length+" 条词条？")) return;

  DB.DECKS = DB.DECKS.filter(d=>d.id!==dk.id); S.activeDeck = null; save(); syncCustom(); renderDecks(); toast("卡组已删除");

});

document.getElementById("deckFlashBtn").addEventListener("click",()=>launchDeck("flash"));

document.getElementById("deckQuizBtn").addEventListener("click",()=>launchDeck("quiz"));

document.getElementById("deckTestBtn").addEventListener("click",()=>launchDeck("test"));

document.getElementById("submitDeckBtn").addEventListener("click",()=>window.open(SUBMIT_URL,"_blank"));


document.getElementById("deckPasteBtn").addEventListener("click",()=>importDeckPaste(document.getElementById("deckPaste").value,"deckImportStatus"));

document.getElementById("hubPasteBtn").addEventListener("click",()=>importDeckPaste(document.getElementById("hubPaste").value,"hubImportStatus"));

/* ---------- 考试模式事件绑定（v1.1.0） ---------- */

(function bindExamEvents(){
  const stage = document.getElementById("examStage");
  if(stage){
    stage.addEventListener("click", e => {
      const opt = examClosest(e.target, "data-opt");
      if(opt){ selectExamOption(+opt.dataset.opt); return; }
      const nav = examClosest(e.target, "data-eyq");
      if(nav){ gotoExamQ(+nav.dataset.eyq); return; }
      const actEl = examClosest(e.target, "data-eact");
      if(!actEl) return;
      const a = actEl.dataset.eact;
      if(a === "startDaily") startExam("daily");
      else if(a === "startReview") startExam("review");
      else if(a === "startWrong") startExam("wrong");
      else if(a === "play"){ const ex = DB.EXAM.current; if(ex){ const q = ex.questions[ex.pos]; if(q && !speak(q.k)) toast(speechNoVoiceMessage()); } }
      else if(a === "reviewWrong") startRoundReview("roundWrong");
      else if(a === "reviewAll") startRoundReview("roundAll");
      else if(a === "prev") examPrev();
      else if(a === "next") examNext();
      else if(a === "pause") examPause();
      else if(a === "submit") submitExam();
      else if(a === "home"){ S.examHome = true; renderExam(); }
      else if(a === "retryLast"){ const r = DB.EXAM.last; if(r) startExam(r.mode || "review"); }
      else if(a === "redoWrong") startExam("wrong");
    });
    stage.addEventListener("input", e => {
      if(e.target && (e.target.id === "examSpellInput" || e.target.id === "examWriteZhInput")){
        const ex = DB.EXAM.current; if(!ex) return;
        let a = ex.answers[ex.pos];
        if(!a) a = ex.answers[ex.pos] = { choice:null, text:"", textZh:"", correct:false };
        if(e.target.id === "examSpellInput") a.text = e.target.value;
        else a.textZh = e.target.value;
        a.correct = examAnswerCorrect(ex.questions[ex.pos], a); save();
      }
    });
    stage.addEventListener("keydown", e => {
      if(e.target && (e.target.id === "examSpellInput" || e.target.id === "examWriteZhInput") && e.key === "Enter"){ e.preventDefault(); examNext(); }
    });
  }
  ["examCountSel","examMinutesSel","examPassSel"].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.addEventListener("change", readExamCfgFromUI);
  });
  const modeSel = document.getElementById("examModeSel");
  if(modeSel) modeSel.addEventListener("change", readExamCfgFromUI);
  const sch = document.getElementById("examSchedule");
  if(sch) sch.addEventListener("change", readExamCfgFromUI);
  const bindClick = (id, fn) => { const el = document.getElementById(id); if(el) el.addEventListener("click", fn); };
  bindClick("examExportCsvBtn", exportExamCSV);
  bindClick("examClearHistBtn", clearExamHistory);
  bindClick("wrongRedoBtn", () => startExam("wrong"));
  bindClick("wrongClearBtn", clearWrongBook);
  bindClick("todayExamDailyBtn", () => goExam("daily"));
  bindClick("todayExamReviewBtn", () => goExam("review"));
  bindClick("todayExamWrongBtn", () => goExam("wrong"));
  bindClick("todayExamGoBtn", () => switchView("exam"));
  bindClick("todayLedgerBtn", () => switchView("ledger"));
  bindClick("todayRecordsBtn", () => { S.ledgerTab = "records"; switchView("ledger"); });
  const wrongList = document.getElementById("wrongList");
  if(wrongList) wrongList.addEventListener("click", e => {
    const b = examClosest(e.target, "data-wrong-remove");
    if(b){ e.preventDefault(); removeWrongWord(b.dataset.wrongRemove); }
  });
})();

/* ---------- 学习台账事件 ---------- */

(function bindLedger(){
  const view = document.getElementById("view-ledger"); if(!view) return;
  view.addEventListener("click", e => {
    const tb = examClosest(e.target, "data-ltab");
    if(tb){ S.ledgerTab = tb.dataset.ltab; renderLedger(); return; }
    const act = examClosest(e.target, "data-laction");
    if(!act) return;
    const a = act.dataset.laction;
    if(a === "learnNew"){ S.scope = "todayNew"; S.flashPos = 0; S.flipped = false; S.revealed = false; switchView("flash"); }
    else if(a === "examDaily") goExam("daily");
    else if(a === "examReview") goExam("review");
    else if(a === "examWrong") goExam("wrong");
    else if(a === "roundWrong") startRoundReview("roundWrong");
    else if(a === "roundAll") startRoundReview("roundAll");
    else if(a === "dueReview"){ S.scope = "due"; S.flashPos = 0; S.flipped = false; S.revealed = false; switchView("flash"); }
    else if(a === "leechFlash"){ S.scope = "leech"; S.flashPos = 0; S.flipped = false; S.revealed = false; switchView("flash"); }
    else if(a === "exportLedger") exportLedgerCSV();
    else if(a === "exportRecords") exportRecordsCSV();
  });
})();

/* ---------- v1.2.0 事件：主题 / 报告 / AI 清理 ---------- */

(function bindV120(){
  const themeBtn = document.getElementById("themeBtn"); if(themeBtn) themeBtn.addEventListener("click", toggleTheme);
  const reviewSort = document.getElementById("setReviewSort");
  if(reviewSort) reviewSort.addEventListener("change", e => { DB.cfg.reviewSort = e.target.value === "leech" ? "leech" : "due"; save(); renderToday(); showFlash(); toast(DB.cfg.reviewSort === "leech" ? "复习顺序：难词优先" : "复习顺序：按到期时间"); });
  const setTheme = document.getElementById("setTheme");
  if(setTheme) setTheme.addEventListener("change", e => { DB.cfg.theme = e.target.value === "dark" ? "dark" : "light"; save(); applyTheme(); renderSettings(); renderReport(); toast(DB.cfg.theme === "dark" ? "已切换为深色模式" : "已切换为浅色模式"); });
  const repExport = document.getElementById("repExportBtn"); if(repExport) repExport.addEventListener("click", exportReport);
  const repRedo = document.getElementById("repWrongRedo"); if(repRedo) repRedo.addEventListener("click", () => goExam("wrong"));
  const aiHist = document.getElementById("aiClearHistBtn"); if(aiHist) aiHist.addEventListener("click", clearAIHistory);
  const aiKey = document.getElementById("aiClearKeyBtn"); if(aiKey) aiKey.addEventListener("click", clearAIKey);
})();

(function setupDownloadLinks(){
  const REL = "https://github.com/Hao-Art0916/beidanci-xiaozhushou/releases/latest/download/";
  const apk = REL + "beidanci-xiaozhushou-android.apk";
  const exe = REL + "beidanci-xiaozhushou-win.exe";
  [["dlApkTop",apk],["dlExeTop",exe],["dlApkBig",apk],["dlExeBig",exe]].forEach(([id,url])=>{
    const a = document.getElementById(id); if(a) a.href = url;
  });
})();

refreshAll();

