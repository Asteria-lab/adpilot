---
alwaysApply: true
---
# AdPilot 项目规则

- 先读 docs/WORKFLOW.md、docs/RUN.md、README.md、docs/PRD.md、docs/TRAE.md。中文沟通，每次只做当前指定里程碑。先列影响文件、风险、验收步骤，再实施。保留用户已有修改。
- 当前为离线可用的手游买量复盘原型。前端入口 web/index.html，领域逻辑 web/core.js，界面 web/app.js 和 web/style.css，后端 api/main.py。不要重写框架、引入外部 CDN、删除静态入口或植入付费依赖。
- 禁止真实投放和调用媒体写接口。预算变化仅是模拟记录。禁止打印、提交或在前端保存密钥。不得外发原始报表、计划名、自由文本。未配置模型或输出无效时保留规则，显示来源。
- 金额以人民币元输入，按分加总。先汇总再求比率，分母为零用 null，展示为 —。回传未齐、样本不足优先于成本判断。规则调整必须同时更新 JS、Python、测试与文档，不得通过放宽断言掩盖错误。
- 改代码后运行 node --test tests/core.test.js tests/reviews.test.js tests/scenario.test.js tests/workflow.test.js 和虚拟环境中的 python -m unittest discover -s tests -v。变更输入协议时审阅并重建 fixtures。无法运行须标注“未验证”与原因，禁止编造结果、用户量、投放收益或上线情况。
- 交付包括改动文件、复现命令、真实结果、剩余风险和下一步。未经要求不推远端、不发布、不改真实账户、不对外发通知。

