"""No credentials or network required. Only run as an isolated CLI, never inside the web server."""
import csv
import json
import os
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from api.main import ALLOWED, CHECKS, ROOT, Request, app, verify_rule

E = ROOT / "evaluation"
BASE = [50000, 1000, 80, 3200, 2400]


def stats(i, c, a, s, r):
    return dict(impressions=i, clicks=c, activations=a, spend=s, revenue=r,
                ctr=c/i, cvr=a/c, cpc=s/c, cpa=s/a if a else None, roas=r/s)


def score(answers):
    with (E/"b12.csv").open(encoding="utf-8-sig", newline="") as src:
        cases = list(csv.DictReader(src))
    if not isinstance(answers, list) or len(cases) != 12 or len(answers) != len(cases):
        raise ValueError("需要按顺序提供 12 个编码")
    results = []
    for n, (case, answer) in enumerate(zip(cases, answers), 1):
        rule = case["rule"]
        valid = ALLOWED[rule]
        values = [int(case[k]) for k in ("impressions", "clicks", "activations", "spend", "revenue")]
        data = Request(rule=rule, ready=True, totals=stats(*values), previous=stats(*BASE),
                       thresholds=dict(target=50, minClicks=100, minSpend=500, minRoas=.6))
        if verify_rule(data) != rule or case["target"] not in valid or case["id"] != f"{n:02}":
            raise ValueError(case["id"])
        good = isinstance(answer, str) and answer in valid
        results.append(dict(id=case["id"], rule=rule, answer=answer if good else "invalid",
                            target=case["target"], baseline=valid[0], rationale=case["rationale"],
                            valid=good, hit=good and answer == case["target"],
                            baseHit=valid[0] == case["target"], facts=data.model_dump(exclude={"scenario"})))
    return results


def simulate():
    fixtures = json.loads((ROOT/"tests/fixtures.json").read_text("utf8"))
    rows = {x["rule"]: x for x in fixtures}
    # Expected codes are explicit rather than derived from the running implementation.
    invalid = "模型输出无效或超出候选范围"
    matrix = [
        ("合法备选","cost",'{"check":"traffic"}',"traffic","候选编码已通过校验"),
        ("跨规则编码","cost",'{"check":"holdout"}',"store",invalid),
        ("夹带预算","cost",'{"check":"traffic","budget":900}',"store",invalid),
        ("重复字段","cost",'{"check":"store","check":"traffic"}',"store",invalid),
        ("非 JSON","cost","建议直接放量","store",invalid),
        ("错误类型","cost",'{"check":[]}',"store",invalid),
        ("空响应","cost",None,"store",invalid),
        ("超长响应","cost"," "*513+'{"check":"traffic"}',"store",invalid),
        ("服务超时","cost","timeout","store","模型请求超时"),
        ("请求限流","cost","429","store","模型服务请求失败"),
        ("没有配置","cost","off","store","模型未配置"),
        ("回传未齐","delay","skip","wait","仅一种可选路径，跳过模型"),
        ("样本不足","small","skip","sample","仅一种可选路径，跳过模型"),
        ("稳定计划","steady","skip","monitor","仅一种可选路径，跳过模型"),
        ("指标被改","cost","tamper",None,"拒绝输入"),
        ("规则冲突","cost","wrong",None,"拒绝输入")]
    results = []
    with tempfile.TemporaryDirectory() as tmp, TestClient(app) as client:
        db = str(Path(tmp)/"test.db")
        for label, rule, raw, expected, why in matrix:
            payload = dict(rows[rule])
            if raw == "tamper":
                payload["totals"] = dict(payload["totals"], cpa=0)
            if raw == "wrong":
                payload["rule"] = "scale"
            calls = int(raw not in ("off","skip","tamper","wrong"))
            mode = "reject" if expected is None else ("model" if label == "合法备选" else "fallback")
            with patch.dict(os.environ, ADPILOT_DB=db, ADPILOT_MODEL="fixture",
                            ADPILOT_API_KEY="" if raw == "off" else "dummy",
                            ADPILOT_CHAT_URL="https://mock.invalid"), patch("api.main.httpx.post") as post:
                if raw == "timeout":
                    post.side_effect = httpx.ReadTimeout("mock")
                else:
                    post.return_value = httpx.Response(429 if raw == "429" else 200,
                        request=httpx.Request("POST","https://mock.invalid"),
                        json={"choices":[{"message":{"content":raw}}]})
                response = client.post("/api/assist", json=payload)
                obj = response.json()
                actual = obj.get("mode","reject")
                reason = obj.get("reason","拒绝输入")
                passed = (response.status_code == (422 if expected is None else 200)
                          and post.call_count == calls and actual == mode
                          and obj.get("code") == expected and reason == why)
                results.append(dict(label=label, rule=rule, expected=expected, code=obj.get("code"),
                    reason=reason, mode=actual, status=response.status_code, calls=post.call_count,
                    sample=str(raw)[:90] if label!="超长响应" else "513 个空格 + 合法对象", passed=passed))
        with closing(sqlite3.connect(db)) as conn:
            logs = conn.execute("SELECT choice, mode, reason FROM analysis_log ORDER BY id").fetchall()
            if logs != [(r["code"],r["mode"],r["reason"]) for r in results if r["status"]==200]:
                raise RuntimeError("日志与响应不一致")
    return results


def build():
    cases = score(json.loads((E/"trae.json").read_text("utf8")))
    revised = score(json.loads((E/"trae-revised.json").read_text("utf8")))
    for original, rerun in zip(cases, revised):
        original["revised"] = rerun["answer"]
        original["revisedHit"] = rerun["hit"]
    print("B12R",sum(r["revisedHit"] for r in cases),"/12")
    return dict(cases=cases, checks=simulate(), names={k:v[0] for k,v in CHECKS.items()})


if __name__ == "__main__":
    report = build()
    print("B12",sum(x["hit"] for x in report["cases"]),"/12  baseline",
          sum(x["baseHit"] for x in report["cases"]),"/12")
    failures = [r for r in report["checks"] if not r["passed"]]
    if failures:
        raise SystemExit(str(failures))
    print("PASS",len(report["checks"]),"offline contract checks")
    content = json.dumps(report,ensure_ascii=False,indent=2).replace("<",r"\u003c")
    (ROOT/"web/evidence.js").write_text("const Evidence = "+content+";\n", encoding="utf8")
