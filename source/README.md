# 源码说明

本目录是「背单词小助手」（原「考研英语 5500 词智能复习」）的源码与构建方式。**v2.0.0 起源码模块化**在 `src/` 下（语音、UI、核心、考试、台账等分开），由 `build.py` 合并为**单文件 HTML**（`index.html`）供浏览器/EXE/APK/在线版使用；运行时仍完全离线。

> **许可提示：** v1.0.7 起本目录原创代码/界面/文档/构建脚本按仓库根 [`LICENSE`](../LICENSE)（Source-Available License 1.0，非 OSI 开源）授权；v1.0.0–v1.0.6 旧版本为 MIT（见 [`LICENSE-MIT-legacy.txt`](../LICENSE-MIT-legacy.txt)、[`LICENSE-TRANSITION.md`](../LICENSE-TRANSITION.md)）。第三方词库/素材不适用本项目许可，见 [`THIRD-PARTY-LICENSES.md`](../THIRD-PARTY-LICENSES.md)。

## 目录

- `src/js/data.js`：词库数据 + 常量（`DATA`/`CATS` 等，约 2.7MB）
- `src/js/core.js`：配置/状态（`DB`/`S`）、存储、记忆算法、范围池等核心逻辑
- `src/js/speech.js`：**全部语音**：`speak()`、`ttsAvailable()`、`speechBackend()`、`speechBackendLabel()`、`speechNoVoiceMessage()`、`renderSpeechStatus()`；安卓原生 `AndroidTTS` 桥接优先，Web Speech 回退
- `src/js/ui.js`：UI 层：今日计划、单词卡、拼写默写、快速自测、列表、设置、学习报告/主题/AI 清理
- `src/js/ai.js`：AI 助手/接口
- `src/js/decks.js`：我的词卡、词卡广场、内置/社区卡组
- `src/js/exam.js`：考试模式（三类考试、先考后复习、成绩/错题）
- `src/js/ledger.js`：学习台账、今日背诵记录、CSV 导出
- `src/js/app.js`：事件绑定、下载链接、启动（`refreshAll()`）
- `src/styles.css`：全部样式
- `src/index.template.html`：HTML 外壳（含 `/*__STYLES__*/`、`/*__APP__*/` 占位）
- `build.py`：按依赖顺序合并模块为单文件 `index.html`（`python build.py`；`python build.py --check` 检查是否最新）
- `index.html`：构建产物（完整离线应用，Web/EXE/APK/Pages 共用；请勿直接手改，改 `src/` 后重新构建）
- `tools/apply_corrections.py`：把词条纠错 JSON 批量应用到 `index.html` 的 `DATA`
- `windows/`：Windows 单文件 EXE 打包（PyInstaller；spec 为 `背单词小助手.spec`，产物 `背单词小助手.exe`；解包目录沿用 `KaoyanVocabApp` 以保留旧数据）
- `android/`：Android WebView 壳工程（Gradle；含安全加固配置 `res/xml/network_security_config.xml`、`res/xml/data_extraction_rules.xml`）
- `../decks/`：社区词卡与 `index.json` 索引
- `../screenshots/`：README 截图（01–09，含 08 学习报告 / 09 深色模式）

## 运行

修改源码后先运行 `cd source && python build.py` 重新生成 `index.html`，再用浏览器打开 `source/index.html` 验证；不要直接改构建产物。学习记录保存在浏览器 `localStorage`（`kaoyan_vocab_app_v5`），换设备用应用内「导出记录 / 导入记录」迁移。应用已加 CSP（无外部脚本/统计/远程字体）；AI 功能需在 AI 助手页勾选「允许 AI 联网请求」且调用用户配置的接口；关闭后所有 AI 请求被拒绝。

## 词库数据

