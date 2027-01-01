# 第三方资源许可与署名清单（THIRD-PARTY LICENSES）

本项目的**原创代码、界面、文档与构建脚本**在 v1.0.7 起按 `LICENSE`（Source-Available License 1.0）授权；**下列第三方内容不适用该许可**，其版权与许可归各原作者/权利人，按各自许可证使用。本文件替代并细化 `NOTICE.md`；如与上游许可不一致，以上游许可原文为准。

> 本清单基于仓库当前（v2.1.0）实际使用的数据整理，标注了待确认事项。v1.1.0 考试模式与 v1.2.0 学习报告/深色模式仅基于既有词库与本机数据，未新增第三方数据源；v1.2.0 移除了意外的第三方统计脚本引用（应用不含外部脚本）；v2.1.0 仅做仓库更名/在线版恢复与链接同步，未新增第三方数据。不是法律意见；商业使用前请逐项确认或替换非商业数据。

## 1. 总表

| # | 资源 | 原作者/维护者 | 原始仓库/地址 | 许可证 | 本项目使用文件/字段 | 是否修改 | 署名要求 | 相同方式共享 | 商业使用 | 额外限制/备注 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | NETEMVocabulary | exam-data | https://github.com/exam-data/NETEMVocabulary | **CC BY-NC-SA 4.0** | `source/index.html` 的 `DATA`（5532 主词、96 短语、20 长难句的基础词条/音标/释义/例句/分类/频段等）；部分 `decks/*` | 合并、增补、格式转换、补充释义/词根/联想 | 必须署名+许可链接+标明修改 | 是（改编/衍生按 CC BY-NC-SA 4.0 共享） | **禁止商业使用**（NC） | 数据整体/含该数据的应用不得商业使用，除非取得授权；不能纳入作者商业授权 |
| 2 | ECDICT | skywind3000（Copyright skywind3000） | https://github.com/skywind3000/ECDICT | **MIT** | 补充释义参考（`m2`）；IELTS 词表底稿来源（经 IELTS_Vocabulary） | 参考、人工校订、格式转换 | 保留版权与许可声明 | 否（MIT） | 可以（但合并后的 NC 数据仍受 NC 约束） | 需保留 MIT 许可文本与版权行 |
| 3 | wordroot-analyzer（`enhanced.json`） | sq92/whiteian45-sudo | https://github.com/sq92/wordroot-analyzer | **MIT**（项目声明 `enhanced.json` 基于 ECDICT MIT 整理扩充，词源链为项目自整理） | 主词 `root`（5228 词）、IELTS 词根（1498 词）；`breakdown` 字段 | 抽取、裁剪、清洗 | 保留 MIT 声明/版权/许可文本 | 否（MIT） | 可以（但上游数据来源需确认） | `enhanced.json` 的中文释义/词源链为该项目的整理产物；建议联系上游确认可再分发范围；不要声称本项目原创 |
| 4 | English_Wordroot_Collection | Xekin97 | https://github.com/Xekin97/English_Wordroot_Collection | **CC BY-NC 4.0**（仓库 LICENSE 实际为 CC BY-NC 4.0；GitHub API 可能显示 NOASSERTION） | `decks/ielts-7.json` 的 `root` 备用（581 词） | 裁剪、合并、简化为简短词根/词缀 | 必须署名+许可链接+标明修改 | 否（NC，不要求 SA） | **禁止商业使用** | 属于 NC 数据；不能纳入商业授权；如需商用须替换 581 条或取得授权 |
| 5 | vocabulary-corpus | hubingkang（Copyright hubingkang） | https://github.com/hubingkang/vocabulary-corpus | **MIT** | 主词 `mn`（5511 词）、IELTS `mn`（2426 词） | 抽取、截断（≤200 字符）、合并 | 保留版权/许可声明 | 否 | 可以（按 MIT） | 内容为 AI 辅助生成的趣味记忆，准确性不保证；保留“仅供趣味参考”提示；上游生成来源建议确认 |
| 6 | IELTS_Vocabulary | AndrewYuZhenYu（Copyright YuZhenyu） | https://github.com/AndrewYuZhenYu/IELTS_Vocabulary | **MIT**（其词表基于 ECDICT，MIT） | `decks/ielts-7.json` 2492 词的单词/音标/中文释义底稿 | 过滤人名地名、合并、补充 | 保留 MIT 与 ECDICT 版权声明 | 否（MIT） | 可以（按 MIT） | 不是官方雅思词表；不能称为官方；IELTS 为相关机构商标，仅作描述性说明 |
| 7 | Word Atlas | Word Atlas contributors（designfuchen/word-atlas） | https://github.com/designfuchen/word-atlas | **CC BY 4.0** | `decks/ielts-7.json` 中部分词的释义（164 词）/例句（517 词）（经由 wordroot-analyzer 的 atlas.json 整理） | 抽取、裁剪 | **必须署名**“Word Atlas contributors”、许可链接、标明修改 | 否 | 可以（需署名） | 需保留 CC BY 4.0 署名；不能声称原创 |
| 8 | 教材词汇 228 词卡 | 本项目作者整理（据项目说明来自 13 页教材词汇照片） | 本仓库 `decks/textbook-228.json` | 原创整理部分归作者；**原始教材/照片内容权利待确认** | 228 条词卡（k/m/p/ex/m2/root/mn 等） | 整理、补充 | 作者原创部分按项目许可；原教材内容按其权利 | 待确认 | **待确认**（若含教材原文可能受限） | 请作者补充原始素材来源/授权证明；必要时改写释义/例句或替换 |
| 9 | 考研高频精选 303 条卡 | 本项目作者整理（描述含“真题固定搭配与长难句”） | 本仓库 `decks/kaoyan-303.json` | 原创整理部分归作者；**真题/例句/语料原文权利待确认** | 303 条词卡 | 整理、补充 | 同上 | 待确认 | 待确认 | 需确认真题/语料引用是否适当（合理引用范围/授权）；必要时替换 |
| 10 | PyInstaller（EXE 打包工具及 bootloader） | PyInstaller 项目 | https://pyinstaller.org | GPLv2+ with bootloader exception（以实际打包组件为准） | Windows EXE 构建 | 否 | 按 PyInstaller 许可要求（发布时附第三方声明） | 详见其许可 | 详见其许可 | 本审计未逐条核对构建工具许可；发布 EXE 时保留其许可声明；建议律师/工具方确认 |
| 11 | Android/Gradle 构建工具 | Google/Android/Gradle 等 | 官方站点 | 各自开源许可 | APK 构建环境 | 否 | 按各自许可 | — | — | 构建工具不随源码直接分发；APK 内仅 `classes.dex`/assets/资源 |

