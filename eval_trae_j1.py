"""Independent TRAE-generated synthetic cases, not production ground truth."""
import os,json,tempfile
from pathlib import Path
from fastapi.testclient import TestClient
from api.main import app, ALLOWED, Request, verify_rule
p=Path(__file__).resolve().parent/"evaluation"
d=json.loads((p/"trae-j1-cases.json").read_text("utf8"))
rows=[]
with tempfile.TemporaryDirectory() as tmp,TestClient(app) as c:
    os.environ.update(ADPILOT_LOCAL_MODEL="1",ADPILOT_DB=str(Path(tmp)/"eval.sqlite3"))
    assert c.get("/api/health").json()["local_model"]
    for case in d["cases"]:
        inp=case["input"]
        assert verify_rule(Request(**inp))==inp["rule"]
        out=c.post("/api/assist",json=inp).raise_for_status().json()
        choices=ALLOWED[inp["rule"]]
        assert out["mode"]==("model" if len(choices)>1 else "fallback")
        rows.append(dict(id=case["id"],choice=out["code"],mode=out["mode"],baseline=choices[0]))
for row in rows:
    lab=d["labels"][row["id"]]
    row.update(expected=lab["expected"],acceptable=lab["acceptable_alternatives"],hit=row["choice"]==lab["expected"],baseline_hit=row["baseline"]==lab["expected"])
report={"model":"Qwen2.5-0.5B-Instruct Q4_K_M","cases":rows,"hits":sum(r["hit"] for r in rows),"baseline_hits":sum(r["baseline_hit"] for r in rows)}
(p/"trae-j1-real-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),"utf8")
print(report["hits"],"/",len(rows),"vs baseline",report["baseline_hits"],"/",len(rows))