- 5532 个大纲主词 + 96 个短语 + 20 个长难句 = 5648 条，位于 `index.html` 中 `const DATA = [...]`。
- 单词字段：`k` 英文、`p` 音标、`m` 核心释义、`m2` 补充释义（词性 + 多义项/熟词僻义）、`root` 词根记忆、`mn` 联想记忆、`c` 分类、`f` 词频、`q` 频段、`core` 真题核心、`ce` CEFR、`ex` 例句、`exm` 例句译文、`exs` 来源（节选已标注「节选」）。
- 词库来源：NETEMVocabulary（CC BY-NC-SA 4.0）；补充释义参考 ECDICT（MIT）并有人工校订；词根记忆来自 wordroot-analyzer（MIT）；联想记忆来自 vocabulary-corpus（MIT，AI 辅助生成）；雅思词卡另含 IELTS_Vocabulary（MIT）、Word Atlas（CC BY 4.0）、English_Wordroot_Collection（CC BY-NC 4.0）。完整署名与待确认项见 [`THIRD-PARTY-LICENSES.md`](../THIRD-PARTY-LICENSES.md)。**NC 数据不可用于商业用途，也不能纳入未来商业授权。**
- 修改词条：可用 Issue 模板「词条纠错」反馈，或直接改 `DATA`（`python tools/apply_corrections.py corrections.json --apply`）；改完需重新构建并发布。
- 记忆法（`root` / `mn`）：应用内每个卡片可点「编辑记忆」单独修改/清空；内置词的修改保存在 `DB.MEM` 个人覆盖（随导出记录备份），自建卡组直接写回卡组条目；也可用 AI 助手接口按卡生成。单词卡工具栏与设置页分别有「显示词根记忆 / 显示联想记忆」开关（`cfg.showRoot` / `cfg.showMn`）。
- 应用里内嵌了 `EMBEDDED_DECKS`（教材 228 / 考研 303 / 雅思 7 分 2492 三张卡组，供离线导入；228/303 也补入了部分 `root` / `mn`）；更新 `decks/*.json` 后如需让内置副本同步，需重新构建 `source/index.html`。

## 考试模式（v1.1.0）

- 数据：`DB.EXAM = { cfg:{count,minutes,pass,types,schedule}, current, history, last }`、`DB.WRONG` 错题本；只存本机 `localStorage`，随 JSON 备份导出/导入，重置全部进度清空并恢复默认考试设置。
- 入口：`startExam("daily"|"review"|"wrong")`、`validateExamCurrent()`、`examTick()`、`finishExam(timedOut)`、`renderExam()`、`exportExamCSV()`、`clearExamHistory()`、`clearWrongBook()`。
- 题目：`buildExamQuestions(items)` 由当前 `DATA` 生成；题型 `en2zh`/`zh2en`/`spell`/`cloze`；干扰项来自全词库；`cloze` 无合适例句自动回退到其他题型；拼写接受 `d.alt` 备选拼写。
- 调度：交卷时答对 `reviewOnce(d,"good")` 并移出错题本；答错 `reviewOnce(d,"again")` 并加入错题本；`cfg.schedule=false` 可关闭自动调整（仍记录成绩/错题本）。
- 当日考完：池 = 今日 `newList` + `dueItems()`；`endsAt = min(开始+时限, 今日 24:00)`；跨天未完成在 `validateExamCurrent()` 丢弃不计成绩；当天到点自动交卷。复习测试：池 = `dueItems()`；错题重做：池 = 错题本。
- 记录：最近一次成绩详情存 `DB.EXAM.last`（含题目/答案/错题回顾）；`history` 保留最近 100 次摘要；错题本 `DB.WRONG` 记录 uid/英文/释义/错误次数/时间；答对自动移出。
- 安全：题目/选项/结果/错题/历史等所有动态字段用 `esc()` 转义；无新增网络请求；本地 Node 测试 `verify_exam.js` 覆盖当日考完、复习测试、超时、跨天失效、错题本、成绩 CSV、设置、重置、备份与 XSS。

## 朗读同步 / 已学习 / 考试模式（v2.1.0）

