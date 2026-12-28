# 改过的工程还能用旧版打开吗？

[English](README.md) · [处理两个人同时编辑的冲突](../recover.zh-CN.md)

这项检查适用于已在[桌面练习包](../try.zh-CN.md)里执行过 `node office.mjs start` 的用户。脚本会临时复制工程，用稳定版和预览版分别渲染平面图、等距图，逐字节比较两份结果，最后再次检查原文件。

需要 Node.js 22 或更新版本。支持 Apple 芯片 Mac、Windows x64 和 Linux x64。下载或克隆本仓库，在 `office-wiring/reopen` 目录执行以下命令，把最后一个参数换成解压出的 **Office C17** 目录。

```sh
npm ci --ignore-scripts --no-audit --no-fund
node check.mjs "/path/to/Office C17"
```

首次运行会从 GitHub 下载固定版本的 CLI 0.29.1。预览版程序必须与 `office-c17-preview.1` 中的文件匹配。两版都在本地渲染。如果还在用 Node SDK，保留 `ISOTOPO_BINARY` 指向预览版的配置，稳定版不支持该桥接协议。

检查在 Obsidian 里单独保存的草稿时，在最后加上 **Save a copy** 实际显示的文件名。

```sh
node check.mjs "/path/to/Office C17" office-draft.isotopo.json
```

| 结果 | 含义 |
| --- | --- |
| Original A08 | 与初始文件完全一致。 |
| Approved B08 | 与工单批准的文件完全一致。 |
| Custom snapshot | 与两个已知版本均有差异，需核对改动和线标。 |
| Stable and preview SVGs match | 两种视图的 SVG 分别一致。工单要另外检查。 |

遇到不一致时保留两份文件，用创建工程时的编辑器打开备份。自己添加过本地素材的工程需要保留完整目录，并用原来的渲染器加载那些素材。

[下载测试工作流](../../.github/workflows/office-downloads.yml)在全新解压的练习目录里创建本地提交并回滚。已有练习工程只运行 `check.mjs`。
