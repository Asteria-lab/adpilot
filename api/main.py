"""Local-only decision support. No ad account credentials, no media mutation routes."""
from contextlib import closing
from datetime import date
from pathlib import Path
from typing import Literal
import json
import math
import os
import sqlite3
import time
import httpx
from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, model_validator

from . import planner, local_llm
import subprocess

ROOT = Path(__file__).resolve().parents[1]
app = FastAPI(title="AdPilot · 排查助手", version="1.5")
app.include_router(planner.router)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, strict=True)


class Stats(Strict):
    impressions: int = Field(ge=0, le=10**12)
    clicks: int = Field(ge=0, le=10**12)
    activations: int = Field(ge=0, le=10**12)
    spend: float = Field(ge=0, le=10**12)
    revenue: float = Field(ge=0, le=10**12)
    ctr: float | None
    cpc: float | None
    cvr: float | None
    cpa: float | None
    roas: float | None

    @model_validator(mode="after")
    def verify(self):
        if not self.impressions >= self.clicks >= self.activations:
            raise ValueError("invalid funnel")
        for k, x, y in (("ctr", self.clicks, self.impressions), ("cpc", self.spend, self.clicks),
                        ("cvr", self.activations, self.clicks), ("cpa", self.spend, self.activations),
                        ("roas", self.revenue, self.spend)):
            val = getattr(self, k)
            if y == 0:
                if val is not None:
                    raise ValueError(f"{k} must be null")
            elif val is None or not math.isclose(val, x / y, rel_tol=1e-10, abs_tol=1e-12):
                raise ValueError(f"{k} mismatch")
            setattr(self, k, x / y if y else None)
        return self


class Thresholds(Strict):
    target: float = Field(gt=0, le=1e7)
    minClicks: int = Field(gt=0, le=1e7)
    minSpend: float = Field(gt=0, le=1e7)
    minRoas: float = Field(gt=0, le=1e5)


RuleCode = Literal["delay", "small", "zero", "cost", "return", "fatigue", "scale", "steady"]


class Request(Strict):
    scenario: Literal["demo","import","scenario-A","scenario-B"] = "demo"
    rule: RuleCode
    totals: Stats
    previous: Stats | None
    ready: bool
    thresholds: Thresholds


def verify_rule(data: Request):
    a, b, t = data.totals, data.previous, data.thresholds
    if not data.ready:
        return "delay"
    if a.clicks < t.minClicks or a.spend < t.minSpend:
        return "small"
    if not a.activations:
        return "zero"
    if a.cpa > t.target:
        return "cost"
    if a.roas < t.minRoas:
        return "return"
    if b and b.clicks >= t.minClicks and b.spend >= t.minSpend and b.ctr and a.ctr < b.ctr * .75:
        return "fatigue"
    if a.cpa <= t.target * .8 and a.roas >= t.minRoas * 1.25 and a.activations >= 30:
        return "scale"
    return "steady"


CHECKS = {
    "events": ("回传对账", "按小时比对渠道激活、归因平台回传与服务端首次启动，标出差异出现的时间。"),
    "store": ("检查商店页", "按素材和机型拆分点击、下载、安装与启动，定位转化损失最大的环节。"),
    "traffic": ("拆分流量结构", "按版位与人群分层，对照两期 CPC、消耗占比和 CVR，检查流量结构变化。"),
    "wait": ("等候补数", "在归因窗口结束后重新导出相同日期的数据，先确认数据完整度。"),
    "sample": ("补足样本", "保持同一人群和素材口径，达到点击和消耗门槛后重新检查。"),
    "pay": ("首日付费对账", "核对激活后 24 小时收入的时间窗、币种、去重及退款口径。"),
    "creative": ("首帧对照", "保持人群、版位与预算条件一致，仅替换素材首帧，对比 CTR 与 CPA。"),
    "holdout": ("保留对照组", "对照组保持不变，实验组仅做小幅调量模拟，次日比较边际 CPA 与 D1 回收。"),
    "monitor": ("同口径复查", "次日同一时间复查成本和回收，记录是否跨越阈值。"),
}
ALLOWED = {
    "delay": ["wait"], "small": ["sample"], "zero": ["events", "store"],
    "cost": ["store", "traffic", "events"], "return": ["pay", "traffic"],
    "fatigue": ["creative", "traffic"], "scale": ["holdout", "traffic"], "steady": ["monitor"]
}


