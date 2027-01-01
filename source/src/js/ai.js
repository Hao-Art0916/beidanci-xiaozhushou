/* ---------- AI 接口（OpenAI 兼容） ---------- */

function escapeHtml(s){ return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function fmtAI(s){ return escapeHtml(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>"); }

function saveAIFields(){

  const a = DB.AI;

  a.provider = document.getElementById("aiProvider").value;

  a.baseUrl = document.getElementById("aiBaseUrl").value.trim();

  a.model = document.getElementById("aiModel").value.trim();

  a.apiKey = document.getElementById("aiKey").value.trim();

  a.temp = Math.max(0, Math.min(2, Number(document.getElementById("aiTemp").value)||0.6));

  a.enabled = !!document.getElementById("aiEnabled").checked;

  save();

}

function applyProvider(p){

  saveAIFields();

  const cfg = AI_PROVIDERS[p] || AI_PROVIDERS.custom;

  DB.AI.provider = p; DB.AI.baseUrl = cfg.baseUrl; DB.AI.model = cfg.model;

  save(); renderAI();

}

function renderAI(){

  const a = DB.AI;

  const sel = document.getElementById("aiProvider");

  if (!sel.options.length) sel.innerHTML = Object.keys(AI_PROVIDERS).map(k=>'<option value="'+k+'">'+AI_PROVIDERS[k].name+'</option>').join("");

  sel.value = a.provider in AI_PROVIDERS ? a.provider : "custom";

  document.getElementById("aiBaseUrl").value = a.baseUrl || "";

  document.getElementById("aiModel").value = a.model || "";

  document.getElementById("aiKey").value = a.apiKey || "";

  document.getElementById("aiTemp").value = a.temp ?? 0.6;

  document.getElementById("aiEnabled").checked = (a.enabled !== false);

  document.querySelectorAll("[data-aimode]").forEach(b=>b.classList.toggle("active",b.dataset.aimode===S.aiMode));

  renderAIHistory();

}

function renderAIHistory(){

  const h = Array.isArray(DB.AI.history) ? DB.AI.history : [];

  document.getElementById("aiHistory").innerHTML = h.map((x,i)=>

    '<div class="ai-hist"><span class="sub">'+escapeHtml(x.label||"")+'</span><span class="q" onclick="loadAIHistory('+i+')">'+escapeHtml(x.q)+'</span><span class="sub">'+escapeHtml(x.date||"")+'</span></div>'

  ).join("");

}

function loadAIHistory(i){

  const x = (DB.AI.history||[])[i]; if(!x) return;

  S.aiMode = x.mode || "free";

  document.getElementById("aiInput").value = x.q;

  document.getElementById("aiResult").innerHTML = fmtAI(x.text||"");

  document.getElementById("aiStatus").textContent = "已载入历史记录 " + (i+1);

  renderAI();

}

async function callAI(prompt, sysPrompt){

  const a = DB.AI;

  if (a.enabled === false) throw new Error("AI 功能已关闭：请先在 AI 助手页勾选「允许 AI 联网请求」");

  if (!a.baseUrl) throw new Error("请先选择服务商或填写 Base URL");

  if (!a.model) throw new Error("请先填写模型名（豆包/自定义接口需填推理接入点或模型 ID）");

  if (!a.apiKey && a.provider !== "ollama") throw new Error("请先填写 API Key");

  const url = a.baseUrl.replace(/\/+$/,"") + "/chat/completions";

  const headers = {"Content-Type":"application/json"};

  if (a.apiKey) headers["Authorization"] = "Bearer " + a.apiKey;

  const body = { model:a.model, messages:[{role:"system",content:sysPrompt},{role:"user",content:prompt}], temperature:Number(a.temp)||0.6 };

  const r = await fetch(url, {method:"POST", headers, body:JSON.stringify(body)});

  let j;

  try { j = await r.json(); } catch(e){ throw new Error("接口返回无法解析（HTTP "+r.status+"）"); }

  if (!r.ok) throw new Error((j.error && j.error.message) || ("HTTP "+r.status));

  const text = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content)

    || (j.output && j.output.text) || "";

  if (!text) throw new Error("接口未返回内容");

  return text;

}

async function testAI(){

  saveAIFields();

  const status = document.getElementById("aiStatus");

  status.textContent = "正在测试连接…";

  try {

    const t = await callAI("请回复：连接成功", "你是连通性测试助手，只回复「连接成功」四个字。");

    document.getElementById("aiResult").innerHTML = fmtAI("连接成功：" + t);

    status.textContent = "连接正常 · " + (AI_PROVIDERS[DB.AI.provider]?.name || "自定义接口");

    toast("AI 接口连接正常");

  } catch(e){

    document.getElementById("aiResult").textContent = "连接测试失败：" + e.message;

    status.textContent = "连接失败";

  }

}

async function runAI(){

  saveAIFields();

  const q = document.getElementById("aiInput").value.trim();

  if (!q){ toast("请先输入要讲解的单词、句子或问题"); return; }

  const mode = S.aiMode, status = document.getElementById("aiStatus");

  const pre = mode === "example" ? "请围绕以下考研英语词条造例句：\n" : "";

  status.textContent = "正在请求 " + (AI_PROVIDERS[DB.AI.provider]?.name || "自定义接口") + "…";

  document.getElementById("aiRunBtn").disabled = true;

  try {

    const text = await callAI(pre + q, AI_PROMPTS[mode] || AI_PROMPTS.free);

    document.getElementById("aiResult").innerHTML = fmtAI(text);

    status.textContent = "完成 · " + todayKey();

    const label = mode === "word" ? "单词精讲" : mode === "sentence" ? "长难句精讲" : mode === "synonym" ? "近义词辨析" : mode === "example" ? "真题语境造句" : "自由问答";

    DB.AI.history = [{ q, mode, label, date:todayKey(), text }].concat(DB.AI.history||[]).slice(0,10);

    save(); renderAIHistory();

  } catch(e){

    document.getElementById("aiResult").textContent = "请求失败：" + e.message

      + "\n\n排查建议：核对 API Key、模型名与 Base URL；若浏览器提示跨域（CORS），请改用在线链接访问；本地 Ollama 需设置 OLLAMA_ORIGINS=* 后重启。";

    status.textContent = "请求失败";

  } finally {

    document.getElementById("aiRunBtn").disabled = false;

  }

}

function aiFromCard(){

  const items = scopeItems("flash"); if(!items.length){ toast("当前单词卡范围为空"); return; }

  const d = items[S.flashPos];

  S.aiMode = "word";

  document.getElementById("aiInput").value = d.k + (d.p ? "  " + d.p : "") + "（" + d.m + (d.m2 ? "；" + d.m2 : "") + "）";

  document.getElementById("aiStatus").textContent = "";

  switchView("ai");

  renderAI();

}