- **朗读同步**：`scopeItems("flash")` 在 `S.shuffled` 时缓存 `S.flashOrder`（key 含 scope/cat/deck），多次调用顺序稳定；`showFlash()` 写 `S.flashUid`；`speakOne` → `speakCurrentFlash()`（speech.js）只读当前 `S.flashUid` 对应词。
- **已学习 UI**：`#flashLearnedPanel`、`#flashLearnedInfo`、`#flashLearnedList`、`#flashLearnedExamBtn`；`renderFlashLearned()` 由 `showFlash()` 调用；清单来自 `todayLearnedItems()`；按钮 `startExam("daily")`。
- **今日学习考试**：`dailyExamPool()` = 今日已学可考词；`startExam()` 对池 `shuffle` 后按题量抽取；每日学习考试试卷只来自已学习清单。
- **考试模式**：`DB.EXAM.cfg.mode` = `dictation` / `writeZh` / `zh2enWrite` / `mixed`；`examModeTypes()` 映射到 `types`；`#examModeSel` 选择；`normExam()` 迁移旧版 types；旧 `en2zh/zh2en/cloze/listen2zh` 保留内部兼容。
- **听写/写中文**：`buildExamQuestion()` 新增 `dictation`（`answer` 英文 + `answerZh` 中文）与 `writeZh`；`examMeaningOk()` 中文义项匹配；`examAnswerCorrect()` 统一判分；`examIsAnswered()`/`saveCurrentSpell()`/`examNext()`/`finishExam()` 支持 `text`+`textZh`；`renderExamQuestionHTML()` 输出 `examSpellInput` + `examWriteZhInput`；`renderExamResultHTML()` 显示英文/中文答案。
- **音量**：speech.js 调 `AndroidTTS.boostVolume()`、网页 `u.volume=1`、`u.rate=.85`；`MainActivity` 新增 `AudioManager`（媒体音量≥90%）、`AudioAttributes`、`Bundle KEY_PARAM_VOLUME=1.0`、语速 0.85。
- **自检**：`verify_v210.js` 覆盖朗读同步/已学习/四种考试模式/听写判分/音量；`build.py --check`。

## 语音 / 朗读（v2.0.0，含版本自检）

- 版本：v2.0.0 / Android versionCode=16；`python build.py --check` 必须通过；发布前核对 EXE/APK 内嵌 HTML 与 `source/index.html` 一致、APK dex 含 `AndroidTTS`/`TextToSpeech`、manifest 含 `TTS_SERVICE`。

- **模块**：`src/js/speech.js`。对外：`speak(text) -> boolean`、`ttsAvailable()`、`speechBackend()`（`android`/`web`/`none`）、`speechBackendLabel()`、`speechNoVoiceMessage()`、`renderSpeechStatus()`。
- **安卓原生桥**：`MainActivity.java` 初始化 `TextToSpeech`（`Locale.UK`，不支持回退 `Locale.ENGLISH`，语速 0.9），通过 `web.addJavascriptInterface(new TtsBridge(), "AndroidTTS")` 暴露 `isAvailable()` / `speak(text)` / `stop()`；`onDestroy` 调用 `stop()`/`shutdown()`；`AndroidManifest.xml` 增加 `<queries>` 的 `android.intent.action.TTS_SERVICE`（Android 11+ 可见性）。
- **Web/EXE/在线版**：`speechSynthesis` + `SpeechSynthesisUtterance`，`lang="en-GB"`，优先选 `en-GB` 音色，其次任意 `en-*`。
- **可用性判断**：`ttsAvailable()` = 有 AndroidTTS 桥或 Web Speech；`buildExamQuestions` 的 `listen2zh` 题型据此决定；无语音时回退其他已选题型。
- **失败提示**：设置页「朗读引擎」显示 `speechBackendLabel()`；「测试朗读」按钮 `#testSpeakBtn` 播放 vocabulary；单词卡 `#speakOne`、考试 `data-eact="play"` 失败时 `toast(speechNoVoiceMessage())`。
- **数据**：只把单个英文单词/短语交给系统 TTS 引擎（或浏览器语音合成）；应用不新增自有服务器/网络请求；系统 TTS 引擎的离线/联网行为由系统与语音包决定（见 `PRIVACY.md`）。
- 旧版本/旧历史：v2.0.0 起 GitHub Release/Tag/分支历史仅保留当前版本；法律文件保留旧授权说明。