def enabled():
    return bool(os.getenv("ADPILOT_DISABLE_MODEL") != "1" and not local_llm.selected() and os.getenv("ADPILOT_MODEL") and os.getenv("ADPILOT_API_KEY")
                and os.getenv("ADPILOT_CHAT_URL", "").startswith("https://"))


def unique_fields(pairs):
    if len(pairs) != len(dict(pairs)):
        raise ValueError("duplicate fields")
    return dict(pairs)


def ask(data: Request, choices: list[str]):
    prompt = ("你是手游买量复盘助手。综合两期指标，只从候选中选出最值得优先验证的一项。"
              "若点击成本变化很小但激活转化下降，优先检查点击后环节。不要改写规则、计算预算或输出解释。"
              '严格只返回一个 JSON 对象 {"check":"候选编码"}。')
    payload = {"model": os.environ["ADPILOT_MODEL"], "messages": [
        {"role": "system", "content": prompt},
        {"role": "user", "content": json.dumps({"facts": data.model_dump(exclude={"scenario"}), "choices":
            {k: CHECKS[k] for k in choices}}, ensure_ascii=False)}]}
    result = httpx.post(os.environ["ADPILOT_CHAT_URL"], json=payload,
                        headers={"Authorization": "Bearer " + os.environ["ADPILOT_API_KEY"]}, timeout=8.0)
    result.raise_for_status()
    content = result.json()["choices"][0]["message"]["content"]
    if not isinstance(content, str) or len(content) > 512:
        raise ValueError("unexpected model payload")
    return json.loads(content, object_pairs_hook=unique_fields)


@app.get("/api/health")
def health():
    return {"service": "adpilot", "model": enabled(), "local_model": local_llm.ready() and os.getenv("ADPILOT_DISABLE_MODEL") != "1", "rules": "v1", "reviews": True, "tools": planner.available()}


class Review(Strict):
    request_id: str = Field(pattern=r"^[A-Za-z0-9_-]{8,96}$")
    batch_id: str = Field(pattern=r"^[A-Za-z0-9_.:-]{1,100}$")
    channel: str = Field(min_length=1, max_length=60)
    campaign: str = Field(min_length=1, max_length=60)
    period: list[str] = Field(min_length=2, max_length=2)
    thresholds: Thresholds
    rule_version: Literal["v1"]
    rule: RuleCode
    decision: Literal["accept", "watch", "reject"]
    note: str = Field(default="", max_length=200)
    source: str = Field(max_length=300)
    range: str = Field(max_length=180)
    status: str = Field(max_length=32)
    action: str = Field(max_length=180)
    evidence: str = Field(max_length=400)
    mode: str = Field(max_length=128)
    time: str = Field(max_length=64)

    @model_validator(mode="after")
    def verify_review(self):
        self.note = self.note.strip()
        if not self.channel.strip() or not self.campaign.strip():
            raise ValueError("渠道与计划不能为空")
        allowed = {"accept": {"采纳模拟方案", "采纳排查建议"}, "watch": {"持续观察"}, "reject": {"驳回建议"}}
        if self.status not in allowed[self.decision]:
            raise ValueError("决定和显示名称不一致")
        if self.decision == "reject" and not self.note:
            raise ValueError("驳回需填写原因")
        start, end = map(date.fromisoformat, self.period)
        if self.period != [start.isoformat(), end.isoformat()] or (end - start).days not in (0, 6, 13):
            raise ValueError("只支持 1、7、14 个自然日")
        return self


def review_database():
    db = sqlite3.connect(os.getenv("ADPILOT_DB", str(ROOT / "analysis.sqlite3")), timeout=5)
    db.execute("""CREATE TABLE IF NOT EXISTS review_log (
        id INTEGER PRIMARY KEY, request_id TEXT NOT NULL UNIQUE,
        created_utc TEXT DEFAULT CURRENT_TIMESTAMP, batch_id TEXT NOT NULL,
        channel TEXT, campaign TEXT, start TEXT, end TEXT, rule_version TEXT,
        payload TEXT NOT NULL)""")
    return db


