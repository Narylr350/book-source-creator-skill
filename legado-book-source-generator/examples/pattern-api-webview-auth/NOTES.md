# 教训：API + WebView 正文 + 登录态站点

来源：实测记录（Android Probe + App 真机验证）

## 必须做

- **WebView 必须写在 chapterUrl 上**。Legado 只看 chapterUrl 的 webView 选项。`ruleContent` 设了 webView 但 chapterUrl 没写 = 无效。正确写法：`/book/{{$.id}},{"webView":true}` 或 `href##$##,{"webView":true}`。
- **webJs 与 Rhino 是两个运行环境**。在社区版阅读 `3.26082823` 实测中，网页脚本调用 `java.sleep()` 会报 `java is not defined`；DOM 未就绪时应返回 `null`，由 App 重试。空字符串会被当成有效返回值，不用于等待。对应源码位置是 `BackstageWebView.EvalJsRunnable.handleResult`。
- **正文是 SSR 时就别用 webJs**。如果 HTML 里已经有正文（如 `#J_BookRead .chapter@textNodes`），直接用 CSS 选择器。webJs 在验证码页面空转会超时。
- **按站点实际存储位置读取登录态**。Cookie 为空不能证明网页未登录。本例的认证保存在 WebView localStorage 的 `auth_token`；请求返回 401 时，通过 `loginCheckJs` 同步至 App 私有登录头并只重试一次。正常请求复用登录头，不每次启动 WebView。示例不包含真实凭据。
- **isVip 检测**：`@js:result.outerHtml().includes('icon-lock')`。防止用户点到付费章报错。
- **JSON API 不需要 WebView**。搜索/详情/目录走 JSON API 的，不要在这些 URL 上加 webView——只加在 chapterUrl 上。
- **验证环境与使用环境一致**。本例由社区版阅读内置登录页和 App MCP 验证；Probe 的 CookieJar 不代表 App 的 localStorage 状态。不要把桌面或 Probe 的登录状态直接当作 App 已登录证据。

## 不要做

- **WebView 不解密**。正文 API 返回 AES-GCM 密文，页面 JS 自行解密后渲染到 DOM。书源只负责从 DOM 提取，不负责解密。不要分析加密算法。
- **三层反爬是叠加的**：Cloudflare → 百度/360 验证 → Geetest 滑块。前两层 Cookie 能过，滑块必须人手。按 validator / record-validation 证据收敛为 failed、degraded 或需 App 实测，不手工标 `passed`。
- **不要反复观察同一反爬入口**。Browser MCP 连续导航可能累积触发风控。首次取得页面和网络证据后复用已记录事实；登录 Cookie 按既定流程持久化。

## 登录优先级

修复 App 内已有书源时，先检查该 App 的登录页状态及实际认证存储位置，再对照认证请求；只报告状态或键名，不导出凭据。生成任务仍按所选目标的验证后端执行。