## 背诵范围自选 / 我的卡组（v1.6.0）

- **配置**：`DEFAULT_CFG.studyScope = "plan"`；值为 `plan`/`all`/`high`/`core`/`unlearned`/`learned`/`mastered`/`leech`/`deck:<id>`/`builtin:<idx>`。
- **今日入口**：`#studyBookSel` + `#startNewBtn`（文案「开始背诵」→ `startStudy()`）；`renderStudyBookSel()` 列出基础范围、`DB.DECKS` 自建/导入卡组、未导入的内置卡组（`COMMUNITY_DECKS[].inline`）；`startStudy()` 对 `plan` 映射 `todayNew`，对 `builtin:` 调用 `importDeckObj(d.inline)` 后切到 `deck`。
- **单词卡**：`#flashDeckSel`（`renderFlashDeckSel()`）；change 设置 `S.activeDeck`、`S.scope="deck"` 并刷新；`ensureActiveDeck()` 在 `S.activeDeck` 为空或失效时回退到 `DB.DECKS[0]`；`scopeItems`/quiz/test 的 deck 分支使用 `ensureActiveDeck()`。
- **联动**：自选卡组首学的词由 `schedule()` 写 `first`，计入 `todayLearnedItems()`/`dailyExamPool()`/台账/记录；今日计划进度不变。
- 旧版本/旧历史：v1.6.0 起 GitHub Release/Tag/分支历史仅保留当前版本；法律文件保留旧授权说明。

## 今日背诵记录 / 进度（v1.5.0）

- **逐条日志**：`DB.LOG = [{t,u,k,m,action:"learn"|"review",rating,gap,r,src}]`（上限 5000）；`reviewOnce(d,rating,source)` 中写入；`source` 为 `flash`/`quiz`/`exam`，`exam` 不写日志、不写 `DAY.reviewed`；`rateFlash` 传 `flash`、拼写判分传 `quiz`、`finishExam` 传 `exam`。
- **日记录**：`DB.DAY[k].learned` / `reviewed`（唯一 uid）；`todayReviewedUids()` 合并 `DAY.reviewed` 与今日 `DB.LOG` 的 review 记录。
- **今日背诵进度**：`renderTodayProgress()`（由 `renderToday()` 调用）写 `todayProgressInfo`/`todayProgressBody`；`todayRecordsBtn` 切到台账 `records`。
- **今日背诵记录**：`renderLedger()` 的 `records` 分支（`S.ledgerTab="records"`）显示学习/复习日志 + 今日考试 + 快速自测；`exportRecordsCSV()` 导出 `背单词小助手_背诵记录_YYYY-MM-DD.csv`；台账 `data-laction="exportRecords"`。
- **自检修复**：`renderLedger()` 的 `todayNew` 列出额外新学词（`todayLearnedItems()` 减计划词）；`todayReview` 合并 `todayReviewedUids()` 并显示已复习；`exportLedgerCSV()` 新增「今日已复习」列；`todayProgress` 显示额外新学/已复习/可考/已测/本场错词。
- 旧数据：无 `LOG`/`first` 时按默认处理，逐条日志从 v1.5.0 起积累；旧日期只有累计次数。
- 旧版本/旧历史：v1.5.0 起 GitHub Release/Tag/分支历史仅保留当前版本；法律文件保留旧授权说明。

## 学习台账 / 三类考试 / 先考后复习（v1.4.0）

