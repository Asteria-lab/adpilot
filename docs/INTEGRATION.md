# AdPilot v1.4 · 面试演示与复现

[在线案例](https://adpilot-lab-1225.bch5n9tcdn.chatgpt.site) · [在线工作台](https://adpilot-lab-1225.bch5n9tcdn.chatgpt.site/demo.html)

## 90 秒演示

1. iOS 拉新目标 50 元，当前 78 元。先检查回传完整性。仅改完成标记时，成本仍是 78 元。模拟补回 300 次激活后，成本降至 47.73 元。这是假设分析，真实补回量未知。
2. 打开安卓拓量，按先 CPC 后 CVR 的顺序解释成本从 40 元升到 64 元。两项分别贡献 −0.30 和 +24.30 元。转化率下降值得优先查，无法直接判定素材或商店页有问题。
3. 本机进入内置样例的安卓拓量诊断详情，点「请求本机 Qwen 排查」。展示模型候选、日志编号和人工复核。模型没有预算操作权限。若它建议先看流量结构，可按版位分层验证转化率变化，再查下载和安装漏斗。

## 复现本机版

Windows x64，Python 3.12 或以上，新电脑从解压后的 AdPilot 根目录运行。安装脚本从 ModelScope 的 Qwen 仓库和 llama.cpp 官方 GitHub Release 下载约 519 MB，校验 SHA-256 后放入 local-data。已安装的电脑直接运行最后一行。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe setup_model.py
.\.venv\Scripts\python.exe verify_model.py
.\.venv\Scripts\python.exe eval_local.py
.\start_local.cmd
```

打开 http://127.0.0.1:8764/ ，Ctrl+C 停止。默认仅监听回环地址。start_local.cmd 选择 CPU 推理并阻止转向云模型。设置环境变量 ADPILOT_DISABLE_MODEL=1 后重启可禁用模型。前端将导入与假设情景标出，服务端按请求字段过滤，未做用户认证或样本来源证明，勿把本地服务暴露到公网。

## 模型评测

Qwen2.5-0.5B-Instruct Q4_K_M，llama.cpp b13710，温度 0。规则计算指标与风险，模型在限定编码中选一项，后端再校验，异常回退。日志记录选择、模式、原因和耗时。此模式不使用外部模型规划，工作流按本地工具依赖执行。公网演示只运行浏览器逻辑与过往实验记录。

本次独立运行 evaluation/b12.csv 的 12 个合成案例，结果见 evaluation/qwen-local.json。12 次都返回合法编码，6 次符合预设优先级，与固定首选策略逐例一致。第 02 例模型选择商店页，参考答案要求先拆流量结构。小样本无法证明模型提高业务效果。后续可以增加渠道分层反例，在未参与调试的新样本上比较优先级命中率与回退率。旧版 TRAE 两次记录与本轮分开统计。

## 本地 MCP

```powershell
.\.venv\Scripts\python.exe verify_mcp.py
.\.venv\Scripts\python.exe print_mcp_config.py
```

第一行通过官方 MCP ClientSession 启动独立 stdio 进程，检查握手、发现、调用和错误处理。第二行生成当前路径对应的 MCP 客户端配置，可将 AdPilot 项合并到 TRAE 的 mcpServers。移动目录后重新生成。未更改全局客户端设置。

| 工具 | 验收点 |
| --- | --- |
| overview | 一天消耗 19,496 元，409 次激活，一条待回传 |
| rank_channels | 七天巨量引擎消耗 64,424 元 |
| callback_compare | 三种情景 CPA 分别为 78、78、47.73 元 |
| explain_android | 两项贡献合计 24 元 |

工具只读内置 CSV，不访问个人数据库。测试还覆盖非法周期、未知渠道与未注册的预算修改工具。公开站点不提供 MCP 入口。
