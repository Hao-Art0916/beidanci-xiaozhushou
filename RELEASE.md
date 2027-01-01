# 官方发布与版本规范（RELEASE）

**最后更新：** 2026-12-30（v2.1.0）

## 1. 官方发布渠道（唯一）

- GitHub 仓库：https://github.com/Hao-Art0916/beidanci-xiaozhushou
- GitHub Releases：https://github.com/Hao-Art0916/beidanci-xiaozhushou/releases
- 在线版（GitHub Pages）：https://hao-art0916.github.io/beidanci-xiaozhushou/
- 源码：仓库 `main` 分支；每个正式版本对应一个 `vX.Y.Z` tag（源码快照）
- 本仓库的 `SHA256SUMS.txt`、Release 说明中的 SHA-256、APK 签名证书指纹

**除以上渠道外的网盘/软件站/镜像/群文件/其他域名/在线页面发布均非官方**。旧版本 v1.0.0–v2.0.0 已从官方 Releases/tags 清理（旧副本与第三方缓存无法追回，见 `LICENSE-TRANSITION.md`）。**旧 WorkBuddy 分享页仍下线；GitHub Pages 在线版已恢复（新地址 `https://hao-art0916.github.io/beidanci-xiaozhushou/`）；旧 Pages 地址不再使用。**

## 2. 版本规则

- 版本号：`vMAJOR.MINOR.PATCH`；每个正式版本递增 Android `versionCode`（当前 v2.1.0 → versionCode 17）。
- `versionName` 必须与 tag 一致；EXE/APK/源码/在线版必须基于同一份 `source/index.html`（构建后校验内嵌 HTML 与源码一致）。
- 每个版本需有 `CHANGELOG.md` 更新、发布日期、源码 tag、Release 说明；重要版本保留仓库/本地的源码快照与校验值。
- 不发布含密钥、收款码、个人邮箱/路径、旧推广素材、未授权第三方内容的构建产物。

## 3. 发布前检查清单（维护者）

1. 代码/数据完整测试（本地 Node 验证脚本：verify_v6/m2/selftest/hub/v106/v107/exam/v112 等）通过；覆盖考试模式、学习报告、主题、AI 清理、导入导出、XSS；
2. 安全/隐私扫描：公开 `source/index.html`、APK 内嵌 HTML、EXE 内嵌 HTML、gh-pages 页面中：
   - **无任何赞赏/收款内容**：无 `赞赏支持` 入口/页面/文案、无 `DEFAULT_DONATE`/`renderDonate`/`genDonatePage` 全局、无 `data:image`/支付 QR base64、无 `weixin://`/`wxp://`/`qr.alipay.com`/`alipay://` 等支付链接；
   - 旧 `DONATE` 本地字段在加载/导出时均被清理（升级不复活旧数据）；
   - 无 API Key/Token/密码/个人邮箱/手机号/真实姓名/本地路径/推广素材；
   - **无外部脚本/统计/analytics/广告/远程字体**（`<script src>` 只能不存在；不得加入第三方统计）；应用名已改为「背单词小助手」，文件名/标签一致；
3. 版本号/日期/CHANGELOG 更新；README/PRIVACY/SECURITY 等文档同步。
4. 源码构建：EXE（PyInstaller）、APK（私有仓库 Actions、固定 release 签名）、gh-pages 在线版（新地址），三者同源 HTML 校验一致。
5. 记录并发布：
   - EXE/APK 文件 SHA-256、大小；
   - APK 签名证书 SHA-256 指纹（当前 `F0:E7:B4:7A:D5:E2:9A:D3:88:5E:BC:A8:A8:23:C3:80:F0:8F:81:A3:30:39:0B:AF:0E:74:BF:AB:EA:82:C0:C4`）；
   - 源码 tag（vX.Y.Z）与发布日期；
   - 官方下载地址（只指向本仓库 Releases）。
6. 上传后重新下载附件校验 SHA-256，确认与本地一致；不随意替换已发布附件；如需修复发布新版本号。
7. 旧版本清理：新版本发布后删除旧 Releases/tags/旧在线版（保留唯一最新公开版本）；历史中不得再出现敏感信息（v1.0.7 已重建干净历史，v1.1.0/v1.2.0/v2.1.0 继续保持）；旧 WorkBuddy 托管仍下线；在线版按新 `gh-pages` 重建/更新。

## 4. 校验与签名说明（重要）

- **SHA-256 哈希**：用于核对文件是否与发布时一致；**不是数字签名，不能单独证明发布者身份**（哈希页/下载渠道也可能被篡改）。请结合官方渠道与签名/指纹核对。
- **Android APK**：使用固定 release keystore 签名；证书主题（`CN=Hao-Art0916, OU=KaoyanVocab, O=Hao-Art0916, C=CN`，不含真实姓名/邮箱）与 SHA-256 指纹见上。keystore/密码不入公开仓库、不出现在构建产物中；保存在作者私有位置（见 `LEGAL-REVIEW.md` 的密钥管理建议）。
- **Windows EXE**：未做商业 Authenticode 代码签名；Windows SmartScreen 可能提示，请核对 SHA-256 与官方 Release；未来如取得代码签名证书将更新此说明。
- **GitHub Release/Pages 完整性**：依赖 GitHub 账号与仓库权限安全；作者建议开启 2FA、最小权限 token、分支/tag 保护（参见 `SECURITY.md`）。
- 在线版与安装包内容可能随 CDN/浏览器缓存短暂不一致；以官方 Release 版本号与 `SHA256SUMS.txt` 为准，等待缓存刷新或使用安装包。

## 5. 旧版本政策

- 官方只支持最新版本；旧版本（v1.0.0–v2.0.0）已下架、无官方更新/支持（当前 v2.1.0）。
- v1.0.0–v1.0.6 旧包含旧赞赏收款码；v1.0.7 曾保留已关闭的赞赏占位；v1.1.0 起入口/页面彻底移除；v1.2.0 起更名为背单词小助手。旧版本中的旧赞赏/旧二维码无法远程停用，请勿使用或传播旧版本；如已安装请导出记录（如需要）后卸载旧版，安装 v2.1.0+。
- 旧版本曾以 MIT 许可发布；MIT 授权不因下架/换许可而撤回（详见 `LICENSE-TRANSITION.md`）。

## 6. 重新开放赞赏/恢复功能

当前 v2.1.0 已彻底移除赞赏入口/页面/代码。任何重新加入赞赏入口、收款码、外部收款链接、备用收款接口的行为，必须同时满足 `SPONSORSHIP.md` 第 3 节条件并获作者明确书面批准，且作为新版本重新发布与验证；不得通过代码/配置默认值/隐藏资源/远程下发等方式绕过。