- **学习台账**：导航 `data-view="ledger"`，视图 `#view-ledger`；`S.ledgerTab`（`todayNew`/`todayExam`/`todayReview`/`learned`/`wrong`/`leech`）；`renderLedger()`、`exportLedgerCSV()`；`ldRow/ldFmt`；`#ldTabs` 的 `data-ltab` 与 `#view-ledger` 内的 `data-laction` 由 `bindLedger()` 委托处理。
- **今日已学**：`todayLearnedItems()` = 今日计划中已学词 + `st.first` 为今天的词；`dailyExamPool()` 只返回今日已学且可考词，不再混入 `dueItems()`。
- **考试模式**：`EXAM_MODE_LABEL` = `{daily:"今日学习考试", review:"复习词汇测试", wrong:"错词重试"}`；`EXAM_TYPES`/`EXAM_TYPE_LABEL` 保留听音辨义。
- **先考后复习**：`finishExam()` 写入 `DB.EXAM.round = {mode,date,ts,examId,uids,wrongUids}`；`normExam()` 保留 `round`；结果页按钮 `data-eact="reviewWrong"` / `reviewAll`；`startRoundReview(scope)` 设置 `S.scope = "roundWrong" | "roundAll"` 并切到闪卡；`scopeItems("flash")` 支持这两个范围。
- **first 字段**：`schedule()` 写入 `first: prev.first || t`；学习台账/导出显示首次学习时间。
- 旧版本/旧历史：v1.4.0 起 GitHub Release/Tag/分支历史仅保留当前版本；法律文件保留旧授权说明。

## 记忆算法 / 听音辨义 / 学习报告（v1.3.0）

- **自适应算法**：`DB.S[u]` 新增 `e`（易度 1.3–3.0，默认 2.5）、`gap`（上次间隔/分钟）、`f`（忘记次数）；`easeOf()`、`isLeechState()` / `isLeech()`、`calcNext(step,rating,ease,prevGap)`、`schedule()`；达到最高阶后继续按易度增长，单次上限 365 天；旧数据缺省按 2.5 / 阶梯处理。
- **难词**：`f ≥ 4` 或（`e ≤ 1.6` 且 `n ≥ 3`）；闪卡范围 `leech`（`scopeItems`）；卡片显示红色「难词」标签。
- **复习排序**：`DB.cfg.reviewSort` = `"due"`（默认）/ `"leech"`；`dueItems()` 难词优先按失败次数 + 低易度加权，再按到期时间；设置页 `setReviewSort`。
- **听音辨义**：`EXAM_TYPES` 含 `listen2zh`；`EXAM_TYPE_LABEL.listen2zh`；`buildExamQuestion(d,"listen2zh",pools)`（题目只显示提示与播放按钮，不显示单词）；`ttsAvailable()` 检查 `window.speechSynthesis`，不可用时回退其他题型；`renderExamQuestionHTML` 的 `data-eact="play"` 与 `renderExam` 自动朗读；`readExamCfgFromUI`/`renderExamSettings` 的 `examTypeListen`。
- **报告预测**：`reportData()` 返回 `forecast`（未来 7 天，按 `DB.S.r` 分日）、`eta`（剩余未学 / 每日新词，向上取整）、`unlearned`、`leechCount`；`renderReport()` 写入 `repForecast`/`repForecastInfo`；`reportMarkdown()` 新增「未来 7 天复习预测」「预计学完剩余新词」等。
- 旧版本/旧历史：v1.3.0 起 GitHub Release/Tag/分支历史仅保留当前版本；法律文件保留旧授权说明。

## 学习报告 / 深色模式 / AI 清理（v1.2.0）

