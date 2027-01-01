/* ---------- 语音 / 朗读（v2.1.0 模块：speech.js） ---------- */

function androidTTS(){
  return (typeof window !== "undefined" && window.AndroidTTS) ? window.AndroidTTS : null;
}

function speechBackend(){
  if(androidTTS()) return "android";
  if(typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") return "web";
  return "none";
}

function ttsAvailable(){ return speechBackend() !== "none"; }

function speechBackendLabel(){
  const b = speechBackend();
  if(b === "android"){
    let ready = true;
    try { const a = androidTTS(); if(a && typeof a.isAvailable === "function") ready = !!a.isAvailable(); } catch(e){}
    return ready ? "安卓系统语音（原生 TextToSpeech，自动提高媒体音量）" : "安卓系统语音（初始化中；若无声请安装系统 TTS 语音包）";
  }
  if(b === "web") return "浏览器/系统语音（Web Speech，建议 Edge/Chrome，音量 100%）";
  return "未检测到语音：请安装系统 TTS，或使用 Edge/Chrome 打开网页/EXE";
}

function speechNoVoiceMessage(){
  const b = speechBackend();
  if(b === "android") return "语音未就绪：请到手机/平板设置里安装或启用「文字转语音（TTS）引擎」并下载英文语音包后重试";
  if(b === "web") return "朗读启动失败：请检查系统音量与浏览器语音权限（推荐 Edge/Chrome 打开）";
  return "当前环境没有语音朗读：安卓请启用系统 TTS 语音包；电脑/网页请用 Edge 或 Chrome 打开";
}

function renderSpeechStatus(){
  const el = document.getElementById("speechStatus");
  if(el) el.textContent = speechBackendLabel();
}

function speak(text){
  if(!text) return false;
  const s = String(text);
  // 1) Android WebView: native TextToSpeech bridge (AndroidTTS), because WebView has no Web Speech API
  const a = androidTTS();
  if(a && typeof a.speak === "function"){
    try {
      if(typeof a.boostVolume === "function") a.boostVolume();
      if(typeof a.stop === "function") a.stop();
      if(a.speak(s) !== false) return true;
    } catch(e){}
  }
  // 2) Web/EXE/online: browser Web Speech API
  if(typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined"){
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(s);
      u.lang = "en-GB"; u.rate = .85; u.volume = 1;
      let voices = [];
      try { voices = (typeof speechSynthesis.getVoices === "function" ? speechSynthesis.getVoices() : []) || []; } catch(e){}
      const v = voices.find(x => /^en[-_]GB/i.test(x.lang)) || voices.find(x => /^en[-_]/i.test(x.lang));
      if(v) u.voice = v;
      speechSynthesis.speak(u);
      return true;
    } catch(e){}
  }
  return false;
}

function speakCurrentFlash(){
  // Always read the word currently shown on screen; never a re-shuffled sibling.
  let d = (S.flashUid && byId.get(S.flashUid)) || null;
  if(!d){ const items = scopeItems("flash"); d = items.length ? items[S.flashPos] : null; }
  if(!d) return false;
  return speak(d.k) ? true : (toast(speechNoVoiceMessage()), false);
}
