"""Fail unless the real CPU model was used for both requests."""
import json, os, tempfile, time
from pathlib import Path
from fastapi.testclient import TestClient
from api.main import app, ALLOWED

root = Path(__file__).resolve().parent
cases = json.loads((root/"tests/fixtures.json").read_text("utf8"))
with tempfile.TemporaryDirectory() as temp, TestClient(app) as client:
    os.environ.update(ADPILOT_LOCAL_MODEL="1", ADPILOT_DB=str(Path(temp)/"test.sqlite3"))
    assert client.get("/api/health").json()["local_model"]
    for data in (cases[0], cases[8], cases[9]):
        start = time.perf_counter()
        out = client.post("/api/assist", json=data).raise_for_status().json()
        print(data["rule"],out["reason"],out["code"],round(time.perf_counter()-start,2),"s",flush=True)
        assert out["mode"]=="model" and out["code"] in ALLOWED[data["rule"]]
    for case in (cases[2],dict(cases[0],scenario="scenario-B"),dict(cases[0],scenario="import")):
        assert client.post("/api/assist", json=case).json()["mode"]=="fallback"
    os.environ["ADPILOT_DISABLE_MODEL"]="1"
    assert client.post("/api/assist",json=cases[0]).json()["mode"]=="fallback"
    assert client.post("/api/assist",json=dict(cases[0],scenario="xyz")).status_code==422
    print("guards OK")
