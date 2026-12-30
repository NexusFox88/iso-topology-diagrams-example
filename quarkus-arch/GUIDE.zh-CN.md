# 从 Quarkus 应用生成可交互架构图

[下载离线演示](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/quarkus-arch/demo/index.html) · [操作录屏](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/quarkus-arch/walkthrough.mp4) · [等距视图](assets/overview.png) · [平面视图](assets/flat.png)

## 先试一个具体问题

将演示另存为 `parcel.html`，用浏览器打开即可离线使用。若 GitHub 显示源码，可在 [index.html](demo/index.html) 页面点击 **Download raw file**。

![在两种视图里追踪同一条 H2 依赖](assets/views.gif)

打开 Parcel Desk，点 **What depends on H2?**，再点右侧的 ParcelStore。切换到 **Flat**，你会看到同一条依赖仍被选中。返回 **Isometric**，选中状态仍然保留。右侧给出从入口出发的一条最短依赖路径。

`ParcelApi → Dispatch → ParcelStore → H2`

前两条边来自 CDI 注入，最后一条来自 DataSource。这里展示的是构建时依赖。单次请求到底经过哪些方法，需要另外采集运行时数据。按 Escape 或 Reset 可恢复全图。在手机上可以点 Zoom in 后拖动查看。

## 获取示例

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/quarkus-arch
```

后续命令都在这个目录中运行。

## 已有 /q/arch 接口

使用 Python 3.10 或以上版本，确保 PATH 中有 isotopo。下面的示例使用 0.31.0。

```sh
python3 adapter.py http://127.0.0.1:18088/q/arch local-map --strict
```

也可以用自己的端口和路径，或通过 npm 临时加载 CLI，直接读已保存的快照。

```sh
npx --yes --package=@nexusfox88/iso-topology@0.31.0 -- python3 adapter.py snapshots/before.json saved-map --strict
```

打开新目录中的 index.html。下载 SVG 会得到当前投影的完整图。点击 Project 可拿到包含两种视图共用源数据的工程。也可以运行下面的命令继续精修。

```sh
isotopo studio local-map/architecture.isotopo.json
```

重新抓取时另选一个新目录，不会自动合并 Studio 的人工修改。程序不覆盖已有目录。严格模式会拦截残留渲染告警。导出前会比对节点和每条有向边，任何一侧失败都不会发布半套结果。

## 本机没有原型接口

本次实测的 Quarkus 4.0.2 标准包没有提供这个实验接口。示例在独立的开发环境加载固定版本的原型扫描器及路由，省略菜单注册，并对没有 Java 类名的外部数据库节点增加空值保护。没有修改 Quarkus 上游或 iso-topology 主仓库。详细来源和改动见 [英文说明](README.md) 与 [桥接脚本](example/bridge.py)。

实测环境为 macOS arm64、JDK 27、Maven 3.9.11、Python 3.12，Java 编译目标为 21。准备好 JAVA_HOME 和 java、javac、mvn、curl、python3 后，执行以下命令。

```sh
sh example/start.sh
```

首次启动需要下载依赖和六个已固定版本的上游源码文件。默认 Maven 缓存在 example/.maven-local。服务只监听回环地址。另开终端查验。

```sh
curl -fsS http://127.0.0.1:18088/parcels/QK-104
curl -fsS http://127.0.0.1:18088/q/arch > captured.json
python3 adapter.py captured.json first-run --strict
ARCH_URL=http://127.0.0.1:18088/q/arch python3 -m unittest discover -s tests -v
```

正常响应为 `QK-104 | 740 g | 395 cents | DESK-QK104`。抓取结果应包含 7 个组件和 6 条依赖。用 Ctrl+C 停止服务。HTML 文件可以独立离线使用。

## 复现原型的启动故障

先停止应用，执行 `ARCH_SCANNER=original sh example/start.sh`，使用原型的原始扫描器。在另一个终端执行 `curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18088/q/arch`。实测状态码为 500，日志指向 `ArchitectureScanner.java:546`，异常为 `Local name must not be null`。

ParcelStore 注入 DataSource 后，扫描器创建了一个没有 Java 类名的数据库节点。原型在实体关系遍历中把空类名传给了 Jandex。停掉进程，再运行 `sh example/start.sh`，仅跳过这类节点的类查询。重复请求应得到 200，运行 `python3 tests/check_reload.py before` 可核对 H2 节点和查询依赖都在。两次运行都省略了菜单注册，[英文文档](README.md#reproduce-the-scanner-failure) 给出了保护条件和原型代码位置。

## 验证应用改动

保持开发模式运行。以下补丁只适用于随包附带的示例。

```sh
python3 tests/check_reload.py before
(cd example && patch -f -p1 < check-digit.patch)
python3 tests/check_reload.py changed
python3 adapter.py http://127.0.0.1:18088/q/arch with-check --strict
(cd example && patch -f -R -p1 < check-digit.patch)
python3 tests/check_reload.py before
```

需要系统提供 `patch` 命令。若改过 PORT，请在这个终端也导出同一值。检查脚本等待业务响应和依赖图同时更新，避免抓到热重载之前的旧数据。响应末尾会增加 `-5`。对照 [改动前](demo/index.html) 和 [改动后](changed/index.html)，搜索 Tracking，检查它新增的 CheckDigit 依赖。恢复后再请求一次即可触发热重载。

## 数据和边界

适配器接受本机 HTTP、文件和标准输入，不跟随重定向。抓取远程开发环境时请先在可信环境中导出 JSON。原始 details 与 className 不进入浏览页，应用名、组件名、版本、主机名和消息主题仍可能敏感，分享前请检查。

当前限制为 4 MiB、最多 80 个输入组件和 240 条边。重复 ID、悬空端点和自环会报错。密集图仍需人工检查布局，长名称会在图上缩写，侧栏保留完整名称。测试应用的实际输入保存在 snapshots 目录。
