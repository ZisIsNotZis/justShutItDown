# <img src="docs/images/shop-icon.svg" width="46" alt=""> 你还是关店吧

「往杯子里加茶、加糖、加水果，有多难？」早上七点，烧水机还在纸箱里。跟劝你关店的主播打了赌，今天先争取把第一杯卖出去。

**[▶ 浏览器直接开店](https://zisisnotzis.github.io/justShutItDown/)**　·　[下载离线试玩包 0.0.393](https://github.com/ZisIsNotZis/justShutItDown/releases/download/v0.0.393/justShutItDown-0.0.393.zip)　·　[操作手册](docs/manual.md)　·　[反馈问题](https://github.com/ZisIsNotZis/justShutItDown/issues/new)

中文第一人称三维茶饮店模拟。做一杯西瓜茉莉，学会边放茶边捣瓜，再和员工一起应付两百杯。需要支持 WebGL 2 的桌面浏览器、键盘和鼠标。

[![第一天在茶阀下接茶，点击进店](docs/screenshots/first-shift-preview.jpg)](https://zisisnotzis.github.io/justShutItDown/)

## 第一杯

点「签了，开店！」。按 **T** 对准封条，左键拆箱。WASD 移动，左右键各管一只手。跟着黄框走，H 开关提示，Esc 暂停。锁鼠困难可勾「免锁鼠标」。[看看交出第一杯的画面](docs/screenshots/first-handoff.jpg)

| 想怎么玩 | 从哪里开始 |
| --- | --- |
| 网页单机 | [打开游戏](https://zisisnotzis.github.io/justShutItDown/)，无需安装。刷新后在同一浏览器继续。 |
| 离线单机 | 下载试玩 ZIP，解压到固定目录，打开「你还是关店吧.html」。 |
| 直接接两百杯 | 在单机「载入备份」选择 ZIP 里的「验收/双百杯开工.json」，点「只试做，不替换」。 |
| 两个人合开 | 主机安装 Node 24，在解压目录运行 `node 双人开店.mjs`。两台电脑在可信内网加 `--lan`。[双人说明](docs/manual.md#双人当班) |

**保住进度**　网页和离线文件的存档分开。换入口、移动文件或清理浏览器前，先按 Esc 导出存档，再从另一个入口载入。不要公开双人席位链接。

## 从源码运行

使用 Node 24。在项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

`npm test` 运行规则测试，`npm run build` 生成离线 ZIP，`npm run build:pages` 生成可部署到子路径的网页单机版。GitHub 的 Source code 压缩包需要构建，只想玩请下载[发布包](https://github.com/ZisIsNotZis/justShutItDown/releases/tag/v0.0.393)。

| 位置 | 内容 |
| --- | --- |
| [src](src) · [training](training) | 游戏逻辑、场景和 21 段实操课 |
| [tests/unit](tests/unit) · [tests/browser](tests/browser) · [fixtures](fixtures) | 规则、浏览器回放与测试存档 |
| [scripts](scripts) · [tools](tools) | 构建、整验、经营模拟与测量 |
| [docs](docs) · [看板](dashboard.html) | [手册](docs/manual.md)、[研究记录](docs/research.md)、[验收证据](docs/acceptance.txt)和实拍素材。看板请在本地直接打开。 |

[更新记录](CHANGELOG.md) · [参与测试](CONTRIBUTING.md) · [安全反馈](SECURITY.md) · [权利说明](LICENSE)
