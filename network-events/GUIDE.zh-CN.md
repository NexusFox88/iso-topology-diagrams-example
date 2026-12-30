# 网络拓扑与事件流

在浏览器打开 [index.html](index.html) 即可离线查看。用底部的状态名定位某一步，按左右键切换。选中节点后切换 Flat 与 Isometric 可保留焦点，Esc 清除选择。点击播放恢复动效。桌面右上角可导出当前工程、SVG 和网络案例的 Mermaid 源码。也可以直接看 [43 秒录屏](movies/atlas.mp4)。

## 从哪张图开始

| 实验 | 看什么 | 文件 |
| --- | --- | --- |
| C17 换线 | 从 A08 移到 B07 和 B08 的设备级关系相同，工单只接受 B08。检查其他 11 条线和 9 台设备 | [原始](maps/wire0/) · [错误端口](maps/wire1/) · [通过](maps/wire2/) · [线缆表](evidence/approved.csv) |
| 双链路 | 本机 HTTP 代理按顺序重试。关闭主监听端口，让备用路径接手，然后重新绑定主端口。每阶段请求 3 次 | [主路](maps/wan0/) · [故障](maps/wan1/) · [恢复](maps/wan2/) · [应答](evidence/wan.json) |
| 混合云 | 固定目的地址 10.42.8.21，在 VPN A 的 /24 和 B 的 /16 间做最长前缀匹配。第二个地址 10.42.19.42 只匹配 B | [双通](maps/vpn0/) · [撤销 A](maps/vpn1/) · [无路由](maps/vpn2/) · [路由结果](evidence/vpn.json) |
| 订单风控 | PaymentService 从订阅 OrderCreated 改为 FraudCleared。库存和通知依旧消费原事件 | [原版](maps/catalog0/) · [新版](maps/catalog1/) · [仅付款上下两跳](focused/payment/) |
| 两个团队的事件版本 | 核实未固定版本的发送端与指定 v1 的接收端。检查缺失事件报告 | [联邦样例](maps/upstream0/graph.json) |

这些实验使用本地清单、回环网络、离线路由表、SDK 生成的目录和上游样例。Fiber、LTE 代表回环代理，VPN 示例仅计算前缀选择，无运营商实测、AWS 资源或生产消息。节点图标来自 iso-topology 的内置图形。

## 编辑一张图

先复制一份工程以保留原件。运行以下命令打开 Studio。

```sh
cp maps/catalog1/diagram.isotopo.json my-order.isotopo.json
isotopo studio my-order.isotopo.json
```

每个状态只有一个工程。top.svg 和 iso.svg 由同一份工程生成。map.json 记录节点、边、显示高亮和两种投影的诊断。动效由 package_demo.py 沿 SVG 的真实连接路径叠加。C17 高亮表示工单对象，流动短线表示所选路径或事件方向。独立动图依赖 SVG CSS 动画，支持减少动态效果偏好。Studio 中修改工程后需要重新导出，网页不会自动写回网络清单或 EventCatalog。

## 独立运行 EventCatalog 适配器

此原型对应 [EventCatalog #3055](https://github.com/event-catalog/eventcatalog/issues/3055)。它通过 SDK 读取本地目录，无需启动 Astro 站点。使用你有权读取和导出的目录。每次指定一个新目录，导出内容包含服务、版本、事件和关系，分享前请检查。

复验环境为 Node 24.8、Python 3.12、iso-topology 0.31.0、EventCatalog SDK 2.35.0、Mermaid 13.0.0。将 isotopo 加入 PATH，若需 PNG，再安装 resvg 0.47。以下命令均从解压后的目录执行。

```sh
npm ci --ignore-scripts
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
node adapter.mjs catalog/after --resource services/PaymentService --depth 2 --stdout > payment.mmd
node adapter.mjs catalog/after out/order
node adapter.mjs catalog/after out/payment --resource services/PaymentService@2.0.0 --depth 2 --png
node adapter.mjs catalog/after out/event --resource events/OrderCreated --depth 1
node node_modules/mermaid/dist/cli.js render out/event/events.mmd --format svg > out/event/events.svg
```

只需 Mermaid 时，用 Node 运行 --stdout 这一行即可，诊断写入标准错误流。执行 python3 tests/ports.py 可单独复测只改插孔编号的对照组。

把 catalog/after 换成自己的目录根路径即可。输出 graph.json、events.mmd、可编辑工程、map.json、两种 SVG 和两种动态 SVG。可选 PNG 宽 1920 像素。查看 map.json 中 top 和 iso 的告警，尤其注意长名称和高扇出场景。

- 读取各服务的最新版本及其 sends 和 receives 指向的事件。精确版本按声明匹配，范围和未固定引用取匹配的最高语义版本。服务 ID 跨版本稳定，事件 ID 含版本。服务版本参数只匹配已加载的最新服务。
- 默认严格校验整个目录。缺失事件时停止，使用 --allow-missing 会在 graph.json 的 omitted 中列出未解析关系。可视化被关闭的资源会跳过。重复边会被拒绝。此版聚焦服务与事件，尚不处理命令、查询、通道、域和系统图。
- --resource 支持 services/ID 或 events/ID，可追加 @版本。--depth 按两个方向取邻域，1 至 8 跳，默认 2 跳。保留边原本的方向。限制为 50 个节点及 120 条关系。示例使用手工构图，其他目录使用依赖分层。输出不复刻上游 React Flow 画布。
- [订单目录](catalog/) 用 seed.mjs 和真实 SDK 写入。evidence/payment-before.ec 与 payment-after.ec 可用 EventCatalog CLI 1.4.9 在对应目录执行 eventcatalog export --resource service --id PaymentService --stdout 复核。
- [官方联邦目录](https://github.com/event-catalog/eventcatalog/tree/f33485ac14b187b363e771523120ccebe8f5d1c3/examples/federation) 的两个团队共四个资源文件。测试只取其 services 下的 index.mdx。付款方未固定版本，按本适配器规则解析到 v2。履约方固定 v1，且 shipment-dispatched 在这组文件中缺少定义。此差异仅说明所选元数据和解析规则，并不能判断线上消息投递是否正常。使用该提交的本地源码运行 python3 tests/federation.py /path/to/eventcatalog 可重现。

## Mermaid 与回归检查

[Mermaid #1227](https://github.com/mermaid-js/mermaid/issues/1227) 讨论了网络接口及物理布线。三个网络案例都保留两套真实 Mermaid 源码。architecture.mmd 使用 architecture-beta 的方向端口并将工单信息写入注释。flow.mmd 用边标签展示线缆编号和目标端口。两者由同一组设备与边生成，适合对照。这里没有向 Mermaid 注册新语法，也不解析任意 Mermaid 文件。

```sh
python3 labs.py
python3 render.py all
python3 mermaid.py
python3 package_demo.py
python3 tests/check.py
```

检查包括项目校验、端点顺序、动态路径数、工单正反例、本地探针结果、事件版本、缺失引用、输出目录保护与两次独立 SDK 导出。录屏是浏览器实录，离线页面只内嵌预设状态。Source Sans Pro 授权随包附上。
