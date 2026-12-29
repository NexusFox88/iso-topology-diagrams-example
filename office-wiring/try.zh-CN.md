# 60 秒，能找出接错的端口吗？

[English](try.md) · [查看实际 PR](README.md) · [26 秒录屏](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/C17.mp4) · [中文字幕](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/C17.zh.vtt)

[下载 Trace-C17.zip](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/Trace-C17.zip)，完整解压后打开 **zh.html**。看到机架图时开始计时。Build 02 接入哪台交换机的哪个端口？先在接线图里核对，再揭晓答案。

工单指定 Access B 的 08 号口。打开两份提案，勾选 **Focus on cable endpoints** 放大线标，再逐步重放。整个练习可以离线完成，无需安装编辑器。

## 亲手换一次线

选一个平台下载，核对 [SHA-256 校验值](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/SHA256SUMS) 后完整解压，打开 **Office C17/START.html**。需要 Node.js 22 或更新版本，以及 Git 2.28 或更新版本。

[Mac · Apple silicon](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-darwin-arm64.zip) · [Windows x64](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-windows-amd64.zip) · [Linux x64](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/office-workflow-linux-amd64.zip)

在 **Office C17** 目录逐条执行。练习使用自带的 MCP 服务和独立的本地 Git 仓库，没有远端。Mac 预览版需要 arm64 Node，未经 Apple 公证。若系统拦截，请用上面的免安装练习。

| 命令 | 核对结果 |
| --- | --- |
| `node office.mjs start` | 打开 **Current.html**，C17 从 A08 出发。 |
| `node office.mjs propose` | 打开 **Office/Network/proposal/review.html** 查看候选稿。共享工程仍是 A08。 |
| `node office.mjs mistake` | 应返回退出码 1。B07 接对了交换机，但工单检查不通过。候选稿保持原样。 |
| `node office.mjs review` | B08 通过，其余八条线路和所有设备位置不变。 |
| `node office.mjs accept` | 重新打开 **Current.html**，两张图都显示 B08。 |
| `node office.mjs rollback` | 再次打开页面。新的提交将端口恢复到 A08。 |

想在编辑器里操作，另解压一份并执行 `node office.mjs start`。[安装当前版 VS Code 扩展](https://marketplace.visualstudio.com/items?itemName=NexusFox88.iso-topology)，跳过压缩包内的旧版 VSIX，打开 `Office/Network/office.isotopo.json`。在 Obsidian 桌面版把 **Office** 作为笔记库打开，确认信任后启用内含的插件。从 **Cable schedule** 跳到 **Rack view**，两篇笔记共用同一个工程。关闭编辑器前请先保存自己的修改。

[同事先保存了，怎么找回我的草稿？](recover.zh-CN.md) · [验证旧版能否打开工程](reopen/README.zh-CN.md)

## 在项目里试用 SDK

[下载 SDK 示例](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/SDK-preview.zip)。网页示例自带渲染器。Node 示例需要将 `ISOTOPO_BINARY` 指向桌面包里的 `bin/isotopo`（Windows 为 `isotopo.exe`）。也可以在包含 package.json 的新目录里直接从这次预览版安装同一个包。

```sh
npm install --ignore-scripts https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/nexusfox88-iso-topology-sdk-0.1.0-alpha.2.tgz
```

SDK 压缩包中有完整的 Node、浏览器和 React 示例。桌面包内含 VS Code 扩展 0.1.1、Obsidian 桌面插件 0.1.3 和 CLI 0.29.1+bridge.1。以上下载来自 [GitHub 预览版](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/tag/office-c17-preview.1)。
