# 我在改设备名，同事已经把线换了，怎么保留两边的修改？

[English](recover.md) · [下载示例](try.zh-CN.md) · [用旧版打开工程](reopen/README.zh-CN.md)

你在 Obsidian 里把 **Build 02** 改成了 **Build 03**，还没保存。同事在 VS Code 里把 C17 从 A08 换到了 B08。你的草稿里仍然是 A08。直接用它覆盖同事的文件，网线就会接回即将停机的交换机。

## 先留一份可以退回的工程

已有项目要连同本地素材、引用它的笔记和旧版编辑器一起备份，放在笔记库以外。练习时，请重新解压一份[桌面预览包](try.zh-CN.md)，在 **Office C17** 目录执行一次 `node office.mjs start`。命令行提案练习请另用一份。

当前版本请看 [VS Code](https://iso-topology.beauty/zh/integrations/vscode) 和 [Obsidian](https://iso-topology.beauty/zh/integrations/obsidian) 指南。复现下方的历史录屏使用的是 VS Code 扩展 0.1.1 和 Obsidian 桌面插件 0.1.3，共享 `Office/Network/office.isotopo.json`。如果需要用 Studio 0.29.1 查看，请打开**副本**。这一版的实时编辑器可能会在打开文件时改写 Windows 换行符。[只读兼容检查](reopen/README.zh-CN.md)使用命令行渲染器处理临时副本。

## 复现一次保存冲突

1. 在 Obsidian 打开 **Office** 笔记库。确认信任后启用随包插件。在 **Cable schedule** 里点 **Edit shared project**，选中 **Build 02**，将 **Label** 改为 **Build 03**，点 **Preview change**。保持草稿打开，先别保存。
2. 在 VS Code 打开 **Office C17** 文件夹，右键点击 `Office/Network/office.isotopo.json`，选择 **Open as Diagram**。选中 **C17 · A08**，把 **From** 改为 **Access B · Right port**，**To** 改为 **Build 02 · Left port**，**Label** 改为 **C17 · B08**。点 **Apply edit** 并保存。
3. 回到 Obsidian 点 **Save**，展开 **Compare changes**。左边是你改的名字，右边是同事保存的接线变更。

![Obsidian 左侧显示草稿中的设备改名，右侧显示已保存的 B08 换线。](reopen/compare.png)

## 两边的改动都保留

点 **Save a copy**，记下界面给出的文件名。通常是 `Network/office-draft.isotopo.json`，遇到重名会自动加编号。示例库的 Git 规则会忽略这些草稿，请另外备份。原来的笔记仍然引用 `office.isotopo.json`。

点 **Open latest**，先确认 C17 已经接到 B08，再手动把设备名改成 **Build 03**，预览并保存。此时两个编辑器里都应该看到 **Build 03** 和 **C17 · B08**。

| 核对位置 | 设备名 | 端口 |
| --- | --- | --- |
| 单独保存的草稿 | Build 03 | A08 |
| 同事换线后的共享工程 | Build 02 | B08 |
| 重新改名后的共享工程 | Build 03 | B08 |
| 在同一个 Obsidian 编辑窗口里点 **Undo** 再点 **Save** | Build 02 | B08 |

如果共享工程被移动，保留草稿，找到并重新打开原文件再改名。如果副本没保存成功，点 **Keep editing**，备份完成前先别关窗口。

## 核对旧版和回退

- **确认旧版本能画。** 按[稳定版 CLI 检查步骤](reopen/README.zh-CN.md)分别核对两个文件。两版画出来相同，还要单独查工单。接错到 B07 也能连通同一台交换机。
- **只撤销改名。** 在同一次 Obsidian 编辑中点 **Undo** 再点 **Save**，保留同事的接线。回到 **Rack view** 复核。
- **撤销命令行练习中的换线。** 仅在另一份刚用 `node office.mjs accept` 提交 B08 的练习包里操作。关闭编辑器，在 **Office C17** 执行 `node office.mjs rollback`，再打开 **Current.html**。新的本地提交会恢复 A08，之前的报告保留当时的画面。

其他工程或暂时无法识别的版本，请使用创建它的旧版编辑器打开备份，核对完差异前保留改过的副本。

[Windows 和 Linux 的复跑记录](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52284025881)覆盖两版渲染、单独保存的草稿和本地回滚。上面的双编辑器冲突在 Apple 芯片 Mac 上实测，使用 VS Code 1.147.0 和 Obsidian 1.13.7。
