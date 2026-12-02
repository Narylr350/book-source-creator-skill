# 阅读源码行为记录

本文件只记录已从阅读源码或明确实现行为确认的边界。官方教程可确认的规则放在 `official-rule-pack.json`，validator 限制放在 `validator-integration.md` / `validation-policy.md`。

## Jsoup 选择器边界

阅读 HTML 规则使用 Jsoup 解析 CSS selector，不支持 jQuery 扩展选择器，例如 `:contains()`、`:has()`、`:eq()`、`:visible`。

处理方式：用标准 CSS 定位节点，再用 `@text`、`@href`、`<js>` 或后处理规则过滤。

## `@css:` 多 action 链限制

`@css:` 模式下多 action 链容易把前面的 `@href` / `@text` 当成 selector 的一部分。需要链式处理时，优先使用普通规则 action + `##$##<js>` 或明确的 JS 后处理。

## User-Agent 完整性

书源 header 里的 User-Agent 必须是完整浏览器 UA。截断的 UA（如只有 `Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36`）缺少引擎名和版本号，会被反爬系统识别为非标准客户端。

完整 UA 模板：`Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36`

反爬系统检查 UA 完整性是常见行为。书源 header 不应截断浏览器 UA，必须保留 `(KHTML, like Gecko) Chrome/... Safari/...` 后半截。

## TLS 指纹

部分站点（如刺猬猫）通过 TLS 握手特征（JA3）区分真实客户端和自动化工具。PC JVM 的 JSSE TLS 指纹与 Android BoringSSL 不同，会被识别为爬虫。validator 改用 curl（OpenSSL）发 HTTP 请求绕过此检测。书源规则不涉及 TLS——这是 validator 的运行环境问题，不是书源配置问题。

## WebView 脚本的等待返回值

社区版 `BackstageWebView.EvalJsRunnable.handleResult` 对 JavaScript 返回的 `null` 重试，按 200、400、600、800、1000ms 递增后保持 1000ms，超过重试上限报错。空字符串序列化为 `""`，属于有效结果，会立即结束等待。

`webJs` 在网页环境运行，不等于 Rhino 执行环境。社区版 `3.26082823` 的 App 实测确认：DOM 未就绪时返回 `null` 可等待，调用 `java.sleep()` 则报 `java is not defined`。不要通过同步循环阻塞网页加载；最终仍需实际 App 验证。

源码位置：[BackstageWebView.kt](https://github.com/LegadoTeam/legado/blob/master/app/src/main/java/io/legado/app/help/http/BackstageWebView.kt)。

## 记录原则

- 没有源码或实现证据的经验不写入本文件。
- validator 兼容建议不写入本文件。
- 站点历史样例不写入本文件。
