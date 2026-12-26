"""60 disclosed development cases, not a blind benchmark."""
import json
from pathlib import Path
from api.knowledge import search
root=Path(__file__).resolve().parent/"evaluation"
cases=json.loads((root/"retrieval60.json").read_text("utf8"))
results=[]
for c in cases:
    ids=[x["id"] for x in search(c["question"])]
    hit=not ids if c["target"]=="REFUSE" else c["target"] in ids
    results.append(dict(c,retrieved=ids,hit=hit))
report={"n":len(results),"hits":sum(x["hit"] for x in results),"refusal_hits":sum(x["hit"] and x["target"]=="REFUSE" for x in results),"cases":results}
(root/"retrieval-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),"utf8")
print(report["hits"],"/",report["n"],"; refusal",report["refusal_hits"],"/10")
for item in results:
    if not item["hit"]: print(item["id"],item["question"],item["target"],item["retrieved"])
