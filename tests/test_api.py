import json
import os
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
from contextlib import closing

from fastapi.testclient import TestClient
import httpx
from api.main import app

CASES = json.loads((Path(__file__).with_name("fixtures.json")).read_text(encoding="utf-8"))


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.db = os.path.join(self.tmp.name, "test.sqlite3")
        env = patch.dict(os.environ, ADPILOT_DB=self.db, ADPILOT_API_KEY="", ADPILOT_MODEL="", ADPILOT_CHAT_URL="")
        env.start()
        self.addCleanup(env.stop)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.data = CASES[0]

    def post(self, data):
        return self.client.post("/api/assist", json=data)

    def test_health_and_static(self):
        self.assertFalse(self.client.get("/api/health").json()["model"])
        self.assertIn("AdPilot", self.client.get("/").text)

    def test_cross_language(self):
        for data in CASES:
            with self.subTest(rule=data["rule"]):
                r = self.post(data)
                self.assertEqual(r.status_code, 200, r.text)
                self.assertEqual(r.json()["mode"], "fallback")

    def test_audit(self):
        r = self.post(self.data).json()
        with closing(sqlite3.connect(self.db)) as db:
            self.assertEqual(db.execute("SELECT rule,mode FROM analysis_log WHERE id=?",(r["id"],)).fetchone(), ("cost","fallback"))

    def test_tampered_stats(self):
        self.assertEqual(self.post({**self.data,"totals":{**self.data["totals"],"cpa":0}}).status_code,422)

    def test_wrong_rule(self):
        self.assertEqual(self.post({**self.data,"rule":"scale"}).status_code,422)

    def test_reject_unknown_fields(self):
        self.assertEqual(self.post({**self.data,"campaign":"untrusted"}).status_code,422)

    @patch("api.main.enabled", return_value=True)
    @patch("api.main.ask")
    def test_locked_delay(self, mock, enabled):
        r = self.post(CASES[2]).json()
        self.assertEqual(r["code"], "wait")
        mock.assert_not_called()

    @patch("api.main.enabled", return_value=True)
    @patch("api.main.ask", return_value={"check":"traffic"})
    def test_allowed_choice(self, mock, enabled):
        r = self.post(self.data).json()
        self.assertEqual((r["mode"],r["code"]), ("model","traffic"))

    @patch("api.main.enabled", return_value=True)
    @patch("api.main.ask")
    def test_reject_extra_and_out_of_scope(self, mock, enabled):
        for out in [{"check":"store","budget":500},{"check":"holdout"},[],None]:
            mock.return_value=out
            self.assertEqual(self.post(self.data).json()["mode"],"fallback")

    @patch("api.main.enabled", return_value=True)
    @patch("api.main.ask", side_effect=httpx.ReadTimeout("timeout"))
    def test_timeout(self,mock,enabled):
        self.assertEqual(self.post(self.data).json()["mode"],"fallback")