@app.post("/api/reviews", status_code=201)
def save_review(data: Review, response: Response):
    payload = json.dumps(data.model_dump(), ensure_ascii=False, sort_keys=True)
    with closing(review_database()) as db, db:
        cur = db.execute("""INSERT INTO review_log
            (request_id,batch_id,channel,campaign,start,end,rule_version,payload)
            VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(request_id) DO NOTHING""",
            (data.request_id, data.batch_id, data.channel, data.campaign,
             *data.period, data.rule_version, payload))
        row = db.execute("SELECT id,created_utc,payload FROM review_log WHERE request_id=?",
                         (data.request_id,)).fetchone()
        if row[2] != payload:
            raise HTTPException(409, "请求编号已用于其他决定")
        if not cur.rowcount:
            response.status_code = 200
        return {"id": row[0], "created_utc": row[1], "request_id": data.request_id}


@app.get("/api/reviews")
def get_reviews(batch_id: str | None = None, channel: str | None = None,
                campaign: str | None = None, start: date | None = None, end: date | None = None,
                rule_version: str | None = None, request_id: str | None = None,
                limit: int = Query(default=200, ge=1, le=200)):
    filters = {"batch_id": batch_id, "channel": channel, "campaign": campaign,
               "start": start and start.isoformat(), "end": end and end.isoformat(),
               "rule_version": rule_version, "request_id": request_id}
    active = {k: v for k, v in filters.items() if v is not None}
    sql = "SELECT id,created_utc,payload FROM review_log"
    if active:
        sql += " WHERE " + " AND ".join(f"{name}=?" for name in active)
    with closing(review_database()) as db:
        rows = db.execute(sql + " ORDER BY id DESC LIMIT ?", (*active.values(), limit)).fetchall()
    return {"items": [dict(json.loads(s), id=i, created_utc=at) for i, at, s in rows]}


@app.post("/api/assist")
def assist(data: Request):
    if data.rule != verify_rule(data):
        raise HTTPException(422, "规则不一致，请按相同阈值重新计算")
    start = time.perf_counter()
    valid = ALLOWED[data.rule]
    choice, mode, reason = valid[0], "fallback", "模型未配置"
    if len(valid) == 1:
        reason = "仅一种可选路径，跳过模型"
    elif data.scenario.startswith("scenario-") or os.getenv("ADPILOT_DISABLE_MODEL") == "1":
        reason = "情景或服务端设置已禁用推理"
    elif local_llm.selected():
        reason = "本机模型仅支持内置样本，请检查安装状态"
        if data.scenario == "demo" and local_llm.ready():
            try:
                candidate = local_llm.choose(data, valid, CHECKS)
                if candidate not in valid:
                    raise ValueError()
                choice, mode, reason = candidate, "model", "本机 Qwen2.5-0.5B · 候选编码已校验"
            except (OSError, ValueError, subprocess.SubprocessError):
                reason = "本机模型忙、失败或输出无效，使用规则"
    elif enabled():
        try:
            out = ask(data, valid)
            if type(out) is not dict or set(out) != {"check"} or out["check"] not in valid:
                raise ValueError("invalid choice")
            choice, mode, reason = out["check"], "model", "候选编码已通过校验"
        except httpx.TimeoutException:
            reason = "模型请求超时"
        except httpx.HTTPError:
            reason = "模型服务请求失败"
        except (ValueError, KeyError, IndexError, TypeError, RecursionError):
            reason = "模型输出无效或超出候选范围"
    with closing(sqlite3.connect(os.getenv("ADPILOT_DB", str(ROOT / "analysis.sqlite3")))) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS analysis_log (
            id INTEGER PRIMARY KEY, created_utc TEXT DEFAULT CURRENT_TIMESTAMP, rule TEXT,
            choice TEXT, mode TEXT, reason TEXT, elapsed_ms INTEGER, version TEXT)""")
        cur = db.execute("INSERT INTO analysis_log(rule,choice,mode,reason,elapsed_ms,version) VALUES(?,?,?,?,?,?)",
                         (data.rule, choice, mode, reason, int(1000*(time.perf_counter()-start)), "v1"))
        db.commit()
        log_id = cur.lastrowid
    return {"id": log_id, "mode": mode, "reason": reason, "code": choice,
            "check": CHECKS[choice][0], "detail": CHECKS[choice][1]}


from .desk import router as desk_router
app.include_router(desk_router)
app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="web")