- **学习报告**：`renderReport()` / `reportData()` / `reportMarkdown()` / `exportReport()`；数据全部来自本机 `DB.S`、`DB.DAY`、`DB.TEST.history`、`DB.EXAM.history`、`DB.WRONG`；包含概览、近 30 天热力图（`DB.DAY` 每日新学+复习）、掌握度分布、词库分类掌握、近 10 次考试、错题 Top 10、快速自测记录；Markdown 导出文件 `背单词小助手_学习报告_YYYY-MM-DD.md`；不联网。
- **深色模式**：`DB.cfg.theme`（`"light"`/`"dark"`）；`applyTheme()` 设置 `html[data-theme]`、`meta[name=theme-color]` 与按钮/设置页文案；`toggleTheme()` 及设置页 `setTheme` 切换；CSS 用 `html[data-theme="dark"]` 覆盖变量与少量硬编码组件。
- **AI 清理**：`clearAIHistory()` / `clearAIKey()`；只清本机 `DB.AI.history` / `DB.AI.apiKey`；不撤销服务商已收到的请求；导出备份仍清空 Key 与历史。
- **导出文件名**：学习记录/明细/成绩/当前范围/学习报告统一使用新品牌前缀 `背单词小助手_`。
- **安全**：报告/考试/错题动态字段均转义；**不得加入外部 `<script src>`/统计/analytics/广告**（当前 CSP 与隐私政策也禁止；v1.2.0 已清理一次意外的第三方统计脚本引用）。
- GitHub 仓库为 `beidanci-xiaozhushou`（旧仓库链接由 GitHub 自动重定向）；Android 包名、签名、`localStorage` 键（`kaoyan_vocab_app_v5`）与 EXE 解包目录（`KaoyanVocabApp`）保持旧值以保证升级兼容；产品对外名称为「背单词小助手」。**在线版：https://hao-art0916.github.io/beidanci-xiaozhushou/**；旧 WorkBuddy 分享页仍下线。

## 赞赏移除与安全说明（重要）

- **v1.1.0 起彻底移除赞赏**：无入口/页面/`DEFAULT_DONATE`/`renderDonate`/`genDonatePage`/`DONATE` 字段；公开源码/构建产物不含任何收款码/二维码/支付链接；旧 localStorage 的 `DONATE` 在加载时删除并保存，导出时也会防御性删除。
- 如未来要重新开放赞赏：必须按 [`SPONSORSHIP.md`](../SPONSORSHIP.md) 全部条件 + 作者明确书面批准，作为新版本重新实现并重建 EXE/APK/Pages；不得提交旧 QR 源文件/旧截图，也不要在 PR 中重新加入赞赏入口或收款能力。
- 导入卡组/备份/考试动态内容均已转义（防 XSS）；远程卡组索引文件名做白名单；CSP 限制外部脚本/对象/frame；AI 助手有“允许 AI 联网请求”开关（关闭后 `callAI` 拒绝），导出记录清空 API Key 与 AI 对话历史。
- Android：`allowBackup=false`、`dataExtractionRules` 排除备份/迁移、关闭全局明文（仅 localhost/127.0.0.1/10.0.2.2 允许 http 供本地 Ollama，其余 HTTPS）、WebView 关闭 file URL 跨域访问与混合内容、限制非 asset 导航。
- 旧版本 v1.0.0–v1.0.6 的源码/安装包/在线版曾含旧赞赏收款码；v1.0.7 曾保留已关闭占位；v1.1.0 起无赞赏；v1.2.0 起更名为背单词小助手；v1.2.1 起 GitHub 仓库更名并恢复新地址在线版；v1.3.0 起旧版本发布/历史已移除（仅保留当前版本）；旧授权历史见 LICENSE-TRANSITION。旧副本无法追回且其 MIT 授权仍有效（见根 `LICENSE-TRANSITION.md`）。

## 构建 Windows EXE

```powershell
cd source/windows
python -m pip install pyinstaller
python -m PyInstaller --clean --noconfirm 背单词小助手.spec
# 产物：dist/背单词小助手.exe（单文件，内嵌 ../index.html）
```

`launcher.py` 会把 HTML 解包到 `%LOCALAPPDATA%\KaoyanVocabApp\index.html` 后用默认浏览器打开，保证 `localStorage` 的 origin 稳定。EXE 未做商业代码签名，首次运行可能触发 SmartScreen；请核对官方 Release 的 SHA-256（哈希不是签名）并从官方仓库下载。

