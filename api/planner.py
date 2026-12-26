"""Validated function-call planner. No campaign data, query text or write functions."""
from typing import Literal
import json
import os
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict

router = APIRouter()
PATHS = {
    "explain": ["overview","quality","explain"],
    "daily": ["overview","quality","diagnose","brief"],
    "rank": ["overview","quality","rank"],
    "alerts": ["overview","quality","diagnose"],
    "summary": ["overview","quality"]
}
DESCRIPTIONS = {
    "explain": "按先 CPC 后 CVR 拆解 CPA，依赖 quality",
    "overview": "汇总两期指标，产生结果 c1",
    "quality": "检查 c1 的回传与可比性，依赖 overview",
    "rank": "按给定指标排名，依赖 quality",
    "diagnose": "检查各计划风险，依赖 quality",
    "brief": "生成日报，依赖 diagnose"
}
TOOLS = [{"type":"function","function":{"name":name,"description":description,
          "parameters":{"type":"object","properties":{},"required":[],"additionalProperties":False}}}
         for name,description in DESCRIPTIONS.items()]


class Task(BaseModel):
    model_config = ConfigDict(extra="forbid",strict=True)
    kind: Literal["daily","rank","alerts","summary","explain"]
    days: Literal[1,7,14]
    metric: Literal["spend","revenue","activations","cpa","cpc","roas","ctr","cvr","impressions","clicks"]
    scenario: Literal["demo","import","scenario-A","scenario-B"] = "demo"
    use_model: bool = False


def available():
    return bool(os.getenv("ADPILOT_DISABLE_MODEL") != "1" and os.getenv("ADPILOT_LOCAL_MODEL") != "1" and os.getenv("ADPILOT_ENABLE_TOOLS")=="1" and os.getenv("ADPILOT_API_KEY")
                and os.getenv("ADPILOT_MODEL") and os.getenv("ADPILOT_CHAT_URL","").startswith("https://"))


def ask_tools(task):
    payload = {"model":os.environ["ADPILOT_MODEL"], "tools":TOOLS, "tool_choice":"required",
        "messages":[{"role":"system","content":"一次按依赖顺序调用全部所需函数，最多四个，参数均为空对象，由本地执行器绑定范围。所有任务都需汇总和质量检查。daily 需风险排查再出日报，alerts 查风险，rank 排名，explain 拆解 CPA，summary 只汇总和检查。"},
                    {"role":"user","content":task.model_dump_json(exclude={"use_model","scenario"})}]}
    res = httpx.post(os.environ["ADPILOT_CHAT_URL"],json=payload,
                     headers={"Authorization":"Bearer "+os.environ["ADPILOT_API_KEY"]},timeout=8)
    res.raise_for_status()
    raw = res.json()["choices"][0]["message"]["tool_calls"]
    if type(raw) is not list or not 1 <= len(raw) <= 4:
        raise ValueError("call count")
    names, seen = [], set()
    for call in raw:
        f = call["function"]
        if (call["type"]!="function" or not isinstance(call["id"],str) or not call["id"]
                or call["id"] in seen or set(f)!={"name","arguments"}
                or not isinstance(f["arguments"],str) or len(f["arguments"])>32
                or json.loads(f["arguments"])!={}):
            raise ValueError("unexpected tool arguments")
        names.append(f["name"])
        seen.add(call["id"])
    if names!=PATHS[task.kind]:
        raise ValueError("invalid dependency chain")
    return names


@router.post("/api/tool-plan")
def tool_plan(task: Task):
    if (task.kind=="explain" and task.metric!="cpa") or type(task.days) is not int or (task.kind=="daily" and task.days!=1):
        raise HTTPException(422,"周期不合法")
    reason = "本地规划"
    if task.use_model:
        if task.scenario.startswith("scenario-") or not available():
            reason = "工具模型未启用"
        else:
            try:
                return {"kind":task.kind,"mode":"model","tools":ask_tools(task),"reason":"工具依赖验证通过"}
            except (httpx.HTTPError,ValueError,KeyError,IndexError,TypeError,RecursionError):
                reason = "模型请求或工具校验失败"
    return {"kind":task.kind,"mode":"fallback" if task.use_model else "local",
            "tools":PATHS[task.kind],"reason":reason}
