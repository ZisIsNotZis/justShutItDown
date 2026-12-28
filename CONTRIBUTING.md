# 一起试店

[报告问题或提建议](https://github.com/ZisIsNotZis/justShutItDown/issues/new)。请写明试玩包版本、系统、浏览器、单机或双人、当时手里拿着什么、做了哪一步、预期与实际结果。截图请遮住席位链接。安全问题按 [SECURITY.md](SECURITY.md) 私下提交。

调整代码前请先在 Issue 说明要解决的玩家问题，避免重复劳动。用 Node 24，执行 `npm ci` 和 `npm run dev`。规则变化要补回归用例。提交前运行 `npm test` 和 `npm run build`。安装 Chromium 后从空目录运行 `node /绝对路径/check-offline.mjs`，避免覆盖仓库中的实拍图。

请说明验证过的玩家路径和仍未验证的部分。仅提交有权分享的原创改动。不要提交个人进度、主机数据、密钥或构建目录。