## 构建 Android APK

1. 把 `source/index.html` 复制到 `source/android/app/src/main/assets/index.html`。
2. 准备 JDK 17、Android SDK（platform 34、build-tools 34.0.0）与 Gradle 8.2。
3. 没有 keystore 时可先构建 debug：`gradle assembleDebug`。
4. 发布版需要**固定 release keystore**，通过环境变量注入（keystore 与密码不入库、不放入公开仓库/公开文档）：
```bash
export KEYSTORE_FILE=/abs/path/release.keystore
export KEYSTORE_PASSWORD=***
export KEY_ALIAS=kaoyan
export KEY_PASSWORD=***
gradle assembleRelease
# 产物：app/build/outputs/apk/release/app-release.apk
```
`versionCode` / `versionName` 在 `source/android/app/build.gradle` 中，**每次发版必须递增 `versionCode`**（当前 17 / 2.1.0）；应用标签为「背单词小助手」，包名保持 `com.kaoyan.vocab` 不变（可覆盖安装，数据不丢）；只要一直使用同一个 keystore，后续 APK 就能覆盖安装升级。构建也可在私有仓库 GitHub Actions 中执行，keystore 通过 Actions Secrets 注入，不进入任何公开仓库；自 v1.0.3 起证书 SHA-256 指纹为：

`F0:E7:B4:7A:D5:E2:9A:D3:88:5E:BC:A8:A8:23:C3:80:F0:8F:81:A3:30:39:0B:AF:0E:74:BF:AB:EA:82:C0:C4`

（请将 keystore 与密码保存于加密离线介质/密码管理器中；不要上传到 GitHub/网盘/群或写进公开文档。丢失后将无法发布可覆盖安装的升级包；若怀疑泄露应更换 keystore（会改变升级链）。）

## 社区词卡与在线版

- 词卡文件放 `decks/`，并在 `decks/index.json` 登记（`name` / `desc` / `tags` / `file`）；应用内词卡广场从 jsDelivr / GitHub Pages（新地址）/ raw 多镜像读取该索引，**新增卡组无需发版**，内置 228/303/雅思 7 分三张卡组可离线导入。
- 在线版由 GitHub Pages 托管：https://hao-art0916.github.io/beidanci-xiaozhushou/ 。更新 `source/index.html` 后需同步到 `gh-pages` 分支（同一份 HTML + `decks/` 文件）；旧 WorkBuddy 分享页仍下线，旧 Pages 地址不再使用。

## 安全与隐私

- 隐私：[`PRIVACY.md`](../PRIVACY.md)；安全：[`SECURITY.md`](../SECURITY.md)；发布：[`RELEASE.md`](../RELEASE.md)；贡献：[`CONTRIBUTING.md`](../CONTRIBUTING.md)、[`CONTRIBUTOR_AGREEMENT.md`](../CONTRIBUTOR_AGREEMENT.md)；待律师确认：[`LEGAL-REVIEW.md`](../LEGAL-REVIEW.md)。
- 报告漏洞请走 GitHub Security Advisories；不要在公开 Issue 贴 API Key/密码/收款码/个人敏感信息。

## 许可

- 作者原创代码与界面（v1.0.7+）：Source-Available License 1.0（见根 [`LICENSE`](../LICENSE)，非 OSI 开源）；旧版本 v1.0.0–v1.0.6 为 MIT（[`LICENSE-MIT-legacy.txt`](../LICENSE-MIT-legacy.txt)）。
- 内嵌词库数据、补充释义与社区词卡：各自原许可（NETEMVocabulary CC BY-NC-SA 4.0 等；详见 [`THIRD-PARTY-LICENSES.md`](../THIRD-PARTY-LICENSES.md)），仅限非商业使用（按各自许可）。
- 本项目整体仅供个人学习使用；商业授权/独立发布授权请通过官方仓库 Issues 联系。
