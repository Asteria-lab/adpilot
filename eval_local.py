"""Run frozen B12 through real inference without exposing the reference labels to the model."""
from run_eval import score, TestClient, app, tempfile, os, Path, json, E

rows = score([None]*12)
with tempfile.TemporaryDirectory() as temp, TestClient(app) as client:
    os.environ.update(ADPILOT_LOCAL_MODEL="1",ADPILOT_DB=str(Path(temp)/"eval.sqlite3"))
    answers=[]
    for row in rows:
        res=client.post("/api/assist",json=row["facts"]).raise_for_status().json()
        if res["mode"]!="model":
            raise RuntimeError(res["reason"])
        answers.append(res["code"])
    result=score(answers)
    report=dict(model="Qwen2.5-0.5B-Instruct Q4_K_M", runtime="llama.cpp b13710",temperature=0,
        hits=sum(x["hit"] for x in result),baseline=sum(x["baseHit"] for x in result),
        cases=[{k:v for k,v in x.items() if k!="facts"} for x in result])
    print(report["hits"],"/12 vs",report["baseline"],"/12")
    (E/"qwen-local.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),"utf8")
