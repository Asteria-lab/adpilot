import os
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from api.main import app
from api.planner import PATHS


def fake(names):
    calls = [{"id":str(i), "type":"function", "function":{"name":name,"arguments":"{}"}}
             for i,name in enumerate(names)]
    return {"choices":[{"message":{"tool_calls":calls}}]}


class ToolPlan(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
        self.addCleanup(self.client.close)
        self.body={"kind":"daily","days":1,"metric":"spend","use_model":True}
        config=patch.dict(os.environ,ADPILOT_ENABLE_TOOLS="1",ADPILOT_CHAT_URL="https://mock.invalid",
                          ADPILOT_API_KEY="dummy",ADPILOT_MODEL="demo")
        config.start()
        self.addCleanup(config.stop)
        mock=patch("api.planner.httpx.post")
        self.http=mock.start()
        self.addCleanup(mock.stop)

    def post(self,**kwargs):
        return self.client.post("/api/tool-plan",json={**self.body,**kwargs})

    def test_local_default(self):
        for kind,path in PATHS.items():
            resp=self.post(kind=kind,use_model=False,metric="cpa" if kind=="explain" else "spend").json()
            self.assertEqual(resp["tools"],path)
            self.assertEqual(resp["mode"],"local")
        self.http.assert_not_called()

    def test_disabled(self):
        with patch.dict(os.environ, ADPILOT_ENABLE_TOOLS="0"):
            self.assertEqual(self.post().json()["mode"],"fallback")
        self.http.assert_not_called()

    def test_input(self):
        for obj in (dict(days=7),dict(metric="unknown"),dict(kind="pause"),dict(campaign="x"),dict(query="x"),dict(use_model="true")):
            self.assertEqual(self.post(**obj).status_code,422)
        self.http.assert_not_called()

    def test_valid_tool_calls(self):
        self.http.return_value.json.return_value=fake(PATHS['daily'])
        self.assertEqual(self.post().json()["mode"],"model")
        request=self.http.call_args.kwargs["json"]
        self.assertEqual(len(request["tools"]),6)
        self.assertEqual(request["tool_choice"],"required")
        self.assertNotIn("campaign",str(request))
        self.http.assert_called_once()

    def test_invalid_output(self):
        extra=fake(PATHS["daily"])
        extra["choices"][0]["message"]["tool_calls"][0]["function"]["arguments"]='{"budget":300}'
        for obj in [None,{},extra,fake([]),fake(['quality','overview','diagnose','brief']),
                    fake(['overview','quality','diagnose','write']),fake(['overview']*5)]:
            self.http.return_value.json.return_value=obj
            self.assertEqual(self.post().json()["mode"],"fallback")

    def test_timeout(self):
        self.http.side_effect=httpx.ReadTimeout("mock")
        self.assertEqual(self.post().json()["mode"],"fallback")
        self.http.assert_called_once()
