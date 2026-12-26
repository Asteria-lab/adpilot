# AdPilot · 手游买量智能投放工作台

一个可离线运行的求职原型。使用虚构数据，没有媒体授权、真实投放、线上客户或收益结论。

## v1.5：知识库、LangGraph 审批与工程化

[在线 v1.5 作品页](https://adpilot-lab-1225.bch5n9tcdn.chatgpt.site) · [在线知识库与模拟审批](https://adpilot-lab-1225.bch5n9tcdn.chatgpt.site/desk.html) · [验收记录](docs/V15-ACCEPTANCE.md)

- **知识库**：10 张中文知识卡，BM25 风格词法检索、固定卡片依据和拒答。
- **LangGraph**：检索 → 生成建议 → interrupt 人工审批 → Command resume → SQLite 保存状态。支持流程 ID 恢复与同决策幂等。
- **评测**：60 条开发回归（含 10 拒答）；另有 TRAE 8 个评测案例真实 Qwen 运行记录。不是生产效果或独立盲测。
- **部署**：Docker/Compose 配置与 GitHub Actions。Docker 仅配置，当前设备未安装引擎。
- **演示**：在线版浏览器模拟审批，本机版真正运行 LangGraph、SQLite、Qwen 和 MCP；没有媒体账户权限。

本机规则模式快速开始（Python 3.12+）：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8764
```

打开 http://127.0.0.1:8764/desk.html 查看审批。Docker 环境可运行 `docker compose up -d --build --wait`，默认规则模式；通过 `docker compose down` 停止。不在公网开启本地 API。真实模型安装见下。

## 源码结构

- api/：FastAPI、指标规则、模型、BM25、LangGraph
- web/：本机工作台和知识库审批页
- showcase/：公开作品页的静态源文件，可使用 Python HTTP 服务打开
- sample/：合成数据；evaluation/：评测案例和独立实验
- tests/：前后端回归及审批状态测试
- .github/workflows/ci.yml：拟启用 CI；Dockerfile 与 compose.yaml：单机容器方案

## v1.4 本机推理与 MCP

[公开作品页](https://adpilot-lab-1225.bch5n9tcdn.chatgpt.site) · [本机操作与实测记录](docs/INTEGRATION.md)

已安装模型的本机双击 start_local.cmd，打开 http://127.0.0.1:8764/ 。新电脑先按集成说明安装。下方 8000 端口是原规则模式。

## 第一次打开

1. 解压后，用 TRAE 打开包含本文件的 AdPilot 根目录。v1.3 先读 docs/WORKFLOW.md，点击「生成投放日报」或「智能问数」。docs/EVAL.md 包含两轮诊断评测。原始回传和复核演示见 docs/RUN.md。
2. 双击 web/index.html 可以离线操作。选「导入数据」尝试 sample/duplicate.csv，再换成 sample/adpilot.csv，点击确认。
3. 对比「星海远征 · 安卓拓量」和「星海远征 · iOS 拉新」。在第一条诊断底部选择「采纳模拟方案」，写一句复核备注，保存后查看投放报告。
4. 如要查看接口、模型与日志，按下节在本机启动。这一步与静态原型相互独立。不要把工程根目录作为静态服务目录。

## Windows / PowerShell 本机版

建议 Python 3.12、Node.js 22 或更新版本。没有 Node 也能演示网页和运行 Python 测试。首次装依赖需要网络。

```powershell
python --version
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

若 Windows 中只有 py 启动器，创建环境用 `py -3.12 -m venv .venv`。浏览器打开 http://127.0.0.1:8000/ ，接口文档 http://127.0.0.1:8000/docs 。进入安卓拓量，点击「运行本地分析接口」。预期显示「规则回退 · 检查商店页」及日志编号。终端 Ctrl+C 可停止。若端口被占用可改为 8001。

## 检查测试和日志

另开 PowerShell 终端，仍在项目根目录运行。

```powershell
node --test tests/core.test.js tests/reviews.test.js tests/scenario.test.js tests/workflow.test.js
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
Get-Content tests\fixtures.json -Raw | ConvertFrom-Json | Select-Object -First 1
.\.venv\Scripts\python.exe -c "import sqlite3; print(sqlite3.connect('analysis.sqlite3').execute('SELECT * FROM analysis_log ORDER BY id DESC LIMIT 5').fetchall())"
```

日志只在第一次成功请求分析接口后生成。tests/fixtures.json 由 `node tests/fixtures.js` 生成并随项目提供。仅在样例或协议变更时重建，审查差异。当前 Python 测试使用临时库，模型分支使用 mock。依赖环境若提示 TestClient 的 httpx 弃用警告，先看测试结果，后续可改用 ASGITransport。

## 可选的模型调用

默认没有模型请求。本项目只适配使用 Bearer 鉴权及 messages、choices[0].message.content 的 Chat Completions 格式。提供商需要允许输出纯 JSON。通过当前终端的环境变量设置 ADPILOT_CHAT_URL（完整 HTTPS 端点）、ADPILOT_MODEL（模型标识）、ADPILOT_API_KEY（自己的密钥），再启动服务。没有自动读取 .env 的逻辑。仅用合成数据测试，调用可能单独计费，不要把密钥发给 TRAE、放入前端或录屏。若需在终端临时输入，可在启动服务前执行以下命令。

```powershell
$env:ADPILOT_CHAT_URL = Read-Host "完整 HTTPS 对话端点"
$env:ADPILOT_MODEL = Read-Host "模型标识"
$env:ADPILOT_API_KEY = [System.Net.NetworkCredential]::new('', (Read-Host "API Key" -AsSecureString)).Password
```

界面「模型可用」只代表检测到配置。以实际分析结果 mode=model 为成功依据。点击后，仅发送当次与上期汇总指标、阈值、规则、回传状态和候选核验路径。模型只能在候选集中选择一个编码，用户看到的是由本地字典生成的核验步骤。未配置、超时、返回多字段、越界编码都会回退。停止服务后关闭终端即可结束临时配置。

## 文件导航

- docs/PRD.md 为可编辑产品与交互规格，docs/TRAE.md 为执行手册，docs/QA.md 为回归与录屏清单。
- web/ 是可单独展示的前端。入口、计算、界面和样式分开，无需 npm install。
- api/ 为可选本地服务，sample/ 是正确及错误 CSV，tests/ 包含 JS 测试、Python 测试和共享数据。
- .trae/rules/adpilot.md 为项目规则。若未加载，在对话中让 Agent 显式读取。
- CSV 在浏览器本地处理，刷新恢复样例和默认阈值。复核历史用 localStorage，按浏览器与来源隔离。部分 file:// 环境可能限制存储，演示持久化建议使用本机 HTTP。本机 API 模式将复核同步至 SQLite 的 review_log 表，同时保留独立的分析日志，不存原始报表。
- 仅供单人本机验证，未实现鉴权、租户隔离、限流、生产可用性或外部消息推送。只在回环地址启动，不要直接对公网暴露服务。