## 2. 必须随分发保留的署名/许可文本

在公开仓库、应用内说明或随附文档中保留以下署名与链接（建议不删减）：

- **NETEMVocabulary**（exam-data）— CC BY-NC-SA 4.0，来源 https://github.com/exam-data/NETEMVocabulary ，注明本项目对其进行了合并、增补与格式转换。
- **ECDICT** — MIT，Copyright skywind3000，来源 https://github.com/skywind3000/ECDICT 。
- **wordroot-analyzer** — MIT，来源 https://github.com/sq92/wordroot-analyzer （`enhanced.json` 基于 ECDICT 整理扩充）。
- **English_Wordroot_Collection** — CC BY-NC 4.0，来源 https://github.com/Xekin97/English_Wordroot_Collection 。
- **vocabulary-corpus** — MIT，Copyright hubingkang，来源 https://github.com/hubingkang/vocabulary-corpus 。
- **IELTS_Vocabulary** — MIT，Copyright YuZhenyu，来源 https://github.com/AndrewYuZhenYu/IELTS_Vocabulary （基于 ECDICT）。
- **Word Atlas contributors** — CC BY 4.0，来源 https://github.com/designfuchen/word-atlas 。

建议在仓库保留各上游许可原文副本（如 `licenses/` 目录）或在 NOTICE 中附完整 MIT/CC 文本；本文件后续可由维护者补充完整原文。此前的 `NOTICE.md` 作为简要索引保留并指向本文件。

## 3. 待确认与风险项

1. `enhanced.json`（wordroot-analyzer）与 `vocabulary-corpus` 的中文释义/词源/联想内容部分为项目整理或 AI 辅助生成，建议向上游确认数据来源与可再分发范围；不要将第三方整理内容声称为作者原创。
2. `decks/textbook-228.json` 与 `decks/kaoyan-303.json` 的原始素材（教材照片、真题长难句/固定搭配）权利归属未证；请提供来源或对相关原文做改写/替换。
3. 所有 **CC BY-NC / CC BY-NC-SA** 数据（NETEMVocabulary、English_Wordroot_Collection，以及可能涉及的教材/真题内容）**仅限非商业**；本项目整体按非商业免费分发。未来如要商业授权，必须先取得相关权利人授权或完全替换/隔离该类数据。
4. IELTS 是相关考试机构/权利人的标识，本项目“雅思 7 分核心词汇”仅作学习用途的描述性说明，不代表官方或关联；商业宣传时注意避免商标误用。
5. 本文件不是法律意见；具体许可兼容性、署名格式、相同方式共享范围请由律师确认。
