import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from fastapi.testclient import TestClient

from api.main import app

EXAMPLE = {
    "request_id": "review_0001", "batch_id": "demo", "channel": "腾讯广告", "campaign": "星海远征 · iOS 拉新",
    "period": ["2026-12-11", "2026-12-24"], "rule_version": "v1",
    "thresholds": {"target": 50, "minClicks": 100, "minSpend": 500, "minRoas": .6},
    "rule": "delay", "decision": "watch", "note": "次日复核", "source": "内置样例",
    "range": "2026-12-11 至 2026-12-24 · 全部渠道", "status": "持续观察", "action": "预算不变",
    "evidence": "归因窗口未结束", "mode": "规则", "time": "2026/12/25 16:00"
}


class ReviewTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, ADPILOT_DB=os.path.join(tmp.name, "local.sqlite3"))
        env.start()
        self.addCleanup(env.stop)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def save(self, **updates):
        return self.client.post("/api/reviews", json={**EXAMPLE, **updates})

    def read(self, **filters):
        return self.client.get("/api/reviews", params=filters).json()["items"]

    def test_retry_one_record(self):
        first = self.save()
        second = self.save()
        self.assertEqual((first.status_code, second.status_code), (201, 200))
        self.assertEqual(first.json(), second.json())
        self.assertEqual(len(self.read()), 1)

    def test_racing_writers(self):
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(lambda _: self.save().status_code, range(4)))
        self.assertEqual(sorted(results), [200, 200, 200, 201])
        self.assertEqual(len(self.read()), 1)

    def test_id_conflict(self):
        self.save()
        self.assertEqual(self.save(note="另一条决定").status_code, 409)
        self.assertEqual(self.read()[0]["note"], EXAMPLE["note"])

    def test_reject_requires_note(self):
        self.assertEqual(self.save(decision="reject", status="驳回建议", note="  ").status_code, 422)
        self.assertEqual(self.save(decision="reject", status="驳回建议", note="证据不足").status_code, 201)

    def test_invalid_input(self):
        for updates in [{"decision":"pause"}, {"period":["2026-02-29","2026-02-29"]},
                        {"period":["2026-12-01","2026-12-08"]}, {"rule_version":"v2"},
                        {"status":"采纳模拟方案"}, {"channel":" "}, {"extra":"unknown"}]:
            with self.subTest(updates=updates):
                self.assertEqual(self.save(**updates).status_code, 422)
        self.assertEqual(self.read(), [])

    def test_isolate_scenario_and_period(self):
        self.save()
        self.save(batch_id="scenario-A", request_id="review_0002")
        self.save(period=["2026-12-24","2026-12-24"], request_id="review_0003")
        self.assertEqual(len(self.read(batch_id="demo", start="2026-12-11")), 1)
        self.assertEqual(len(self.read(channel="腾讯广告", end="2026-12-24")), 3)
        self.assertEqual(self.read(batch_id="scenario-B"), [])
        self.assertEqual(len(self.read(limit=1)), 1)

    def test_fresh_client_reads_same_db(self):
        self.save()
        with TestClient(app) as other:
            item = other.get("/api/reviews").json()["items"][0]
            self.assertEqual(item["request_id"], EXAMPLE["request_id"])
            self.assertEqual(item["thresholds"], EXAMPLE["thresholds"])

